import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BUSINESS_PERMISSION_MATRIX, getPermissionLevel } from "./business-permissions";
import {
  canUpdateConsultationLeadStatus,
  filterLeadsForDeskScope,
  LEADS_STATUS_MODULE,
  LEADS_VIEW_MODULE,
} from "./lead-mappers";
import { resolveDocumentChecklist, checklistForCountry } from "@/types/documents-queue";
import {
  signupFeeClaimDenied,
  signupFeeNeverVerifiedAtRegistration,
} from "./signup-fee-claim-rules";
import {
  appointmentRescheduleConflicts,
  buildStaffAppointmentReschedule,
} from "./appointment-reschedule-rules";
import { documentExpiryInputDenied, parseDocumentExpiryDate } from "./document-expiry-rules";
import { mapUniversityWithPrograms } from "./catalog-mappers";
import { consultantMetricsFromLiveCounts, formatConsultantMetric } from "./consultant-mappers";
import { isLiveRecordId, resolveConsultantDisplayName } from "./live-display-names";
import { innerPageHeroCopy, publishedInnerPage } from "./cms-inner-pages";
import { validateDocumentDraft, documentsHaveUnpublishedChanges } from "./cms-rules";
import { DEFAULT_CMS_ABOUT } from "./cms-defaults";
import { adminSettingsPersistenceCoverage } from "./admin-settings-rules";
import type { Tables } from "@/types/database";

