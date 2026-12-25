import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { canDecideLeaveRequest } from "./hr-rules";
import { specialtyOnlyPathAllowed } from "./specialty-desk-access";
import { assertUniversityFeeClaimable } from "./university-fee-auth";
import {
  isMissingUniversityFeeVerifyRpc,
  mapVerifyUniversityFeeRpcError,
} from "./university-fee-rpc";

describe("phase 5 university fee fail-closed mapping", () => {
  it("maps a missing verify RPC to 503 and ignores unrelated does-not-exist errors", () => {
    expect(
      isMissingUniversityFeeVerifyRpc(
        "Could not find the function public.verify_university_fee_obligation",
      ),
    ).toBe(true);
    expect(isMissingUniversityFeeVerifyRpc("PGRST202")).toBe(true);
    expect(isMissingUniversityFeeVerifyRpc('column "verified_by" does not exist')).toBe(false);
    expect(
      mapVerifyUniversityFeeRpcError(
        "Could not find the function public.verify_university_fee_obligation",
      ).status,
    ).toBe(503);
  });

  it("does not keep a JWT UPDATE fallback in the university verify handler", () => {
    const src = readFileSync(join(process.cwd(), "src/server/portal-finance.ts"), "utf8");
    const verifyFn = src.slice(src.indexOf("portalVerifyUniversityFeePayment"));
    expect(verifyFn).toMatch(/mapVerifyUniversityFeeRpcError/);
    expect(verifyFn).not.toMatch(/fallbackRow/);
    expect(verifyFn).not.toMatch(/isMissingUniversityFeeVerifyRpc/);
  });

  it("allows claim only from due or rejected", () => {
    expect(() => assertUniversityFeeClaimable("due")).not.toThrow();
    expect(() => assertUniversityFeeClaimable("rejected")).not.toThrow();
    expect(() => assertUniversityFeeClaimable("claimed")).toThrow(/already claimed/i);
    expect(() => assertUniversityFeeClaimable("verified")).toThrow(/already finalized/i);
  });
});

describe("phase 5 HR self-approve denial", () => {
  it("blocks owner approve/reject even when the owner can decide leave", () => {
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "approve",
        isOwner: true,
        canDecide: true,
      }),
    ).toEqual({ ok: false, error: "You cannot approve or reject your own leave request." });
    expect(
      canDecideLeaveRequest({
        currentStatus: "pending",
        action: "cancel",
        isOwner: true,
        canDecide: true,
      }),
    ).toEqual({ ok: true, next: "cancelled" });
  });
});

describe("phase 5 navigation contracts", () => {
  it("keeps admin dashboard and reports off consultant-only staff routes", () => {
    const dashboard = readFileSync(join(process.cwd(), "src/routes/admin/dashboard.tsx"), "utf8");
    const reports = readFileSync(join(process.cwd(), "src/routes/admin/reports.tsx"), "utf8");
    expect(dashboard).not.toMatch(/to="\/staff\//);
    expect(reports).not.toMatch(/to="\/staff\//);
    expect(dashboard).toMatch(/to="\/admin\/applications"/);
    expect(dashboard).toMatch(/to="\/admin\/students"/);
  });

  it("allows digital_manager Leads when marketing View is granted", () => {
    expect(specialtyOnlyPathAllowed("digital_manager", "/staff/leads")).toBe(true);
    expect(specialtyOnlyPathAllowed("digital_manager", "/staff/students")).toBe(false);
    expect(specialtyOnlyPathAllowed("hr_system", "/staff/leads")).toBe(false);
  });
});
