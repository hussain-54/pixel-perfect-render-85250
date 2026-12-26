/**
 * Live-plane task automation. Reads authorized Supabase rows and inserts
 * idempotent tasks keyed by reminder_ref. Never reads mock CRM fixtures.
 */
import type { AoDb } from "@/server/ao-data";
import { dayKeyInPortalTz, daysUntilDateKey } from "@/lib/task-time";
import {
  DEADLINE_ALERT_DAYS,
  DOCUMENT_EXPIRY_ALERT_DAYS,
  type TaskAutomationKind,
  type TaskAutomationRunResult,
} from "@/types/tasks-ops";
import { parseDocumentExpiryDate } from "@/lib/document-expiry-rules";

const EXPIRY_CATEGORIES = new Set(["Passport", "IELTS / English Test"]);

type LiveClient = AoDb;

function emptyByKind(): Record<TaskAutomationKind, number> {
  return {
    document_rejection: 0,
    application_deadline: 0,
    offer_expiry: 0,
    document_expiry: 0,
  };
}

async function findTaskByReminderRef(client: LiveClient, reminderRef: string) {
  const { data, error } = await client
    .from("tasks")
    .select("id")
    .eq("reminder_ref", reminderRef)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createLiveSystemTaskIdempotent(
  client: LiveClient,
  input: {
    reminderRef: string;
    title: string;
    description: string;
    studentId: string | null;
    assigneeId: string;
    dueAt: string;
    priorityLevel: "low" | "normal" | "high";
    relatedApplicationId?: string | null;
    relatedDocumentId?: string | null;
    createdBy?: string | null;
  },
): Promise<{ created: boolean; taskId: string | null }> {
  const existing = await findTaskByReminderRef(client, input.reminderRef);
  if (existing?.id) return { created: false, taskId: existing.id };

  const { data, error } = await client
    .from("tasks")
    .insert({
      title: input.title,
      description: input.description,
      student_id: input.studentId,
      assignee_id: input.assigneeId,
      created_by: input.createdBy ?? null,
      due_at: input.dueAt,
      priority: input.priorityLevel,
      status: "open",
      reminder_ref: input.reminderRef,
      related_application_id: input.relatedApplicationId ?? null,
      related_document_id: input.relatedDocumentId ?? null,
    })
    .select("id")
    .maybeSingle();

  if (error) {
    if (/duplicate|unique|reminder_ref/i.test(error.message)) {
      const raced = await findTaskByReminderRef(client, input.reminderRef);
      return { created: false, taskId: raced?.id ?? null };
    }
    throw new Error(error.message);
  }
  return { created: Boolean(data?.id), taskId: data?.id ?? null };
}

async function writeAutomationAudit(
  client: LiveClient,
  action: string,
  taskId: string | null,
  studentId: string | null,
) {
  try {
    const { writeAudit } = await import("@/services/db");
    await writeAudit(client, {
      action,
      entity_type: "task",
      entity_id: taskId,
      student_id: studentId,
      metadata: { source: "task_automation" },
    });
  } catch {
    /* audit is best-effort; task create remains authoritative */
  }
}

export async function automateLiveDocumentRejectionFollowUp(
  client: LiveClient,
  input: {
    documentId: string;
    studentId: string;
    category: string;
    note?: string | null;
    createdBy?: string | null;
  },
): Promise<{ created: boolean }> {
  const { data: student, error } = await client
    .from("students")
    .select("assigned_consultant_id")
    .eq("id", input.studentId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const assigneeId = student?.assigned_consultant_id ?? null;
  if (!assigneeId) return { created: false };

  const result = await createLiveSystemTaskIdempotent(client, {
    reminderRef: `auto:doc-reject:${input.documentId}`,
    title: `Follow up: rejected ${input.category}`,
    description: input.note?.trim()
      ? `Document rejected. Note: ${input.note.trim()}`
      : "Document rejection follow-up — request corrected upload.",
    studentId: input.studentId,
    assigneeId,
    dueAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
    priorityLevel: "high",
    relatedDocumentId: input.documentId,
    createdBy: input.createdBy ?? null,
  });
  if (result.created) {
    await writeAutomationAudit(
      client,
      "task.auto_document_rejection",
      result.taskId,
      input.studentId,
    );
  }
  return { created: result.created };
}

export async function automateLiveDocumentExpiryTask(
  client: LiveClient,
  doc: {
    id: string;
    student_id: string;
    doc_type: string;
    label: string;
    expires_on: string | null;
  },
  createdBy?: string | null,
): Promise<{ created: boolean }> {
  if (!EXPIRY_CATEGORIES.has(doc.doc_type)) return { created: false };
  const expiryKey = parseDocumentExpiryDate(doc.expires_on) ?? dayKeyInPortalTz(doc.expires_on);
  if (!expiryKey) return { created: false };
  const left = daysUntilDateKey(expiryKey);
  if (left === null || left > DOCUMENT_EXPIRY_ALERT_DAYS) return { created: false };

  const { data: student, error } = await client
    .from("students")
    .select("assigned_consultant_id")
    .eq("id", doc.student_id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const assigneeId = student?.assigned_consultant_id ?? null;
  if (!assigneeId) return { created: false };

  const result = await createLiveSystemTaskIdempotent(client, {
    reminderRef: `auto:doc-expiry:${doc.id}:${expiryKey}`,
    title: `${doc.doc_type} expiry alert — ${doc.label}`,
    description:
      left < 0
        ? `Recorded expiry ${expiryKey} is past. Confirm renewal.`
        : `Expiry ${expiryKey} is within ${DOCUMENT_EXPIRY_ALERT_DAYS} days.`,
    studentId: doc.student_id,
    assigneeId,
    dueAt: `${expiryKey}T09:00:00.000Z`,
    priorityLevel: left <= 14 ? "high" : "normal",
    relatedDocumentId: doc.id,
    createdBy: createdBy ?? null,
  });
  if (result.created) {
    await writeAutomationAudit(client, "task.auto_document_expiry", result.taskId, doc.student_id);
  }
  return { created: result.created };
}

export async function runLiveTaskAutomationSweep(
  client: LiveClient,
  opts?: { studentIds?: string[] | null; createdBy?: string | null },
): Promise<TaskAutomationRunResult> {
  const byKind = emptyByKind();
  const errors: string[] = [];
  let skipped = 0;
  const studentFilter = opts?.studentIds?.length ? opts.studentIds : null;

  let appsQuery = client
    .from("applications")
    .select("id,student_id,university_name,deadline,owned_by_consultant_id");
  if (studentFilter) appsQuery = appsQuery.in("student_id", studentFilter);
  const { data: apps, error: appsErr } = await appsQuery;
  if (appsErr) throw new Error(appsErr.message);

  for (const app of apps ?? []) {
    try {
      if (!app.deadline) continue;
      const key = dayKeyInPortalTz(app.deadline);
      if (!key) continue;
      const left = daysUntilDateKey(key);
      if (left === null || left < 0 || left > DEADLINE_ALERT_DAYS) continue;
      let assigneeId = app.owned_by_consultant_id ?? null;
      if (!assigneeId) {
        const { data: student } = await client
          .from("students")
          .select("assigned_consultant_id")
          .eq("id", app.student_id)
          .maybeSingle();
        assigneeId = student?.assigned_consultant_id ?? null;
      }
      if (!assigneeId) {
        skipped += 1;
        continue;
      }
      const result = await createLiveSystemTaskIdempotent(client, {
        reminderRef: `auto:app-deadline:${app.id}:${key}`,
        title: `Application deadline approaching — ${app.university_name}`,
        description: `Deadline ${key} (<${DEADLINE_ALERT_DAYS} days). Application ${app.id}.`,
        studentId: app.student_id,
        assigneeId,
        dueAt: `${key}T09:00:00.000Z`,
        priorityLevel: "high",
        relatedApplicationId: app.id,
        createdBy: opts?.createdBy ?? null,
      });
      if (result.created) {
        byKind.application_deadline += 1;
        await writeAutomationAudit(
          client,
          "task.auto_application_deadline",
          result.taskId,
          app.student_id,
        );
      } else {
        skipped += 1;
      }
    } catch (err) {
      errors.push(`application ${app.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  let offersQuery = client
    .from("offers")
    .select("id,student_id,application_id,status,response_deadline");
  if (studentFilter) offersQuery = offersQuery.in("student_id", studentFilter);
  const { data: offers, error: offersErr } = await offersQuery;
  if (offersErr) {
    errors.push(`offers: ${offersErr.message}`);
  } else {
    for (const offer of offers ?? []) {
      try {
        const status = String(offer.status ?? "").toLowerCase();
        if (status === "accepted" || status === "declined" || status === "expired") continue;
        const key = dayKeyInPortalTz(offer.response_deadline);
        if (!key) continue;
        const left = daysUntilDateKey(key);
        if (left === null || left < 0 || left > DEADLINE_ALERT_DAYS) continue;
        const { data: student } = await client
          .from("students")
          .select("assigned_consultant_id,full_name")
          .eq("id", offer.student_id)
          .maybeSingle();
        const assigneeId = student?.assigned_consultant_id ?? null;
        if (!assigneeId) {
          skipped += 1;
          continue;
        }
        const result = await createLiveSystemTaskIdempotent(client, {
          reminderRef: `auto:offer-expiry:${offer.id}:${key}`,
          title: `Remind ${student?.full_name ?? "student"}: Accept offer by ${key}`,
          description: `System generated trigger · Offer letter expiration (${offer.application_id})`,
          studentId: offer.student_id,
          assigneeId,
          dueAt: `${key}T09:00:00.000Z`,
          priorityLevel: left <= 3 ? "high" : "normal",
          relatedApplicationId: offer.application_id,
          createdBy: opts?.createdBy ?? null,
        });
        if (result.created) {
          byKind.offer_expiry += 1;
          await writeAutomationAudit(
            client,
            "task.auto_offer_expiry",
            result.taskId,
            offer.student_id,
          );
        } else {
          skipped += 1;
        }
      } catch (err) {
        errors.push(`offer ${offer.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  let docsQuery = client
    .from("student_documents")
    .select("id,student_id,doc_type,label,expires_on,status");
  if (studentFilter) docsQuery = docsQuery.in("student_id", studentFilter);
  const { data: docs, error: docsErr } = await docsQuery;
  if (docsErr) {
    errors.push(`documents: ${docsErr.message}`);
  } else {
    for (const doc of docs ?? []) {
      try {
        const { created } = await automateLiveDocumentExpiryTask(client, doc, opts?.createdBy);
        if (created) byKind.document_expiry += 1;
        else skipped += 1;
      } catch (err) {
        errors.push(`document ${doc.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (String(doc.status ?? "") === "rejected") {
        try {
          const { created } = await automateLiveDocumentRejectionFollowUp(client, {
            documentId: doc.id,
            studentId: doc.student_id,
            category: doc.doc_type || doc.label,
            createdBy: opts?.createdBy ?? null,
          });
          if (created) byKind.document_rejection += 1;
          else skipped += 1;
        } catch (err) {
          errors.push(
            `document rejection ${doc.id}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }
  }

  const created =
    byKind.application_deadline +
    byKind.offer_expiry +
    byKind.document_expiry +
    byKind.document_rejection;
  return {
    ranAt: new Date().toISOString(),
    created,
    skipped,
    failed: errors.length,
    errors: errors.slice(0, 20),
    byKind,
  };
}