function src(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("phase 5.7 live document checklist", () => {
  it("uses the live student lookup and never mock students on the live plane", () => {
    const docs = src("src/server/portal-documents.ts");
    expect(docs).toMatch(/portalGetDocumentChecklist/);
    expect(docs).toMatch(/assertStudentVisibleDb/);
    expect(docs).toMatch(/listDocsForStudents/);
    expect(docs).toMatch(/resolveDocumentChecklist/);
    const liveBlock = docs.slice(docs.indexOf("portalGetDocumentChecklist"));
    expect(liveBlock).toMatch(/usesSupabaseDataPlane\(session\)/);
    expect(liveBlock).toMatch(/assertStudentVisibleDb\(client, session, studentId\)/);
  });

  it("resolves destination-specific, generic, and missing destinations", () => {
    expect(checklistForCountry("UK")?.length).toBeGreaterThan(0);
    expect(resolveDocumentChecklist("UK")?.kind).toBe("destination-specific");
    expect(resolveDocumentChecklist("Japan")?.kind).toBe("generic");
    expect(resolveDocumentChecklist("Japan")?.note).toMatch(/not a verified destination-specific/i);
    expect(resolveDocumentChecklist("")).toBeNull();
    expect(resolveDocumentChecklist("—")).toBeNull();
  });
});

describe("phase 5.7 live task automation", () => {
  it("keeps live sweep, rejection follow-up, and idempotent reminder refs", () => {
    const live = src("src/server/task-automation-live.ts");
    expect(live).toMatch(/createLiveSystemTaskIdempotent/);
    expect(live).toMatch(/reminder_ref/);
    expect(live).toMatch(/automateLiveDocumentRejectionFollowUp/);
    expect(live).toMatch(/university_name/);
    expect(live).toMatch(/response_deadline/);
    expect(src("src/server/portal-documents.ts")).toMatch(/automateLiveDocumentRejectionFollowUp/);
    expect(src("src/server/portal-tasks.ts")).toMatch(/runLiveTaskAutomationSweep/);
    expect(src("src/server/portal-tasks.ts")).toMatch(/TASK_AUTOMATION_CRON_SECRET/);
    expect(src("src/server/task-automation-scheduler.ts")).toMatch(
      /if \(process\.env\["VERCEL"\]\) return/,
    );
    expect(src("vercel.json")).not.toMatch(/cron/i);
  });
});

describe("phase 5.7 digital manager lead permissions", () => {
  it("uses digital marketing rather than students edit", () => {
    expect(LEADS_VIEW_MODULE).toBe("digital_marketing");
    expect(LEADS_STATUS_MODULE).toBe("digital_marketing");
    expect(getPermissionLevel("digital_manager", "digital_marketing")).toBe(3);
    expect(getPermissionLevel("digital_manager", "students")).toBe(1);
    expect(BUSINESS_PERMISSION_MATRIX.digital_manager[0]).toBe(1);
    expect(src("src/server/portal-data.ts")).toMatch(
      /requireModulePermission\(session, "digital_marketing", 1, "leads"\)/,
    );
    expect(src("src/server/portal-data.ts")).toMatch(
      /requireModulePermission\(session, "digital_marketing", 2, "lead status updates"\)/,
    );
    expect(src("src/server/portal-data.ts")).not.toMatch(
      /requireModulePermission\(session, "students", 2, "leads"\)/,
    );
  });

  it("lets digital managers see and update leads without student CRM edit", () => {
    const rows = [
      { id: "a", assigned_consultant_id: "desk-1" },
      { id: "b", assigned_consultant_id: null },
    ];
    expect(
      filterLeadsForDeskScope(rows, {
        isAdmin: false,
        isDigitalManager: true,
        deskId: null,
      }).map((r) => r.id),
    ).toEqual(["a", "b"]);
    expect(
      canUpdateConsultationLeadStatus({
        appRole: "consultant",
        businessRole: "digital_manager",
        deskId: null,
        assignedConsultantId: null,
      }),
    ).toBe(true);
    expect(
      canUpdateConsultationLeadStatus({
        appRole: "consultant",
        businessRole: "hr_system",
        deskId: null,
        assignedConsultantId: "desk-1",
      }),
    ).toBe(false);
    expect(src("src/routes/staff/leads.tsx")).toMatch(/digital_marketing/);
  });
});

describe("phase 5.7 signup fee proof", () => {
  const proof = {
    fileName: "receipt.pdf",
    mimeType: "application/pdf",
    contentBase64: Buffer.from("%PDF-1.4 proof").toString("base64"),
  };

  it("requires proof, method, and reference before a claim", () => {
    expect(
      signupFeeClaimDenied({
        markClaimed: true,
        paymentMethod: "Bank",
        referenceReceipt: "TX-1",
      }),
    ).toMatch(/proof/i);
    expect(
      signupFeeClaimDenied({
        markClaimed: true,
        paymentMethod: "Bank",
        referenceReceipt: "TX-1",
        proofFile: proof,
      }),
    ).toBeNull();
    expect(signupFeeNeverVerifiedAtRegistration("claimed")).toBe(true);
    expect(signupFeeNeverVerifiedAtRegistration("verified")).toBe(false);
  });

  it("wires proof into registration and never marks verified", () => {
    const intake = src("src/server/portal-intake.ts");
    expect(intake).toMatch(/signupFeeClaimDenied/);
    expect(intake).toMatch(/Demo sessions cannot create intake records/);
    expect(src("src/routes/staff/register.tsx")).toMatch(/proofFile/);
    expect(src("src/routes/staff/students.tsx")).toMatch(/Attach payment proof/);
  });
});

describe("phase 5.7 appointment reschedule", () => {
  it("requires a future slot and detects student conflicts", () => {
    const missing = buildStaffAppointmentReschedule({}, Date.parse("2026-01-01T00:00:00.000Z"));
    expect(missing.ok).toBe(false);
    const built = buildStaffAppointmentReschedule(
      { date: "2026-12-31", time: "10:00" },
      Date.parse("2026-01-01T00:00:00.000Z"),
      30,
    );
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.slot.scheduled_at).toBe("2026-12-31T10:00:00.000Z");
    expect(
      appointmentRescheduleConflicts("a1", built.slot, [
        {
          id: "a2",
          scheduled_at: "2026-12-31T10:15:00.000Z",
          duration_minutes: 30,
          status: "confirmed",
        },
      ]),
    ).toBe(true);
    expect(
      appointmentRescheduleConflicts("a1", built.slot, [
        {
          id: "a1",
          scheduled_at: "2026-12-31T10:00:00.000Z",
          duration_minutes: 30,
          status: "confirmed",
        },
      ]),
    ).toBe(false);
  });

  it("persists the new slot instead of a status-only update", () => {
    const data = src("src/server/portal-data.ts");
    expect(data).toMatch(/buildStaffAppointmentReschedule/);
    expect(data).toMatch(/patch\.scheduled_at = built\.slot\.scheduled_at/);
    expect(data).toMatch(/appointment\.rescheduled/);
    expect(src("src/routes/staff/appointments.tsx")).toMatch(/Reschedule appointment/);
    expect(src("src/services/db.ts")).toMatch(/scheduled_at/);
  });
});

