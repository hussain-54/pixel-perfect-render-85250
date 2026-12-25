import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canDecideLeaveRequest } from "./hr-rules";
import { ownerLeaveInsertAllowed, ownerLeaveUpdateAllowed } from "./hr-leave-rls-rules";
import { specialtyOnlyPathAllowed } from "./specialty-desk-access";
import { mapVerifyUniversityFeeRpcError } from "./university-fee-rpc";

describe("phase 5.1 HR leave self-decision rules", () => {
  it("denies self-approve and self-reject for owners even when they can mutate HR", () => {
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(false);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "rejected",
      }),
    ).toBe(false);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(false);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: true,
        canDecide: true,
      }).ok,
    ).toBe(false);
  });

  it("keeps own pending cancel and HR decisions on another employee", () => {
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "cancelled",
      }),
    ).toBe(true);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "cancelled",
      }),
    ).toBe(true);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: false,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(true);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: false,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "rejected",
      }),
    ).toBe(true);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: false,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "cancelled",
      }),
    ).toBe(false);
  });

  it("allows only pending inserts and denies decided own inserts", () => {
    expect(
      ownerLeaveInsertAllowed({
        isOwner: true,
        canMutateHr: true,
        status: "approved",
        decidedBy: "user-1",
        decidedAt: "2026-12-24T00:00:00Z",
      }),
    ).toBe(false);
    expect(
      ownerLeaveInsertAllowed({
        isOwner: true,
        canMutateHr: false,
        status: "pending",
        decidedBy: null,
        decidedAt: null,
      }),
    ).toBe(true);
    expect(
      ownerLeaveInsertAllowed({
        isOwner: false,
        canMutateHr: true,
        status: "pending",
        decidedBy: null,
        decidedAt: null,
      }),
    ).toBe(true);
  });
});

describe("phase 5.1 migration static contracts (not applied here)", () => {
  const sql = readFileSync(
    join(process.cwd(), "supabase", "migrations", "20261224150000_hr_leave_deny_self_decision.sql"),
    "utf8",
  );
  const phase46 = readFileSync(
    join(process.cwd(), "supabase", "migrations", "20261224120000_hr_leave_update_restrict.sql"),
    "utf8",
  );

  it("does not rewrite the Phase 4.6 leave migration and closes the mutator early return", () => {
    expect(phase46).toMatch(/if public\.can_mutate_hr\(\) then/);
    expect(sql).not.toMatch(/if public\.can_mutate_hr\(\) then\s+return new;/);
    expect(sql).toMatch(/you cannot approve or reject your own leave request/);
    expect(sql).toMatch(/employees may only cancel their own pending leave/);
    expect(sql).toMatch(/enforce_hr_leave_insert_guard/);
    expect(sql).toMatch(/status = 'pending'/);
    expect(sql).not.toMatch(/grant .* to anon/i);
    expect(sql).not.toMatch(/disable row level security/i);
  });

  it("keeps identity checks on auth.uid helpers rather than client role names", () => {
    expect(sql).toMatch(/is_own_hr_employee/);
    expect(sql).toMatch(/can_mutate_hr/);
    expect(sql).not.toMatch(/current_setting\('request.jwt/);
  });
});

describe("phase 5.1 preserved app contracts", () => {
  it("keeps university verify fail-closed and Phase 5 navigation contracts", () => {
    const finance = readFileSync(join(process.cwd(), "src/server/portal-finance.ts"), "utf8");
    const verifyFn = finance.slice(finance.indexOf("portalVerifyUniversityFeePayment"));
    expect(verifyFn).toMatch(/mapVerifyUniversityFeeRpcError/);
    expect(verifyFn).not.toMatch(/fallbackRow/);
    expect(mapVerifyUniversityFeeRpcError("Could not find the function PGRST202").status).toBe(503);

    const hrUi = readFileSync(join(process.cwd(), "src/routes/admin/hr.tsx"), "utf8");
    expect(hrUi).toMatch(/data\.canDecideLeave && !isOwnLeave/);

    const dashboard = readFileSync(join(process.cwd(), "src/routes/admin/dashboard.tsx"), "utf8");
    const reports = readFileSync(join(process.cwd(), "src/routes/admin/reports.tsx"), "utf8");
    expect(dashboard).not.toMatch(/to="\/staff\//);
    expect(reports).not.toMatch(/to="\/staff\//);
    expect(specialtyOnlyPathAllowed("digital_manager", "/staff/leads")).toBe(true);
  });
});
