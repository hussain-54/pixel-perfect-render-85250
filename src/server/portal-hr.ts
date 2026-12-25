/**
 * Milestone 3 — HR & Attendance workflows (permission-gated; separate from student CRM).
 */
import { createServerFn } from "@tanstack/react-start";
import {
  AuthError,
  requireRoles,
  requireTrustedSession,
  type TrustedSession,
} from "@/server/portal-auth";
import {
  isValidEmploymentTransition,
  summarizeAttendance,
  validateAttendanceDate,
  validateAttendanceStatus,
  validateEmployeeCreate,
  validateLeaveRange,
  canDecideLeaveRequest,
  canSubmitLeaveForEmployee,
  isStaffProfileRole,
  leaveRangesOverlap,
  shouldRestoreActiveAfterLeave,
  type HrAttendanceStatus,
  type HrEmploymentStatus,
} from "@/lib/hr-rules";
import {
  getPermissionLevelFromMatrix,
  resolveBusinessRoleFromTrustedAppRole,
  type BusinessRole,
} from "@/lib/business-permissions";
import { rolesAtLeastAdmin } from "@/lib/roles";
import { businessRoleFromSession, requireModulePermission } from "@/server/staff-access";
import { loadAuthorizationMatrix } from "@/server/permission-matrix-store";

function toError(error: unknown): never {
  if (error instanceof AuthError) {
    throw new Error(`${error.status}:${error.message}`);
  }
  throw error instanceof Error ? error : new Error("Authorization failed.");
}

