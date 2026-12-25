/**
 * Milestone 2 — University fee obligations (separate from signup_fee_payments).
 * Claimed ≠ verified. Verification restricted to Accounts/Admin/Manager.
 */
import { createServerFn } from "@tanstack/react-start";
import {
  AuthError,
  requireRoles,
  requireTrustedSession,
  type TrustedSession,
} from "@/server/portal-auth";
import {
  resolveBusinessRoleFromTrustedAppRole,
  type BusinessRole,
} from "@/lib/business-permissions";
import {
  assertUniversityFeeClaimable,
  assertUniversityFeeDecisionNotes,
  assertUniversityFeeVerifyTransition,
  canVerifyUniversityFeePayment,
} from "@/lib/university-fee-auth";
import { mapVerifyUniversityFeeRpcError } from "@/lib/university-fee-rpc";
import { rolesAtLeastAdmin } from "@/lib/roles";
import {
  matchesUniversityFeeSearch,
  signupFeeExportRows,
  universityFeeExportRows,
  type UniversityFeeQueueFilters,
} from "@/lib/university-fee-queue";
import { toCsv, toExcelCsv } from "@/lib/export-formats";
import {
  aggregateOutstandingByCurrency,
  signupFeeStatusesForLedgerFilter,
  type SignupFeeLedgerStatusFilter,
} from "@/lib/signup-fee-ledger";
import { signupFeeVoucherNumber } from "@/lib/signup-fee-voucher";
import { nextJourneyStageIfAdvanced } from "@/lib/journey-stage";
import type { JourneyStage, UniversityFeeKindDb, UniversityFeeStatusDb } from "@/types/database";
import {
  businessRoleFromSession,
  denyFrontDeskConsultantWorkflows,
  requireModulePermission,
} from "@/server/staff-access";

function toError(error: unknown): never {
  if (error instanceof AuthError) {
    throw new Error(`${error.status}:${error.message}`);
  }
  throw error instanceof Error ? error : new Error("Authorization failed.");
}

async function resolveSessionBusinessRole(session: TrustedSession): Promise<BusinessRole | null> {
  // Prefer session.businessRole from trusted profiles lookup at auth time.
  const fromSession = businessRoleFromSession(session);
  if (fromSession) return fromSession;
  const mapped = resolveBusinessRoleFromTrustedAppRole(session.role);
  if (!session.userId || session.source !== "supabase") return mapped;
  try {
    const { requireAoSupabaseClient } = await import("@/server/ao-data");
    const client = requireAoSupabaseClient();
    const { data } = await client
      .from("profiles")
      .select("business_role")
      .eq("id", session.userId)
      .maybeSingle();
    if (data?.business_role) return data.business_role as BusinessRole;
  } catch {
    /* fall through */
  }
  return mapped;
}

export type UniversityFeeView = {
  id: string;
  studentId: string;
  studentName: string | null;
  studentCaseId: string | null;
  applicationId: string | null;
  offerId: string | null;
  kind: UniversityFeeKindDb;
  label: string;
  amount: number;
  currency: string;
  dueDate: string | null;
  status: UniversityFeeStatusDb;
  paymentMethod: string | null;
  referenceReceipt: string | null;
  evidenceNotes: string | null;
  verifiedAt: string | null;
};

function mapFee(row: {
  id: string;
  student_id: string;
  application_id: string | null;
  offer_id: string | null;
  kind: UniversityFeeKindDb;
  label: string;
  amount: number;
  currency: string;
  due_date: string | null;
  status: UniversityFeeStatusDb;
  payment_method: string | null;
  reference_receipt: string | null;
  evidence_notes?: string | null;
  verified_at: string | null;
  students?: { full_name?: string | null; case_id?: string | null } | null;
}): UniversityFeeView {
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.students?.full_name ?? null,
    studentCaseId: row.students?.case_id ?? null,
    applicationId: row.application_id,
    offerId: row.offer_id,
    kind: row.kind,
    label: row.label,
    amount: Number(row.amount),
    currency: row.currency,
    dueDate: row.due_date,
    status: row.status,
    paymentMethod: row.payment_method,
    referenceReceipt: row.reference_receipt,
    evidenceNotes: row.evidence_notes ?? null,
    verifiedAt: row.verified_at,
  };
}

