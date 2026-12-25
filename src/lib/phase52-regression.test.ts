import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { evaluateProductionBuildArtifacts } from "./assert-production-build";
import { isClientAbortError } from "./client-abort-error";
import { canDecideLeave, canDecideLeaveRequest, canMutateHr } from "./hr-rules";
import { ownerLeaveUpdateAllowed } from "./hr-leave-rls-rules";
import { roleCanAccessPortal, portalHomeByRole } from "./roles";
import { isFrontDeskDeniedPath, staffHomeForBusinessRole } from "./staff-business-access";
import { specialtyOnlyPathAllowed, consultantMayAccessAdminPortal } from "./specialty-desk-access";
import { canVerifyUniversityFeePayment } from "./university-fee-auth";
import {
  assertUniversityFeeClaimable,
  assertUniversityFeeDecisionNotes,
  assertUniversityFeeVerifyTransition,
} from "./university-fee-auth";
import { mapVerifyUniversityFeeRpcError } from "./university-fee-rpc";
import { resolveDemoAuthEnabled } from "./demo-auth";
import { canViewModule, canFullyApproveModule } from "./business-permissions";

describe("phase 5.2 auth and session lifecycle contracts", () => {
  it("keeps demo auth off in production and role homes stable", () => {
    expect(resolveDemoAuthEnabled({ PROD: true, DEV: false, VITE_ENABLE_DEMO_AUTH: "true" })).toBe(
      false,
    );
    expect(portalHomeByRole.student).toBe("/student/dashboard");
    expect(portalHomeByRole.consultant).toBe("/staff/dashboard");
    expect(portalHomeByRole.admin).toBe("/admin/dashboard");
    expect(portalHomeByRole.super_admin).toBe("/admin/dashboard");
  });

  it("treats aborted Vite connections as non-application errors", () => {
    expect(
      isClientAbortError(Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" })),
    ).toBe(true);
  });
});

describe("phase 5.2 role dashboards and navigation", () => {
  it("keeps portal isolation and consultant admin denial", () => {
    expect(roleCanAccessPortal("student", "student")).toBe(true);
    expect(roleCanAccessPortal("student", "staff")).toBe(false);
    expect(roleCanAccessPortal("consultant", "admin")).toBe(false);
    expect(roleCanAccessPortal("admin", "admin")).toBe(true);
    expect(consultantMayAccessAdminPortal()).toBe(false);
  });
});

describe("phase 5.2 Front Desk workflows", () => {
  it("lands Front Desk on the FD desk and denies counsellor CRM paths", () => {
    expect(staffHomeForBusinessRole("consultant", "front_desk_student_affairs")).toBe(
      "/staff/front-desk",
    );
    expect(isFrontDeskDeniedPath("/staff/dashboard")).toBe(true);
    expect(isFrontDeskDeniedPath("/staff/students")).toBe(true);
    expect(isFrontDeskDeniedPath("/staff/front-desk")).toBe(false);
    expect(isFrontDeskDeniedPath("/staff/register")).toBe(false);
  });
});

describe("phase 5.2 Finance workflows", () => {
  it("keeps accounts on banking/finance and denies counsellor verify", () => {
    expect(staffHomeForBusinessRole("consultant", "accounts_banking_finance")).toBe(
      "/staff/finance",
    );
    expect(canViewModule("accounts_banking_finance", "banking_finance")).toBe(true);
    expect(
      canVerifyUniversityFeePayment({
        appRole: "consultant",
        businessRole: "counsellor_consultant",
      }),
    ).toBe(false);
    expect(
      canVerifyUniversityFeePayment({
        appRole: "consultant",
        businessRole: "accounts_banking_finance",
      }),
    ).toBe(true);
  });
});

describe("phase 5.2 HR leave workflows", () => {
  it("preserves Phase 5.1 self-decision denial", () => {
    expect(canMutateHr({ appRole: "consultant", businessRole: "hr_system" })).toBe(true);
    expect(canDecideLeave({ appRole: "consultant", businessRole: "hr_system" })).toBe(true);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: true,
        canDecide: true,
      }).ok,
    ).toBe(false);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(false);
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql"),
      "utf8",
    );
    expect(sql).toMatch(/you cannot approve or reject your own leave request/);
  });
});

describe("phase 5.2 university application and fee verification", () => {
  it("requires claim-before-verify and fail-closes a missing verify RPC", () => {
    expect(() => assertUniversityFeeClaimable("claimed")).toThrow(/already claimed/i);
    expect(() => assertUniversityFeeVerifyTransition({ current: "due", action: "verify" })).toThrow(
      /must be claimed/i,
    );
    expect(() => assertUniversityFeeDecisionNotes({ action: "reject", notes: "no" })).toThrow(
      /at least 3/i,
    );
    expect(mapVerifyUniversityFeeRpcError("Could not find the function PGRST202").status).toBe(503);
    expect(canFullyApproveModule("front_desk_student_affairs", "fees_payments")).toBe(false);
  });
});

describe("phase 5.2 student portal and admin permissions", () => {
  it("keeps students off staff/admin and HR off counsellor CRM", () => {
    expect(roleCanAccessPortal("student", "admin")).toBe(false);
    expect(roleCanAccessPortal("admin", "student")).toBe(false);
    expect(specialtyOnlyPathAllowed("hr_system", "/staff/hr")).toBe(true);
    expect(specialtyOnlyPathAllowed("hr_system", "/staff/students")).toBe(false);
    expect(specialtyOnlyPathAllowed("accounts_banking_finance", "/staff/banking")).toBe(true);
  });
});

describe("phase 5.2 fail-closed production artifact assert", () => {
  it("rejects a missing server entry and keeps the assert script from writing one", () => {
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: false,
        serverIndexBytes: 0,
        serverIndexText: "",
      }).ok,
    ).toBe(false);
    const script = readFileSync(join(process.cwd(), "scripts/assert-production-build.mjs"), "utf8");
    expect(script).toMatch(/Never writes \.output\/server\/index\.mjs/);
    expect(script).not.toMatch(/writeFileSync/);
    expect(
      existsSync(
        join(process.cwd(), "supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql"),
      ),
    ).toBe(true);
  });
});
