import { describe, expect, it, vi } from "vitest";
import { cloneDefaultPermissionMatrix } from "./business-permissions";
import { assertSpecialtyStaffModuleAccess } from "./specialty-desk-route-guard";

vi.mock("@tanstack/react-router", () => ({
  redirect: (opts: { to?: string; href?: string }) => {
    const err = new Error("REDIRECT") as Error & { redirect: typeof opts };
    err.redirect = opts;
    throw err;
  },
}));

describe("assertSpecialtyStaffModuleAccess", () => {
  it("redirects Admission away from digital_marketing (Leads) on default matrix", () => {
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "consultant",
        businessRole: "admission_team",
        module: "digital_marketing",
        matrix: cloneDefaultPermissionMatrix(),
      }),
    ).toThrow(/REDIRECT/);
  });

  it("allows Admission reports View on default matrix", () => {
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "consultant",
        businessRole: "admission_team",
        module: "reports",
        matrix: cloneDefaultPermissionMatrix(),
      }),
    ).not.toThrow();
  });

  it("allows Digital Manager digital_marketing", () => {
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "consultant",
        businessRole: "digital_manager",
        module: "digital_marketing",
        matrix: cloneDefaultPermissionMatrix(),
      }),
    ).not.toThrow();
  });

  it("counsellor default matrix allows fees/HR View and denies banking/marketing/ops", () => {
    const matrix = cloneDefaultPermissionMatrix();
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "consultant",
        businessRole: "counsellor_consultant",
        module: "fees_payments",
        matrix,
      }),
    ).not.toThrow();
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "consultant",
        businessRole: "counsellor_consultant",
        module: "hr_attendance",
        matrix,
      }),
    ).not.toThrow();
    for (const module of [
      "banking_finance",
      "digital_marketing",
      "orders_sales_purchase",
    ] as const) {
      expect(() =>
        assertSpecialtyStaffModuleAccess({
          appRole: "consultant",
          businessRole: "counsellor_consultant",
          module,
          matrix,
        }),
      ).toThrow(/REDIRECT/);
    }
  });

  it("student app role cannot open specialty staff modules", () => {
    expect(() =>
      assertSpecialtyStaffModuleAccess({
        appRole: "student",
        businessRole: "student_portal",
        module: "students",
        matrix: cloneDefaultPermissionMatrix(),
      }),
    ).toThrow(/REDIRECT/);
  });
});