async function assertUniversityFeeStudentAccess(
  client: Awaited<ReturnType<typeof import("@/server/ao-data").requireAoSupabaseClient>>,
  session: TrustedSession,
  studentId: string,
) {
  const businessRole = await resolveSessionBusinessRole(session);
  if (
    rolesAtLeastAdmin(session.role) ||
    canVerifyUniversityFeePayment({ appRole: session.role, businessRole })
  ) {
    const { data, error } = await client
      .from("students")
      .select("id")
      .eq("id", studentId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new AuthError("Student not found.", 404);
    return;
  }
  const { assertStudentVisibleDb } = await import("@/server/ao-data");
  await assertStudentVisibleDb(client, session, studentId);
}

async function advanceStudentJourney(
  client: Awaited<ReturnType<typeof import("@/server/ao-data").requireAoSupabaseClient>>,
  studentId: string,
  target: JourneyStage,
) {
  const { data: student } = await client
    .from("students")
    .select("journey_stage")
    .eq("id", studentId)
    .maybeSingle();
  const next = nextJourneyStageIfAdvanced(student?.journey_stage, target);
  if (!next) return;
  await client.from("students").update({ journey_stage: next }).eq("id", studentId);
}

export const portalCreateUniversityFeeObligation = createServerFn({ method: "POST" })
  .validator(
    (data: {
      studentId: string;
      amount: number;
      kind?: UniversityFeeKindDb;
      label?: string;
      currency?: string;
      dueDate?: string;
      applicationId?: string;
      offerId?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      denyFrontDeskConsultantWorkflows(session, "creating university fee obligations");
      await requireModulePermission(
        session,
        "fees_payments",
        2,
        "creating university fee obligations",
      );
      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("University fees require the live data plane.", 400);
      }
      if (data.amount < 0) throw new AuthError("Invalid amount.", 400);
      const client = requireAoSupabaseClient();
      await assertUniversityFeeStudentAccess(client, session, data.studentId);

      const { data: row, error } = await client
        .from("university_fee_obligations")
        .insert({
          student_id: data.studentId,
          amount: data.amount,
          kind: data.kind ?? "other",
          label: data.label?.trim() || data.kind || "University fee",
          currency: data.currency?.trim() || "PKR",
          due_date: data.dueDate?.trim() || null,
          application_id: data.applicationId?.trim() || null,
          offer_id: data.offerId?.trim() || null,
          status: "due",
          recorded_by: session.userId ?? null,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "university_fee.create",
        entity_type: "university_fee_obligations",
        entity_id: row.id,
        student_id: data.studentId,
        metadata: { kind: row.kind, amount: row.amount, status: row.status },
      });

      return { ok: true as const, fee: mapFee(row) };
    } catch (error) {
      toError(error);
    }
  });

export const portalClaimUniversityFeePayment = createServerFn({ method: "POST" })
  .validator(
    (data: {
      obligationId: string;
      paymentMethod?: string;
      referenceReceipt?: string;
      evidenceNotes?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      denyFrontDeskConsultantWorkflows(session, "claiming university fee payments");
      await requireModulePermission(
        session,
        "fees_payments",
        2,
        "claiming university fee payments",
      );
      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Fee claims require the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();
      const { data: existing, error: loadErr } = await client
        .from("university_fee_obligations")
        .select("*")
        .eq("id", data.obligationId)
        .maybeSingle();
      if (loadErr) throw new Error(loadErr.message);
      if (!existing) throw new AuthError("Fee obligation not found.", 404);
      await assertUniversityFeeStudentAccess(client, session, existing.student_id);
      try {
        assertUniversityFeeClaimable(existing.status as UniversityFeeStatusDb);
      } catch (claimErr) {
        throw new AuthError(
          claimErr instanceof Error ? claimErr.message : "This fee cannot be claimed.",
          400,
        );
      }

      const { data: row, error } = await client
        .from("university_fee_obligations")
        .update({
          status: "claimed",
          payment_method: data.paymentMethod?.trim() || existing.payment_method,
          reference_receipt: data.referenceReceipt?.trim() || existing.reference_receipt,
          evidence_notes: data.evidenceNotes?.trim() || existing.evidence_notes,
          verified_by: null,
          verified_at: null,
        })
        .eq("id", data.obligationId)
        .eq("status", existing.status)
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!row) {
        throw new AuthError(
          "This fee changed while you were claiming it. Refresh and try again.",
          409,
        );
      }

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "university_fee.claim",
        entity_type: "university_fee_obligations",
        entity_id: row.id,
        student_id: row.student_id,
        metadata: { status: "claimed" },
      });

      return { ok: true as const, fee: mapFee(row) };
    } catch (error) {
      toError(error);
    }
  });

