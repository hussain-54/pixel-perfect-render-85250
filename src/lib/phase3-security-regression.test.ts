/**
 * Phase 3 security regressions — unit helpers only.
 * Live IDOR / RLS / fee mutations remain BLOCKED without disposable staging identities.
 */
import { describe, expect, it } from "vitest";
import { BUSINESS_PERMISSION_MATRIX, canEditModule, canViewModule } from "./business-permissions";
import { resolveCrmListStudentIds } from "./student-crm-scope";
import { roleCanAccessPortal } from "./roles";
import { resolveDemoAuthEnabled } from "./demo-auth";
import { consultantMayAccessAdminPortal } from "./specialty-desk-access";

describe("Phase 3 counsellor default matrix", () => {
  it("grants View on fees, HR, and reports without inventing denials", () => {
    expect(BUSINESS_PERMISSION_MATRIX.counsellor_consultant).toEqual([
      2, 3, 1, 2, 1, 0, 1, 0, 0, 1, 0, 0,
    ]);
    expect(canViewModule("counsellor_consultant", "fees_payments")).toBe(true);
    expect(canEditModule("counsellor_consultant", "fees_payments")).toBe(false);
    expect(canViewModule("counsellor_consultant", "hr_attendance")).toBe(true);
    expect(canViewModule("counsellor_consultant", "reports")).toBe(true);
  });

  it("denies banking, marketing, and operations View on the default matrix", () => {
    expect(canViewModule("counsellor_consultant", "banking_finance")).toBe(false);
    expect(canViewModule("counsellor_consultant", "digital_marketing")).toBe(false);
    expect(canViewModule("counsellor_consultant", "orders_sales_purchase")).toBe(false);
  });
});

describe("Phase 3 student self-scope and portal isolation", () => {
  it("blocks a student from requesting another student id", () => {
    const result = resolveCrmListStudentIds({
      role: "student",
      ownStudentId: "stu-a",
      requestedStudentId: "stu-other",
      visibleStudentIds: ["stu-a", "stu-other"],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.status).toBe(403);
  });

  it("keeps student/consultant/admin portal shells isolated", () => {
    expect(roleCanAccessPortal("student", "staff")).toBe(false);
    expect(roleCanAccessPortal("student", "admin")).toBe(false);
    expect(roleCanAccessPortal("consultant", "admin")).toBe(false);
    expect(consultantMayAccessAdminPortal()).toBe(false);
    expect(roleCanAccessPortal("admin", "student")).toBe(false);
  });
});

describe("Phase 3 demo auth production hard-off", () => {
  it("disables demo auth whenever PROD is true", () => {
    expect(resolveDemoAuthEnabled({ PROD: true, DEV: false, VITE_ENABLE_DEMO_AUTH: "true" })).toBe(
      false,
    );
    expect(resolveDemoAuthEnabled({ PROD: true, DEV: true })).toBe(false);
  });

  it("enables demo auth only for non-production DEV", () => {
    expect(resolveDemoAuthEnabled({ PROD: false, DEV: true })).toBe(true);
    expect(resolveDemoAuthEnabled({ PROD: false, DEV: false })).toBe(false);
  });
});