async function resolveSessionBusinessRole(session: TrustedSession): Promise<BusinessRole | null> {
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

/** Loaded matrix gate (DB authoritative on live); preserves role restrictions via requireModulePermission. */
async function requireHrView(session: TrustedSession) {
  await requireModulePermission(session, "hr_attendance", 1, "HR & Attendance");
}

async function requireHrMutate(session: TrustedSession) {
  await requireModulePermission(session, "hr_attendance", 2, "HR record changes");
}

async function hrCapabilityFlags(session: TrustedSession, businessRole: BusinessRole | null) {
  if (rolesAtLeastAdmin(session.role)) {
    return { canMutate: true, canDecideLeave: true };
  }
  const loaded = await loadAuthorizationMatrix(session);
  if (loaded.source === "unavailable") {
    throw new AuthError(
      "Permission matrix is temporarily unavailable. Try again or contact an administrator.",
      503,
    );
  }
  const role = businessRoleFromSession(session) ?? businessRole;
  const level = getPermissionLevelFromMatrix(loaded.matrix, role, "hr_attendance");
  return { canMutate: level >= 2, canDecideLeave: level >= 3 };
}

export type HrEmployeeView = {
  id: string;
  employeeCode: string;
  fullName: string;
  department: string;
  jobTitle: string;
  status: string;
  hiredOn: string | null;
  profileId: string | null;
  reportingManagerId: string | null;
  reportingManagerName: string | null;
};

export type HrAttendanceView = {
  id: string;
  employeeId: string;
  workDate: string;
  status: string;
  notes: string | null;
};

export type HrLeaveView = {
  id: string;
  employeeId: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  decidedAt: string | null;
  decisionNote: string | null;
  createdAt: string;
};

function mapEmployee(
  e: {
    id: string;
    employee_code: string;
    full_name: string;
    department: string;
    job_title: string;
    status: string;
    hired_on: string | null;
    profile_id: string | null;
    reporting_manager_id?: string | null;
  },
  managerName: string | null = null,
  includeProfileId = true,
): HrEmployeeView {
  return {
    id: e.id,
    employeeCode: e.employee_code,
    fullName: e.full_name,
    department: e.department,
    jobTitle: e.job_title,
    status: e.status,
    hiredOn: e.hired_on,
    profileId: includeProfileId ? e.profile_id : null,
    reportingManagerId: e.reporting_manager_id ?? null,
    reportingManagerName: managerName,
  };
}

async function assertStaffProfileLink(
  client: Awaited<ReturnType<typeof import("@/server/ao-data").requireAoSupabaseClient>>,
  profileId: string,
) {
  const { data: profile, error } = await client
    .from("profiles")
    .select("id, role")
    .eq("id", profileId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile) throw new AuthError("Linked profile was not found.", 404);
  if (!isStaffProfileRole(profile.role)) {
    throw new AuthError("Employee profile links must point to a staff account.", 400);
  }
}

export const portalGetHrDashboard = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const session = await requireTrustedSession();
    requireRoles(session, ["consultant", "admin", "super_admin"]);
    const businessRole = await resolveSessionBusinessRole(session);
    await requireHrView(session);
    const caps = await hrCapabilityFlags(session, businessRole);

    const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");

    if (!usesSupabaseDataPlane(session)) {
      return {
        ok: true as const,
        employees: [] as HrEmployeeView[],
        attendance: [] as HrAttendanceView[],
        leavePending: [] as HrLeaveView[],
        todayAttendance: [] as HrAttendanceView[],
        summaries: summarizeAttendance([]),
        todaySummaries: summarizeAttendance([]),
        leaveApprovedCount: 0,
        leaveRejectedCount: 0,
        canMutate: caps.canMutate,
        canDecideLeave: caps.canDecideLeave,
        isSuperAdmin: session.role === "super_admin",
        selfEmployeeId: null as string | null,
      };
    }

    const client = requireAoSupabaseClient();
    const today = new Date().toISOString().slice(0, 10);
    const [empRes, attRes, leaveRes, todayAttRes, approvedLeaveRes, rejectedLeaveRes] =
      await Promise.all([
        client
          .from("hr_employees")
          .select(
            "id, employee_code, full_name, department, job_title, status, hired_on, profile_id, reporting_manager_id",
          )
          .order("full_name", { ascending: true })
          .limit(200),
        client
          .from("hr_attendance_records")
          .select("id, employee_id, work_date, status, notes")
          .order("work_date", { ascending: false })
          .limit(200),
        client
          .from("hr_leave_requests")
          .select(
            "id, employee_id, leave_type, start_date, end_date, reason, status, decided_at, decision_note, created_at",
          )
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(50),
        client
          .from("hr_attendance_records")
          .select("id, employee_id, work_date, status, notes")
          .eq("work_date", today)
          .limit(500),
        client
          .from("hr_leave_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved"),
        client
          .from("hr_leave_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "rejected"),
      ]);
    if (empRes.error) throw new Error(empRes.error.message);
    if (attRes.error) throw new Error(attRes.error.message);
    if (leaveRes.error) throw new Error(leaveRes.error.message);
    if (todayAttRes.error) throw new Error(todayAttRes.error.message);
    if (approvedLeaveRes.error) throw new Error(approvedLeaveRes.error.message);
    if (rejectedLeaveRes.error) throw new Error(rejectedLeaveRes.error.message);

    if (caps.canMutate) {
      const onLeaveIds = (empRes.data ?? [])
        .filter((e) => e.status === "on_leave")
        .map((e) => e.id);
      if (onLeaveIds.length) {
        const { data: approved } = await client
          .from("hr_leave_requests")
          .select("employee_id, start_date, end_date")
          .eq("status", "approved")
          .in("employee_id", onLeaveIds);
        for (const emp of empRes.data ?? []) {
          const leaves = (approved ?? [])
            .filter((l) => l.employee_id === emp.id)
            .map((l) => ({ startDate: l.start_date, endDate: l.end_date }));
          if (
            shouldRestoreActiveAfterLeave({
              employmentStatus: emp.status,
              today,
              approvedLeaves: leaves,
            })
          ) {
            await client.from("hr_employees").update({ status: "active" }).eq("id", emp.id);
            emp.status = "active";
          }
        }
      }
    }

    const selfEmployeeId =
      session.userId != null
        ? ((empRes.data ?? []).find((e) => e.profile_id === session.userId)?.id ?? null)
        : null;
    const nameById = new Map((empRes.data ?? []).map((e) => [e.id, e.full_name]));
    const employees = (empRes.data ?? []).map((e) =>
      mapEmployee(
        e,
        e.reporting_manager_id ? (nameById.get(e.reporting_manager_id) ?? null) : null,
        caps.canMutate,
      ),
    );
    const attendance = (attRes.data ?? []).map((r) => ({
      id: r.id,
      employeeId: r.employee_id,
      workDate: r.work_date,
      status: r.status,
      notes: r.notes,
    }));
    const leavePending = (leaveRes.data ?? []).map((l) => ({
      id: l.id,
      employeeId: l.employee_id,
      leaveType: l.leave_type,
      startDate: l.start_date,
      endDate: l.end_date,
      reason: l.reason,
      status: l.status,
      decidedAt: l.decided_at,
      decisionNote: l.decision_note,
      createdAt: l.created_at,
    }));
    const todayAttendance = (todayAttRes.data ?? []).map((r) => ({
      id: r.id,
      employeeId: r.employee_id,
      workDate: r.work_date,
      status: r.status,
      notes: r.notes,
    }));

    return {
      ok: true as const,
      employees,
      attendance,
      leavePending,
      todayAttendance,
      summaries: summarizeAttendance(attendance),
      todaySummaries: summarizeAttendance(todayAttendance),
      leaveApprovedCount: approvedLeaveRes.count ?? 0,
      leaveRejectedCount: rejectedLeaveRes.count ?? 0,
      canMutate: caps.canMutate,
      canDecideLeave: caps.canDecideLeave,
      isSuperAdmin: session.role === "super_admin",
      selfEmployeeId,
    };
  } catch (error) {
    toError(error);
  }
});