describe("phase 5.7 remaining verified gaps", () => {
  it("reuses secure preview without exposing student storage paths", () => {
    expect(src("src/routes/student/documents.tsx")).toMatch(/DocumentSecurePreview/);
    expect(src("src/components/portal/StaffStudentDocumentsPanel.tsx")).toMatch(
      /DocumentSecurePreview/,
    );
    expect(src("src/server/portal-data.ts")).toMatch(/stripClientDocumentStorage/);
    expect(src("src/server/portal-documents.ts")).toMatch(
      /DOCUMENT_PREVIEW_TTL_SEC|createSignedUrl/,
    );
  });

  it("opens admin student profiles through the authorized workspace", () => {
    expect(src("src/routes/admin/students.tsx")).toMatch(/\/admin\/students\/\$studentId/);
    expect(src("src/routes/admin/students.$studentId.tsx")).toMatch(/getStudentProfile/);
    expect(src("src/routes/admin/dashboard.tsx")).toMatch(/\/admin\/students\/\$studentId/);
    expect(src("src/server/portal-officer.ts")).toMatch(/portalGetStudentProfile/);
  });

  it("keeps ranking separate from website URLs", () => {
    const uni = {
      id: "u1",
      name: "Test U",
      country: "UK",
      city: "London",
      website: "https://example.edu",
      logo_url: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
    } as Tables<"universities">;
    const mapped = mapUniversityWithPrograms(uni, []);
    expect(mapped.ranking).toBe("—");
    expect(mapped.website).toBe("https://example.edu");
    expect(src("src/components/site/blocks.tsx")).toMatch(/u\.website/);
    expect(src("src/components/site/blocks.tsx")).toMatch(/!\/\^https\?:\\\/\\\//);
  });

  it("shows honest consultant metrics instead of fabricated zeros for unavailable aggregates", () => {
    expect(formatConsultantMetric(null)).toBe("—");
    expect(formatConsultantMetric(4)).toBe("4");
    expect(
      consultantMetricsFromLiveCounts({
        students: 2,
        appointmentsCompleted: null,
        offers: 3,
      }).appointmentsCompleted,
    ).toBeNull();
    expect(src("src/server/portal-data.ts")).toMatch(/isSubmittedApplication/);
  });

  it("validates live expiry dates", () => {
    expect(parseDocumentExpiryDate("2026-12-31")).toBe("2026-12-31");
    expect(documentExpiryInputDenied("31-12-2026")).toMatch(/YYYY-MM-DD/);
    expect(src("src/server/portal-documents.ts")).toMatch(/expires_on/);
  });

  it("wires finance evidence notes and live name resolution", () => {
    expect(src("src/routes/admin/finance.tsx")).toMatch(/evidenceNotes/);
    expect(src("src/server/portal-finance.ts")).toMatch(/evidence_notes/);
    expect(isLiveRecordId("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(
      resolveConsultantDisplayName({
        consultantId: "11111111-1111-4111-8111-111111111111",
        consultantName: null,
        demoLookupName: "Mock Name",
        livePlane: true,
      }),
    ).toBeNull();
    expect(
      resolveConsultantDisplayName({
        consultantId: "c1",
        consultantName: null,
        demoLookupName: "Mock Name",
        livePlane: false,
      }),
    ).toBe("Mock Name");
  });

  it("keeps CMS inner pages published-only with static fallback", () => {
    expect(validateDocumentDraft("page.about", DEFAULT_CMS_ABOUT).ok).toBe(true);
    expect(documentsHaveUnpublishedChanges({ a: 1 }, null)).toBe(true);
    expect(publishedInnerPage({}, "page.about")).toBeNull();
    expect(
      innerPageHeroCopy(null, { eyebrow: "About us", title: "Fallback", body: "Static" }).title,
    ).toBe("Fallback");
    expect(src("src/server/portal-cms.ts")).toMatch(/page\.about/);
    expect(src("src/routes/admin/website.tsx")).toMatch(/page\.about/);
    expect(src("src/routes/about.tsx")).toMatch(/innerPageHeroCopy/);
  });

  it("labels notification settings as preference-only", () => {
    expect(adminSettingsPersistenceCoverage().deliveryNotWired).toEqual([
      "emailAdminsOnNewLeads",
      "studentDocumentAlerts",
    ]);
    expect(src("src/routes/admin/settings.tsx")).toMatch(/does not send email/);
  });
});
