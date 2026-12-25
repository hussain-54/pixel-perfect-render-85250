/**
 * Pure HR leave RLS rules matching 20261224150000_hr_leave_deny_self_decision.sql.
 * Database enforcement is live only after the owner applies that migration.
 * can_mutate_hr() does not authorize self-approve or self-reject.
 */
import type { HrLeaveStatus } from "@/lib/hr-rules";

export function ownerCanSelfApproveLeave(): false {
  return false;
}

export function ownerLeaveUpdateAllowed(input: {
  isOwner: boolean;
  canMutateHr: boolean;
  currentStatus: HrLeaveStatus;
  nextStatus: HrLeaveStatus;
}): boolean {
  if (input.isOwner) {
    if (input.nextStatus === "approved" || input.nextStatus === "rejected") return false;
    if (input.currentStatus !== "pending") return false;
    return input.nextStatus === "cancelled";
  }
  if (!input.canMutateHr) return false;
  if (input.currentStatus !== "pending") return false;
  return (
    input.nextStatus === "approved" ||
    input.nextStatus === "rejected" ||
    input.nextStatus === "cancelled"
  );
}

export function ownerLeaveInsertAllowed(input: {
  isOwner: boolean;
  canMutateHr: boolean;
  status: HrLeaveStatus;
  decidedBy: string | null;
  decidedAt: string | null;
}): boolean {
  if (!input.isOwner && !input.canMutateHr) return false;
  return input.status === "pending" && input.decidedBy == null && input.decidedAt == null;
}