export const portalListHrEmployees = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const session = await requireTrustedSession();
    requireRoles(session, ["consultant", "admin", "super_admin"]);
    await requireHrView(session);
    const businessRole = await resolveSessionBusinessRole(session);
    const caps = await hrCapabilityFlags(session, businessRole);

    const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
    if (!usesSupabaseDataPlane(session)) {
      return { ok: true as const, employees: [] as HrEmployeeView[] };
    }
    const client = requireAoSupabaseClient();
    const { data, error } = await client
      .from("hr_employees")
      .select(
        "id, employee_code, full_name, department, job_title, status, hired_on, profile_id, reporting_manager_id",
      )
      .order("full_name", { ascending: true })
      .limit(200);
    if (error) throw new Error(error.message);
    const nameById = new Map((data ?? []).map((e) => [e.id, e.full_name]));
    return {
      ok: true as const,
      employees: (data ?? []).map((e) =>
        mapEmployee(
          e,
          e.reporting_manager_id ? (nameById.get(e.reporting_manager_id) ?? null) : null,
          caps.canMutate,
        ),
      ),
    };
  } catch (error) {
    toError(error);
  }
});

export const portalListHrAttendance = createServerFn({ method: "GET" })
  .validator((data: { from?: string; to?: string; employeeId?: string } | undefined) => data ?? {})
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      const businessRole = await resolveSessionBusinessRole(session);
      await requireHrView(session);
      const caps = await hrCapabilityFlags(session, businessRole);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        return {
          ok: true as const,
          records: [] as HrAttendanceView[],
          canMutate: caps.canMutate,
        };
      }

      const client = requireAoSupabaseClient();
      let q = client
        .from("hr_attendance_records")
        .select("id, employee_id, work_date, status, notes")
        .order("work_date", { ascending: false })
        .limit(200);
      if (data.from?.trim()) q = q.gte("work_date", data.from.trim());
      if (data.to?.trim()) q = q.lte("work_date", data.to.trim());
      if (data.employeeId?.trim()) q = q.eq("employee_id", data.employeeId.trim());

      const { data: rows, error } = await q;
      if (error) throw new Error(error.message);

      return {
        ok: true as const,
        records: (rows ?? []).map((r) => ({
          id: r.id,
          employeeId: r.employee_id,
          workDate: r.work_date,
          status: r.status,
          notes: r.notes,
        })),
        canMutate: caps.canMutate,
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalUpsertHrEmployee = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: string;
      employeeCode: string;
      fullName: string;
      department?: string;
      jobTitle?: string;
      status?: HrEmploymentStatus;
      hiredOn?: string;
      profileId?: string | null;
      reportingManagerId?: string | null;
    }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrMutate(session);

      const validated = validateEmployeeCreate(data);
      if (!validated.ok) throw new AuthError(validated.error, 400);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("HR mutations require the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();

      const profileId = data.profileId?.trim() || null;
      if (profileId) {
        await assertStaffProfileLink(client, profileId);
        let dupQ = client.from("hr_employees").select("id").eq("profile_id", profileId).limit(1);
        if (data.id?.trim()) dupQ = dupQ.neq("id", data.id.trim());
        const { data: dup } = await dupQ.maybeSingle();
        if (dup) {
          throw new AuthError("This profile is already linked to another employee.", 409);
        }
      }

      if (data.id?.trim()) {
        const { data: existing, error: loadErr } = await client
          .from("hr_employees")
          .select("*")
          .eq("id", data.id.trim())
          .maybeSingle();
        if (loadErr) throw new Error(loadErr.message);
        if (!existing) throw new AuthError("Employee not found.", 404);

        const nextStatus = (data.status ?? existing.status) as HrEmploymentStatus;
        if (
          !isValidEmploymentTransition({
            from: existing.status as HrEmploymentStatus,
            to: nextStatus,
            appRole: session.role,
          })
        ) {
          throw new AuthError(
            "Invalid employment status transition (rehire of terminated staff requires Super Admin).",
            400,
          );
        }

        const { data: row, error } = await client
          .from("hr_employees")
          .update({
            employee_code: data.employeeCode.trim(),
            full_name: data.fullName.trim(),
            department: data.department?.trim() ?? existing.department,
            job_title: data.jobTitle?.trim() ?? existing.job_title,
            status: nextStatus,
            hired_on: data.hiredOn?.trim() || existing.hired_on,
            profile_id: profileId,
            reporting_manager_id:
              data.reportingManagerId === undefined
                ? existing.reporting_manager_id
                : data.reportingManagerId?.trim() || null,
          })
          .eq("id", existing.id)
          .select("*")
          .single();
        if (error) {
          if (/unique|duplicate/i.test(error.message)) {
            throw new AuthError("Employee code or profile link already exists.", 409);
          }
          throw new Error(error.message);
        }

        const { writeAudit } = await import("@/services/db");
        await writeAudit(client, {
          action: "hr.employee.update",
          entity_type: "hr_employees",
          entity_id: row.id,
          metadata: { status: row.status, employee_code: row.employee_code },
        });

        return { ok: true as const, employee: mapEmployee(row) };
      }

      const { data: row, error } = await client
        .from("hr_employees")
        .insert({
          employee_code: data.employeeCode.trim(),
          full_name: data.fullName.trim(),
          department: data.department?.trim() || "",
          job_title: data.jobTitle?.trim() || "",
          status: data.status ?? "active",
          hired_on: data.hiredOn?.trim() || null,
          profile_id: profileId,
          reporting_manager_id: data.reportingManagerId?.trim() || null,
        })
        .select("*")
        .single();
      if (error) {
        if (/unique|duplicate/i.test(error.message)) {
          throw new AuthError("Employee code or profile link already exists.", 409);
        }
        throw new Error(error.message);
      }

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "hr.employee.create",
        entity_type: "hr_employees",
        entity_id: row.id,
        metadata: { status: row.status, employee_code: row.employee_code },
      });

      return { ok: true as const, employee: mapEmployee(row) };
    } catch (error) {
      toError(error);
    }
  });