export const portalVerifyUniversityFeePayment = createServerFn({ method: "POST" })
  .validator(
    (data: { obligationId: string; action: "verify" | "waive" | "reject"; notes?: string }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      denyFrontDeskConsultantWorkflows(session, "university fee verification");
      await requireModulePermission(session, "fees_payments", 2, "university fee verification");
      const businessRole = await resolveSessionBusinessRole(session);
      if (!canVerifyUniversityFeePayment({ appRole: session.role, businessRole })) {
        throw new AuthError("Only Accounts/Finance or Admin may verify university fees.", 403);
      }
      try {
        assertUniversityFeeDecisionNotes({ action: data.action, notes: data.notes });
      } catch (notesErr) {
        throw new AuthError(
          notesErr instanceof Error ? notesErr.message : "A decision note is required.",
          400,
        );
      }

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Fee verification requires the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();
      const { data: existing, error: loadErr } = await client
        .from("university_fee_obligations")
        .select("*")
        .eq("id", data.obligationId)
        .maybeSingle();
      if (loadErr) throw new Error(loadErr.message);
      if (!existing) throw new AuthError("Fee obligation not found.", 404);

      try {
        assertUniversityFeeVerifyTransition({
          current: existing.status as UniversityFeeStatusDb,
          action: data.action,
        });
      } catch (transitionErr) {
        throw new AuthError(
          transitionErr instanceof Error ? transitionErr.message : "Invalid fee status transition.",
          400,
        );
      }

      const next: UniversityFeeStatusDb =
        data.action === "verify" ? "verified" : data.action === "waive" ? "waived" : "rejected";

      const { data: rpcRows, error: rpcErr } = await client.rpc(
        "verify_university_fee_obligation",
        {
          p_obligation_id: data.obligationId,
          p_action: data.action,
          p_notes: data.notes?.trim() || null,
          p_expected_status: existing.status as UniversityFeeStatusDb,
        },
      );

      if (rpcErr) {
        const mapped = mapVerifyUniversityFeeRpcError(rpcErr.message);
        throw new AuthError(mapped.message, mapped.status);
      }
      const rpcRow = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
      if (!rpcRow?.obligation_id) {
        throw new AuthError("University fee verification returned no result.", 500);
      }
      const { data: feeAfter, error: feeAfterErr } = await client
        .from("university_fee_obligations")
        .select("*")
        .eq("id", rpcRow.obligation_id)
        .maybeSingle();
      if (feeAfterErr) throw new Error(feeAfterErr.message);
      if (!feeAfter) throw new AuthError("Fee obligation not found.", 404);
      const row = feeAfter;

      // Verified university fees never mutate signup_fee_payments; only advance journey when relevant.
      if (next === "verified" || next === "waived") {
        if (row.kind === "application_fee") {
          await advanceStudentJourney(client, row.student_id, "application_submitted");
        } else if (row.kind === "offer_deposit" || row.kind === "tuition") {
          await advanceStudentJourney(client, row.student_id, "offer_received");
        } else if (row.kind === "visa_fee") {
          await advanceStudentJourney(client, row.student_id, "visa_preparation");
        }
      }

      return { ok: true as const, fee: mapFee(row) };
    } catch (error) {
      toError(error);
    }
  });

