import { rolesAtLeastAdmin, type AppRole } from "@/lib/roles";
import { canFullyApproveModule, type BusinessRole } from "@/lib/business-permissions";
import type { UniversityFeeStatusDb } from "@/types/database";

/** App-layer gate for university fee verify/waive/reject (claimed ≠ verified). */
export function canVerifyUniversityFeePayment(input: {
  appRole: AppRole;
  businessRole: BusinessRole | null;
}): boolean {
  if (rolesAtLeastAdmin(input.appRole)) return true;
  if (input.businessRole === "accounts_banking_finance" || input.businessRole === "manager") {
    return true;
  }
  return (
    canFullyApproveModule(input.businessRole, "fees_payments") ||
    canFullyApproveModule(input.businessRole, "banking_finance")
  );
}

const TERMINAL_UNIVERSITY_FEE_STATUSES: ReadonlySet<UniversityFeeStatusDb> = new Set([
  "verified",
  "waived",
]);

/** Claim is allowed from due or rejected. Already-claimed rows must not be re-claimed. */
export function assertUniversityFeeClaimable(status: UniversityFeeStatusDb): void {
  if (TERMINAL_UNIVERSITY_FEE_STATUSES.has(status)) {
    throw new Error(`This fee is already finalized (${status}).`);
  }
  if (status === "claimed") {
    throw new Error("This fee is already claimed and waiting for review.");
  }
  if (status !== "due" && status !== "rejected") {
    throw new Error(`Cannot claim a fee in status "${status}".`);
  }
}

/** Verify/reject require a prior claim; waive may also clear an open `due` obligation. */
export function assertUniversityFeeVerifyTransition(input: {
  current: UniversityFeeStatusDb;
  action: "verify" | "waive" | "reject";
}): void {
  if (TERMINAL_UNIVERSITY_FEE_STATUSES.has(input.current)) {
    throw new Error(`This fee is already finalized (${input.current}).`);
  }
  if (input.action === "waive") {
    if (input.current !== "due" && input.current !== "claimed" && input.current !== "rejected") {
      throw new Error(`Cannot waive a fee in status "${input.current}".`);
    }
    return;
  }
  // verify | reject — must be claimed (payment asserted) first
  if (input.current !== "claimed") {
    throw new Error(
      `Fee must be claimed before ${input.action}. Current status: ${input.current}.`,
    );
  }
}

/** Waive and reject must record a reason; verify may keep existing evidence. */
export function assertUniversityFeeDecisionNotes(input: {
  action: "verify" | "waive" | "reject";
  notes?: string | null | undefined;
}): void {
  if (input.action === "verify") return;
  if ((input.notes ?? "").trim().length < 3) {
    throw new Error(
      `A note of at least 3 characters is required to ${input.action} a university fee.`,
    );
  }
}