export const portalRecordHrAttendance = createServerFn({ method: "POST" })
  .validator(
    (data: { employeeId: string; workDate: string; status: HrAttendanceStatus; notes?: string }) =>
      data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrMutate(session);

      const dateCheck = validateAttendanceDate(data.workDate);
      if (!dateCheck.ok) throw new AuthError(dateCheck.error, 400);
      const statusCheck = validateAttendanceStatus(data.status);
      if (!statusCheck.ok) throw new AuthError(statusCheck.error, 400);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Attendance requires the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();

      const { data: emp } = await client
        .from("hr_employees")
        .select("id, status")
        .eq("id", data.employeeId)
        .maybeSingle();
      if (!emp) throw new AuthError("Employee not found.", 404);
      if (emp.status === "terminated") {
        throw new AuthError("Cannot record attendance for a terminated employee.", 400);
      }

      const { data: existing } = await client
        .from("hr_attendance_records")
        .select("id")
        .eq("employee_id", data.employeeId)
        .eq("work_date", dateCheck.date)
        .maybeSingle();
      if (existing) {
        throw new AuthError(
          "Attendance already exists for this employee and date. Use correction instead.",
          409,
        );
      }

      const { data: row, error } = await client
        .from("hr_attendance_records")
        .insert({
          employee_id: data.employeeId,
          work_date: dateCheck.date,
          status: statusCheck.status,
          notes: data.notes?.trim() || null,
          recorded_by: session.userId ?? null,
        })
        .select("*")
        .single();
      if (error) {
        if (/unique|duplicate/i.test(error.message)) {
          throw new AuthError(
            "Attendance already exists for this employee and date. Use correction instead.",
            409,
          );
        }
        throw new Error(error.message);
      }

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "hr.attendance.record",
        entity_type: "hr_attendance_records",
        entity_id: row.id,
        metadata: { employee_id: row.employee_id, work_date: row.work_date, status: row.status },
      });

      return {
        ok: true as const,
        record: {
          id: row.id,
          employeeId: row.employee_id,
          workDate: row.work_date,
          status: row.status,
          notes: row.notes,
        },
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalCorrectHrAttendance = createServerFn({ method: "POST" })
  .validator((data: { attendanceId: string; status: HrAttendanceStatus; reason: string }) => data)
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrMutate(session);

      const reason = data.reason.trim();
      if (reason.length < 3)
        throw new AuthError("Correction reason is required (min 3 chars).", 400);
      const statusCheck = validateAttendanceStatus(data.status);
      if (!statusCheck.ok) throw new AuthError(statusCheck.error, 400);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Attendance correction requires the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();

      const { data: existing, error: loadErr } = await client
        .from("hr_attendance_records")
        .select("*")
        .eq("id", data.attendanceId)
        .maybeSingle();
      if (loadErr) throw new Error(loadErr.message);
      if (!existing) throw new AuthError("Attendance record not found.", 404);
      if (existing.status === statusCheck.status) {
        throw new AuthError("New status must differ from the current status.", 400);
      }

      const { data: emp } = await client
        .from("hr_employees")
        .select("status")
        .eq("id", existing.employee_id)
        .maybeSingle();
      if (emp?.status === "terminated") {
        throw new AuthError("Cannot correct attendance for a terminated employee.", 400);
      }

      const { data: row, error } = await client
        .from("hr_attendance_records")
        .update({
          status: statusCheck.status,
          notes: existing.notes,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);

      const { error: corrErr } = await client.from("hr_attendance_corrections").insert({
        attendance_id: existing.id,
        previous_status: existing.status,
        new_status: statusCheck.status,
        reason,
        corrected_by: session.userId ?? null,
      });
      if (corrErr) throw new Error(corrErr.message);

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "hr.attendance.correct",
        entity_type: "hr_attendance_records",
        entity_id: row.id,
        metadata: {
          previous_status: existing.status,
          new_status: statusCheck.status,
          reason,
        },
      });

      return {
        ok: true as const,
        record: {
          id: row.id,
          employeeId: row.employee_id,
          workDate: row.work_date,
          status: row.status,
          notes: row.notes,
        },
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalSubmitHrLeave = createServerFn({ method: "POST" })
  .validator(
    (data: {
      employeeId: string;
      leaveType?: "annual" | "sick" | "unpaid" | "other";
      startDate: string;
      endDate: string;
      reason: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrView(session);
      const businessRole = await resolveSessionBusinessRole(session);
      // Employees linked by profile may submit; HR may submit on behalf.
      const mutateOk = (await hrCapabilityFlags(session, businessRole)).canMutate;

      const range = validateLeaveRange(data.startDate, data.endDate);
      if (!range.ok) throw new AuthError(range.error, 400);
      if (!data.reason.trim()) throw new AuthError("Leave reason is required.", 400);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Leave requests require the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();

      const { data: emp } = await client
        .from("hr_employees")
        .select("id, profile_id, status")
        .eq("id", data.employeeId)
        .maybeSingle();
      if (!emp) throw new AuthError("Employee not found.", 404);
      const leaveAllowed = canSubmitLeaveForEmployee(emp.status);
      if (!leaveAllowed.ok) throw new AuthError(leaveAllowed.error, 400);
      const isOwner = Boolean(session.userId && emp.profile_id === session.userId);
      if (!mutateOk && !isOwner) {
        throw new AuthError("You may only submit leave for your own employee record.", 403);
      }

      const { data: existingLeave, error: overlapErr } = await client
        .from("hr_leave_requests")
        .select("id, start_date, end_date, status")
        .eq("employee_id", data.employeeId)
        .in("status", ["pending", "approved"]);
      if (overlapErr) throw new Error(overlapErr.message);
      const overlaps = (existingLeave ?? []).some((row) =>
        leaveRangesOverlap(
          data.startDate.trim(),
          data.endDate.trim(),
          row.start_date,
          row.end_date,
        ),
      );
      if (overlaps) {
        throw new AuthError(
          "This employee already has pending or approved leave in that date range.",
          409,
        );
      }

      const { data: row, error } = await client
        .from("hr_leave_requests")
        .insert({
          employee_id: data.employeeId,
          leave_type: data.leaveType ?? "annual",
          start_date: data.startDate.trim(),
          end_date: data.endDate.trim(),
          reason: data.reason.trim(),
          status: "pending",
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: "hr.leave.submit",
        entity_type: "hr_leave_requests",
        entity_id: row.id,
        metadata: { employee_id: row.employee_id, status: row.status },
      });

      return {
        ok: true as const,
        leave: {
          id: row.id,
          employeeId: row.employee_id,
          leaveType: row.leave_type,
          startDate: row.start_date,
          endDate: row.end_date,
          reason: row.reason,
          status: row.status,
          decidedAt: row.decided_at,
          decisionNote: row.decision_note,
          createdAt: row.created_at,
        },
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalDecideHrLeave = createServerFn({ method: "POST" })
  .validator(
    (data: { leaveId: string; action: "approve" | "reject" | "cancel"; note?: string }) => data,
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrView(session);
      const businessRole = await resolveSessionBusinessRole(session);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        throw new AuthError("Leave decisions require the live data plane.", 400);
      }
      const client = requireAoSupabaseClient();

      const { data: existing, error: loadErr } = await client
        .from("hr_leave_requests")
        .select("*")
        .eq("id", data.leaveId)
        .maybeSingle();
      if (loadErr) throw new Error(loadErr.message);
      if (!existing) throw new AuthError("Leave request not found.", 404);

      const { data: emp } = await client
        .from("hr_employees")
        .select("profile_id")
        .eq("id", existing.employee_id)
        .maybeSingle();
      const ownerProfileId = emp?.profile_id ?? null;

      const isOwner = Boolean(session.userId && ownerProfileId === session.userId);
      const decideOk = (await hrCapabilityFlags(session, businessRole)).canDecideLeave;
      const decision = canDecideLeaveRequest({
        currentStatus: existing.status,
        action: data.action,
        isOwner,
        canDecide: decideOk,
      });
      if (!decision.ok) throw new AuthError(decision.error, 403);
      if (data.action === "reject" && (data.note ?? "").trim().length < 3) {
        throw new AuthError("A rejection reason of at least 3 characters is required.", 400);
      }

      const { data: row, error } = await client
        .from("hr_leave_requests")
        .update({
          status: decision.next,
          decided_by:
            data.action === "cancel" && isOwner && !decideOk ? null : (session.userId ?? null),
          decided_at: new Date().toISOString(),
          decision_note: data.note?.trim() || null,
        })
        .eq("id", existing.id)
        .eq("status", "pending")
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!row)
        throw new AuthError("This leave request was already decided. Refresh and try again.", 409);

      if (decision.next === "approved") {
        await client
          .from("hr_employees")
          .update({ status: "on_leave" })
          .eq("id", row.employee_id)
          .eq("status", "active");
      }

      const { writeAudit } = await import("@/services/db");
      await writeAudit(client, {
        action: `hr.leave.${data.action}`,
        entity_type: "hr_leave_requests",
        entity_id: row.id,
        metadata: { status: row.status, employee_id: row.employee_id },
      });

      return {
        ok: true as const,
        leave: {
          id: row.id,
          employeeId: row.employee_id,
          leaveType: row.leave_type,
          startDate: row.start_date,
          endDate: row.end_date,
          reason: row.reason,
          status: row.status,
          decidedAt: row.decided_at,
          decisionNote: row.decision_note,
          createdAt: row.created_at,
        },
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalListHrAttendanceCorrections = createServerFn({ method: "GET" })
  .validator((data: { attendanceId?: string } | undefined) => data ?? {})
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrView(session);
      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        return {
          ok: true as const,
          corrections: [] as Array<{
            id: string;
            attendanceId: string;
            previousStatus: string;
            newStatus: string;
            reason: string;
            createdAt: string;
          }>,
        };
      }
      const client = requireAoSupabaseClient();
      let q = client
        .from("hr_attendance_corrections")
        .select("id, attendance_id, previous_status, new_status, reason, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (data.attendanceId?.trim()) q = q.eq("attendance_id", data.attendanceId.trim());
      const { data: rows, error } = await q;
      if (error) throw new Error(error.message);
      return {
        ok: true as const,
        corrections: (rows ?? []).map((r) => ({
          id: r.id,
          attendanceId: r.attendance_id,
          previousStatus: r.previous_status,
          newStatus: r.new_status,
          reason: r.reason,
          createdAt: r.created_at,
        })),
      };
    } catch (error) {
      toError(error);
    }
  });

export const portalListHrLeave = createServerFn({ method: "GET" })
  .validator(
    (data: { status?: string; employeeId?: string; from?: string; to?: string } | undefined) =>
      data ?? {},
  )
  .handler(async ({ data }) => {
    try {
      const session = await requireTrustedSession();
      requireRoles(session, ["consultant", "admin", "super_admin"]);
      await requireHrView(session);

      const { usesSupabaseDataPlane, requireAoSupabaseClient } = await import("@/server/ao-data");
      if (!usesSupabaseDataPlane(session)) {
        return { ok: true as const, leaves: [] as HrLeaveView[] };
      }
      const client = requireAoSupabaseClient();
      let q = client
        .from("hr_leave_requests")
        .select(
          "id, employee_id, leave_type, start_date, end_date, reason, status, decided_at, decision_note, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(100);
      const statusFilter = data.status?.trim();
      if (
        statusFilter === "pending" ||
        statusFilter === "approved" ||
        statusFilter === "rejected" ||
        statusFilter === "cancelled"
      ) {
        q = q.eq("status", statusFilter);
      }
      if (data.employeeId?.trim()) q = q.eq("employee_id", data.employeeId.trim());
      if (data.from?.trim()) q = q.gte("end_date", data.from.trim());
      if (data.to?.trim()) q = q.lte("start_date", data.to.trim());

      const { data: rows, error } = await q;
      if (error) throw new Error(error.message);

      return {
        ok: true as const,
        leaves: (rows ?? []).map((l) => ({
          id: l.id,
          employeeId: l.employee_id,
          leaveType: l.leave_type,
          startDate: l.start_date,
          endDate: l.end_date,
          reason: l.reason,
          status: l.status,
          decidedAt: l.decided_at,
          decisionNote: l.decision_note,
          createdAt: l.created_at,
        })),
      };
    } catch (error) {
      toError(error);
    }
  });
