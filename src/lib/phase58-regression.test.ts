import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canDecideLeaveRequest } from "./hr-rules";
import { presentDocumentExpiry } from "./document-expiry-rules";
import { isStudentUpcomingAppointmentStatus } from "./appointment-upcoming";
import { publicUniversityWebsiteHref } from "./catalog-mappers";
import { stripClientDocumentStorage } from "./document-client-safety";
import { innerPageSeo } from "./cms-inner-pages";
import { DEFAULT_CMS_ABOUT } from "./cms-defaults";

function src(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("phase 5.8 non-Supabase regressions", () => {
  it("keeps leave self-decision denied and other-employee decisions gated", () => {
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: true,
        canDecide: true,
      }).ok,
    ).toBe(false);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: false,
        canDecide: false,
      }).ok,
    ).toBe(false);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: false,
        canDecide: true,
      }),
    ).toEqual({ ok: true, next: "approved" });
    expect(src("src/routes/admin/hr.tsx")).toMatch(/formatStatusLabel\(l\.leaveType\)/);
  });

  it("does not expose private storage paths in browser document UIs", () => {
    expect(src("src/components/portal/DocumentsQueue.tsx")).not.toMatch(/Storage path:/);
    expect(src("src/server/portal-documents.ts")).toMatch(/storagePath: null/);
    expect(src("src/server/portal-data.ts")).toMatch(/stripClientDocumentStorage/);
    expect(
      stripClientDocumentStorage({
        id: "d1",
        storagePath: "students/s1/file.pdf",
        storageBucket: "student-documents",
      }),
    ).toEqual({ id: "d1" });
  });

  it("shows expired and expiring document states from recorded dates only", () => {
    const now = Date.parse("2026-12-26T00:00:00.000Z");
    expect(presentDocumentExpiry("2026-12-15", now).label).toBe("Expired");
    expect(presentDocumentExpiry(undefined, now).label).toBe("—");
    expect(src("src/routes/student/documents.tsx")).toMatch(/presentDocumentExpiry/);
    expect(src("src/components/portal/StaffStudentDocumentsPanel.tsx")).toMatch(
      /presentDocumentExpiry/,
    );
  });

  it("keeps rescheduled appointments on the student upcoming card", () => {
    expect(isStudentUpcomingAppointmentStatus("Rescheduled")).toBe(true);
    expect(src("src/routes/student/dashboard.tsx")).toMatch(/isStudentUpcomingAppointmentStatus/);
    expect(src("src/routes/staff/appointments.tsx")).toMatch(/UTC/);
    expect(src("src/routes/staff/appointments.tsx")).not.toMatch(/Pakistan local date/);
    expect(src("src/components/portal/StudentProfileWorkspace.tsx")).toMatch(/Appointment history/);
    expect(src("src/components/portal/StudentProfileWorkspace.tsx")).toMatch(/getAppointments/);
  });

  it("applies published inner-page SEO and labels static fallback", () => {
    expect(
      innerPageSeo(DEFAULT_CMS_ABOUT, { title: "Fallback", description: "Static" }).title,
    ).toMatch(/About/);
    expect(src("src/routes/about.tsx")).toMatch(/PublishedInnerPageSeo/);
    expect(src("src/routes/services.tsx")).toMatch(/CmsContentSourceNote/);
    expect(src("src/hooks/use-published-cms.ts")).toMatch(/publishedInnerPage/);
  });

  it("never treats a non-http website as a public university link", () => {
    expect(publicUniversityWebsiteHref("https://example.edu")).toBe("https://example.edu");
    expect(publicUniversityWebsiteHref("ftp://example.edu")).toBeNull();
    expect(src("src/lib/catalog-mappers.ts")).toMatch(/ranking: "—"/);
  });

  it("keeps admin documents on the authorized review queue", () => {
    expect(src("src/routes/admin/documents.tsx")).toMatch(/DocumentsQueue/);
    expect(src("src/routes/admin/documents.tsx")).toMatch(/\/admin\/students\/\$studentId/);
  });

  it("does not add a public unauthenticated cron endpoint", () => {
    expect(src("vercel.json")).not.toMatch(/cron/i);
    expect(src("src/components/portal/TaskOperationsCenter.tsx")).toMatch(
      /no\s+public\s+cron URL/i,
    );
    expect(src("src/server/portal-tasks.ts")).toMatch(/TASK_AUTOMATION_CRON_SECRET/);
  });
});
