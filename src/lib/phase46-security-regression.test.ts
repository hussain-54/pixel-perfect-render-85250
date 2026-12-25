import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluateProductionBuildArtifacts } from "./assert-production-build";
import { canDecideLeaveRequest } from "./hr-rules";
import { ownerLeaveInsertAllowed, ownerLeaveUpdateAllowed } from "./hr-leave-rls-rules";
import { financeDeskCanMutate, financeDeskCanView } from "./finance-desk-rls-rules";
import {
  isMissingUniversityFeeVerifyRpc,
  mapVerifyUniversityFeeRpcError,
} from "./university-fee-rpc";
import { canVerifyUniversityFeePayment } from "./university-fee-auth";

describe("phase 4.6 HR leave RLS rules", () => {
  it("denies owner self-approve and self-reject while allowing cancel", () => {
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(false);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "rejected",
      }),
    ).toBe(false);
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: true,
        canMutateHr: false,
        currentStatus: "pending",
        nextStatus: "cancelled",
      }),
    ).toBe(true);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: true,
        canDecide: false,
      }).ok,
    ).toBe(false);
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "cancel",
        isOwner: true,
        canDecide: false,
      }),
    ).toEqual({ ok: true, next: "cancelled" });
  });

  it("keeps HR mutate approve and denies owner insert of decided leave", () => {
    expect(
      ownerLeaveUpdateAllowed({
        isOwner: false,
        canMutateHr: true,
        currentStatus: "pending",
        nextStatus: "approved",
      }),
    ).toBe(true);
    expect(
      ownerLeaveInsertAllowed({
        isOwner: true,
        canMutateHr: false,
        status: "approved",
        decidedBy: null,
        decidedAt: null,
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
  });
});

describe("phase 4.6 finance desk matrix RLS rules", () => {
  it("separates view and mutate and denies counsellor, student, and HR defaults", () => {
    expect(
      financeDeskCanView({
        isAdmin: false,
        businessRole: "accounts_banking_finance",
        matrixPresent: true,
      }),
    ).toBe(true);
    expect(
      financeDeskCanMutate({
        isAdmin: false,
        businessRole: "accounts_banking_finance",
        matrixPresent: true,
      }),
    ).toBe(true);
    expect(
      financeDeskCanView({
        isAdmin: false,
        businessRole: "office_ops",
        matrixPresent: true,
      }),
    ).toBe(true);
    expect(
      financeDeskCanMutate({
        isAdmin: false,
        businessRole: "office_ops",
        matrixPresent: true,
      }),
    ).toBe(false);
    expect(
      financeDeskCanView({
        isAdmin: false,
        businessRole: "counsellor_consultant",
        matrixPresent: true,
      }),
    ).toBe(false);
    expect(
      financeDeskCanView({
        isAdmin: false,
        businessRole: "student_portal",
        matrixPresent: true,
      }),
    ).toBe(false);
    expect(
      financeDeskCanMutate({
        isAdmin: false,
        businessRole: "hr_system",
        matrixPresent: true,
      }),
    ).toBe(false);
  });

  it("falls back to hardcoded desk roles only when the matrix table is absent", () => {
    expect(
      financeDeskCanView({
        isAdmin: false,
        businessRole: "office_ops",
        matrixPresent: false,
      }),
    ).toBe(false);
    expect(
      financeDeskCanMutate({
        isAdmin: false,
        businessRole: "manager",
        matrixPresent: false,
      }),
    ).toBe(true);
  });
});

describe("phase 4.6 university fee RPC mapping", () => {
  it("maps unauthorized, invalid, and stale RPC errors", () => {
    expect(mapVerifyUniversityFeeRpcError("not authorized to verify university fees").status).toBe(
      403,
    );
    expect(mapVerifyUniversityFeeRpcError("invalid action").status).toBe(400);
    expect(mapVerifyUniversityFeeRpcError("university fee status is stale").status).toBe(409);
    expect(isMissingUniversityFeeVerifyRpc("Could not find the function PGRST202")).toBe(true);
    expect(isMissingUniversityFeeVerifyRpc("university fee status is stale")).toBe(false);
    expect(isMissingUniversityFeeVerifyRpc('relation "students" does not exist')).toBe(false);
    expect(mapVerifyUniversityFeeRpcError("Could not find the function PGRST202").status).toBe(503);
    expect(
      canVerifyUniversityFeePayment({
        appRole: "consultant",
        businessRole: "counsellor_consultant",
      }),
    ).toBe(false);
  });
});

describe("phase 4.6 production build assert", () => {
  it("rejects missing, empty, and placeholder server entries", () => {
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: false,
        serverIndexBytes: 0,
        serverIndexText: "",
      }).ok,
    ).toBe(false);
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: true,
        serverIndexBytes: 0,
        serverIndexText: "   ",
      }).ok,
    ).toBe(false);
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: true,
        serverIndexBytes: 24,
        serverIndexText: "placeholder server entry",
      }).ok,
    ).toBe(false);
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: true,
        serverIndexBytes: 48,
        serverIndexText: 'export default { fetch() { return new Response("ok"); } }',
      }).ok,
    ).toBe(true);
  });
});

describe("phase 4.6 migration static contracts (not applied here)", () => {
  const mig = (name: string) =>
    readFileSync(join(process.cwd(), "supabase", "migrations", name), "utf8");

  it("HR leave SQL blocks owner self-approve and keeps cancel", () => {
    const sql = mig("20261224120000_hr_leave_update_restrict.sql");
    expect(sql).toMatch(/status in \('pending', 'cancelled'\)/);
    expect(sql).toMatch(/employees may only cancel their own pending leave/);
    expect(sql).toMatch(/enforce_hr_leave_update_guard/);
  });

  it("finance desk SQL reads banking_finance matrix without anon grants", () => {
    const sql = mig("20261224130000_finance_desk_matrix_rls.sql");
    expect(sql).toMatch(/banking_finance/);
    expect(sql).toMatch(/permission_level/);
    expect(sql).toMatch(/>= 1/);
    expect(sql).toMatch(/>= 2/);
    expect(sql).not.toMatch(/grant .* to anon/i);
  });

  it("university fee RPC checks auth, expected status, and revokes anon execute", () => {
    const sql = mig("20261224140000_university_fee_verify_rpc.sql");
    expect(sql).toMatch(/verify_university_fee_obligation/);
    expect(sql).toMatch(/auth\.uid\(\) is null/);
    expect(sql).toMatch(/university fee status is stale/);
    expect(sql).toMatch(/security definer/i);
    expect(sql).toMatch(/set search_path = public/);
    expect(sql).toMatch(
      /revoke all on function public\.verify_university_fee_obligation[\s\S]*from anon/,
    );
    expect(sql).toMatch(/new\.status = 'claimed'/);
    expect(sql).toMatch(/students_select_university_fee_verifier/);
  });
});