async function loadUniversityFeeQueue(
  session: TrustedSession,
  data: UniversityFeeQueueFilters,
): Promise<UniversityFeeView[]> {
  const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
  if (!usesSupabaseDataPlane(session)) return [];
  const client = requireAoSupabaseClient();
  if (data.studentId?.trim()) {
    await assertUniversityFeeStudentAccess(client, session, data.studentId.trim());
  }

  let q = client
    .from("university_fee_obligations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (data.status) q = q.eq("status", data.status);
  if (data.studentId?.trim()) q = q.eq("student_id", data.studentId.trim());
  if (data.kind) q = q.eq("kind", data.kind);
  if (data.from?.trim()) q = q.gte("due_date", data.from.trim());
  if (data.to?.trim()) q = q.lte("due_date", data.to.trim());
  if (data.reference?.trim()) q = q.ilike("reference_receipt", `%${data.reference.trim()}%`);
  if (!data.status && !data.studentId && !data.search && !data.kind && !data.from && !data.to) {
    q = q.in("status", ["claimed", "due"]);
  }

  const { data: rows, error } = await q;
  if (error) throw new Error(error.message);
  const studentIds = [...new Set((rows ?? []).map((r) => r.student_id))];
  const nameById = new Map<string, { full_name: string; case_id: string }>();
  if (studentIds.length) {
    const { data: students } = await client
      .from("students")
      .select("id, full_name, case_id")
      .in("id", studentIds);
    for (const s of students ?? []) {
      nameById.set(s.id, { full_name: s.full_name, case_id: s.case_id });
    }
  }
  return (rows ?? [])
    .map((row) =>
      mapFee({
        ...row,
        students: nameById.get(row.student_id) ?? null,
      }),
    )
    .filter((fee) => matchesUniversityFeeSearch(fee, data.search));
}

export const portalListUniversityFeeQueue = createServerFn({ method: "GET" })
  .validator((data: UniversityFeeQueueFilters | undefined) => data ?? {})
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireModulePermission(session, "fees_payments", 1, "university fee queue");
      const fees = await loadUniversityFeeQueue(session, data);
      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      let outstandingByCurrency: { currency: string; total: number }[] = [];
      if (usesSupabaseDataPlane(session)) {
        const client = requireAoSupabaseClient();
        const { data: snaps, error } = await client
          .from("university_fee_obligations")
          .select("status, amount, currency")
          .in("status", ["due", "claimed", "rejected"])
          .limit(5000);
        if (error) throw new Error(error.message);
        outstandingByCurrency = aggregateOutstandingByCurrency(
          (snaps ?? []).map((row) => ({
            status: row.status,
            amount: Number(row.amount),
            currency: row.currency ?? "PKR",
          })),
          "university",
        );
      }
      return { ok: true as const, fees, outstandingByCurrency };
    } catch (error) {
      toError(error);
    }
  });

export const portalSearchFinanceStudents = createServerFn({ method: "GET" })
  .validator((data: { q: string }) => data)
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireModulePermission(session, "fees_payments", 1, "student fee search");
      const q = data.q.trim();
      if (q.length < 2)
        return {
          ok: true as const,
          students: [] as Array<{ id: string; name: string; caseId: string }>,
        };

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        return {
          ok: true as const,
          students: [] as Array<{ id: string; name: string; caseId: string }>,
        };
      }
      const { sanitizeStudentSearchTerm, studentSearchOrClause } =
        await import("@/lib/student-search-query");
      const term = sanitizeStudentSearchTerm(q);
      if (!term) return { ok: true as const, students: [] };
      const client = requireAoSupabaseClient();
      const { data: rows, error } = await client
        .from("students")
        .select("id, full_name, case_id")
        .is("archived_at", null)
        .or(studentSearchOrClause(term))
        .order("updated_at", { ascending: false })
        .limit(8);
      if (error) throw new Error(error.message);
      return {
        ok: true as const,
        students: (rows ?? []).map((s) => ({
          id: s.id,
          name: s.full_name,
          caseId: s.case_id,
        })),
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalExportUniversityFeeQueue = createServerFn({ method: "GET" })
  .validator(
    (data: (UniversityFeeQueueFilters & { format?: "csv" | "xlsx" }) | undefined) => data ?? {},
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      denyFrontDeskConsultantWorkflows(session, "university fee export");
      await requireModulePermission(session, "fees_payments", 1, "university fee export");
      const fees = await loadUniversityFeeQueue(session, data);
      const rows = universityFeeExportRows(fees);
      const format = data.format === "xlsx" ? "xlsx" : "csv";
      const text = format === "xlsx" ? toExcelCsv(rows) : toCsv(rows);
      return {
        ok: true as const,
        fileName: `university-fees.${format === "xlsx" ? "xls" : "csv"}`,
        mimeType: "text/csv;charset=utf-8",
        contentBase64: Buffer.from(text, "utf8").toString("base64"),
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalExportSignupFeeQueue = createServerFn({ method: "GET" })
  .validator(
    (data: { status?: string; search?: string; format?: "csv" | "xlsx" } | undefined) => data ?? {},
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      const { denyFrontDeskConsultantWorkflows, requireSignupFeeVerifyPermission } =
        await import("@/server/staff-access");
      denyFrontDeskConsultantWorkflows(session, "signup fee export");
      requireSignupFeeVerifyPermission(session);
      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        return {
          ok: true as const,
          fileName: "signup-fees.csv",
          mimeType: "text/csv;charset=utf-8",
          contentBase64: Buffer.from(toCsv(signupFeeExportRows([])), "utf8").toString("base64"),
        };
      }
      const client = requireAoSupabaseClient();
      let q = client
        .from("signup_fee_payments")
        .select(
          "id, student_id, amount, currency, status, payment_method, reference_receipt, students(full_name, case_id)",
        )
        .order("updated_at", { ascending: false })
        .limit(200);
      const statuses = signupFeeStatusesForLedgerFilter(
        (data.status ?? "all") as SignupFeeLedgerStatusFilter,
      );
      if (statuses?.length === 1) q = q.eq("status", statuses[0]!);
      else if (statuses && statuses.length > 1) q = q.in("status", statuses);
      const { data: feeRows, error } = await q;
      if (error) throw new Error(error.message);
      const search = data.search?.trim().toLowerCase() ?? "";
      const mapped = (feeRows ?? [])
        .map((row) => {
          const student = row.students as {
            full_name?: string | null;
            case_id?: string | null;
          } | null;
          return {
            studentName: student?.full_name ?? null,
            caseId: student?.case_id ?? null,
            amount: Number(row.amount ?? 0),
            currency: row.currency,
            status: row.status,
            paymentMethod: row.payment_method,
            referenceReceipt: row.reference_receipt,
            voucherNumber: signupFeeVoucherNumber(row.id),
          };
        })
        .filter((row) => {
          if (!search) return true;
          return [row.studentName, row.caseId, row.referenceReceipt, row.voucherNumber, row.status]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(search);
        });
      const rows = signupFeeExportRows(mapped);
      const format = data.format === "xlsx" ? "xlsx" : "csv";
      const text = format === "xlsx" ? toExcelCsv(rows) : toCsv(rows);
      return {
        ok: true as const,
        fileName: `signup-fees.${format === "xlsx" ? "xls" : "csv"}`,
        mimeType: "text/csv;charset=utf-8",
        contentBase64: Buffer.from(text, "utf8").toString("base64"),
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalListFeeDecisionHistory = createServerFn({ method: "GET" })
  .validator(
    (data: { ledger: "signup" | "university"; entityId: string; studentId: string }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      const entityId = data.entityId.trim();
      const studentId = data.studentId.trim();
      if (!entityId || !studentId) throw new AuthError("Fee and student ids are required.", 400);

      if (data.ledger === "signup") {
        const { denyFrontDeskConsultantWorkflows, requireSignupFeeVerifyPermission } =
          await import("@/server/staff-access");
        denyFrontDeskConsultantWorkflows(session, "signup fee decision history");
        requireSignupFeeVerifyPermission(session);
      } else {
        await requireModulePermission(
          session,
          "fees_payments",
          1,
          "university fee decision history",
        );
      }

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Fee decision history requires the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();
      if (data.ledger === "signup") {
        const { data: fee, error: feeErr } = await client
          .from("signup_fee_payments")
          .select("id, student_id")
          .eq("id", entityId)
          .eq("student_id", studentId)
          .maybeSingle();
        if (feeErr) throw new Error(feeErr.message);
        if (!fee) throw new AuthError("Signup fee record not found.", 404);
      } else {
        const { data: fee, error: feeErr } = await client
          .from("university_fee_obligations")
          .select("id, student_id")
          .eq("id", entityId)
          .eq("student_id", studentId)
          .maybeSingle();
        if (feeErr) throw new Error(feeErr.message);
        if (!fee) throw new AuthError("University fee record not found.", 404);
        await assertUniversityFeeStudentAccess(client, session, studentId);
      }
      const entityType =
        data.ledger === "signup" ? "signup_fee_payments" : "university_fee_obligations";
      const { data: rows, error } = await client
        .from("audit_events")
        .select("id, actor_id, action, entity_type, entity_id, student_id, metadata, created_at")
        .eq("entity_id", entityId)
        .eq("entity_type", entityType)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new Error(error.message);

      return {
        ok: true as const,
        events: (rows ?? []).map((row) => ({
          id: row.id,
          action: row.action,
          actorId: row.actor_id,
          createdAt: row.created_at,
          metadata: row.metadata ?? null,
        })),
      };
    } catch (error) {
      toError(error);
    }
  });
