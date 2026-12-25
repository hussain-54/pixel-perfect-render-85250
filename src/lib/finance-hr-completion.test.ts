import { describe, expect, it } from "vitest";
import {
  canEditModule,
  canFullyApproveModule,
  canViewModule,
  resolveBusinessRoleFromTrustedAppRole,
} from "./business-permissions";
import { assertFinanceDeskPostStatus, assertFinanceDeskReverseStatus } from "./finance-desk";
import {
  canSubmitLeaveForEmployee,
  isStaffProfileRole,
  leaveRangesOverlap,
  shouldRestoreActiveAfterLeave,
} from "./hr-rules";
import {
  assertUniversityFeeDecisionNotes,
  assertUniversityFeeVerifyTransition,
  canVerifyUniversityFeePayment,
} from "./university-fee-auth";
import {
  matchesUniversityFeeSearch,
  signupFeeExportRows,
  universityFeeExportRows,
  type UniversityFeeQueueRow,
} from "./university-fee-queue";

const claimedFee: UniversityFeeQueueRow = {
  studentId: "stu-1",
  studentName: "Amina Khan",
  studentCaseId: "GR-100",
  kind: "tuition",
  label: "Tuition instalment",
  amount: 25000,
  currency: "PKR",
  dueDate: "2026-12-01",
  status: "claimed",
  paymentMethod: "bank",
  referenceReceipt: "TX-88",
};

describe("university fee completion rules", () => {
  it("requires a decision note for waive and reject", () => {
    expect(() => assertUniversityFeeDecisionNotes({ action: "reject", notes: "no" })).toThrow(
      /at least 3/i,
    );
    expect(() => assertUniversityFeeDecisionNotes({ action: "waive", notes: "  " })).toThrow(
      /at least 3/i,
    );
    expect(() => assertUniversityFeeDecisionNotes({ action: "verify", notes: "" })).not.toThrow();
    expect(() =>
      assertUniversityFeeDecisionNotes({ action: "reject", notes: "duplicate slip" }),
    ).not.toThrow();
  });

  it("rejects a second verify after the row is no longer claimed", () => {
    expect(() =>
      assertUniversityFeeVerifyTransition({ current: "verified", action: "verify" }),
    ).toThrow(/already finalized/i);
    expect(() =>
      assertUniversityFeeVerifyTransition({ current: "rejected", action: "reject" }),
    ).toThrow(/must be claimed/i);
  });

  it("denies counsellor and Front Desk university verify while keeping queue view honest", () => {
    const counsellor = resolveBusinessRoleFromTrustedAppRole("consultant");
    expect(canVerifyUniversityFeePayment({ appRole: "consultant", businessRole: counsellor })).toBe(
      false,
    );
    expect(
      canVerifyUniversityFeePayment({
        appRole: "consultant",
        businessRole: "front_desk_student_affairs",
      }),
    ).toBe(false);
    expect(canFullyApproveModule("counsellor_consultant", "fees_payments")).toBe(false);
    expect(canViewModule("counsellor_consultant", "fees_payments")).toBe(true);
    expect(canViewModule("accounts_banking_finance", "fees_payments")).toBe(true);
    expect(canEditModule("accounts_banking_finance", "fees_payments")).toBe(true);
  });

  it("filters and exports university fee rows from stored fields only", () => {
    expect(matchesUniversityFeeSearch(claimedFee, "amina")).toBe(true);
    expect(matchesUniversityFeeSearch(claimedFee, "TX-88")).toBe(true);
    expect(matchesUniversityFeeSearch(claimedFee, "visa")).toBe(false);
    const rows = universityFeeExportRows([claimedFee]);
    expect(rows[0]).toContain("Reference");
    expect(rows[1]).toContain("TX-88");
    expect(signupFeeExportRows([{ studentName: "Amina", status: "claimed" }])[1]?.[0]).toBe(
      "Amina",
    );
  });
});

describe("finance desk post/reverse guards", () => {
  it("allows post only from draft and reverse only from posted non-reversal rows", () => {
    expect(() => assertFinanceDeskPostStatus("draft")).not.toThrow();
    expect(() => assertFinanceDeskPostStatus("posted")).toThrow(/drafts/i);
    expect(() => assertFinanceDeskReverseStatus("posted", "receipt")).not.toThrow();
    expect(() => assertFinanceDeskReverseStatus("draft", "receipt")).toThrow(/posted/i);
    expect(() => assertFinanceDeskReverseStatus("posted", "reversal")).toThrow(/reversal/i);
  });
});

describe("HR leave and profile completion rules", () => {
  it("detects overlapping leave ranges and blocks terminated submit", () => {
    expect(leaveRangesOverlap("2026-01-01", "2026-01-05", "2026-01-05", "2026-01-08")).toBe(true);
    expect(leaveRangesOverlap("2026-01-01", "2026-01-05", "2026-01-06", "2026-01-08")).toBe(false);
    expect(canSubmitLeaveForEmployee("terminated").ok).toBe(false);
    expect(canSubmitLeaveForEmployee("active").ok).toBe(true);
  });

  it("accepts staff profile links and restores active after leave ends", () => {
    expect(isStaffProfileRole("consultant")).toBe(true);
    expect(isStaffProfileRole("student")).toBe(false);
    expect(
      shouldRestoreActiveAfterLeave({
        employmentStatus: "on_leave",
        today: "2026-02-10",
        approvedLeaves: [{ startDate: "2026-02-01", endDate: "2026-02-05" }],
      }),
    ).toBe(true);
    expect(
      shouldRestoreActiveAfterLeave({
        employmentStatus: "on_leave",
        today: "2026-02-03",
        approvedLeaves: [{ startDate: "2026-02-01", endDate: "2026-02-05" }],
      }),
    ).toBe(false);
  });

  it("keeps counsellor HR mutate denied while HR view may remain", () => {
    expect(canViewModule("counsellor_consultant", "hr_attendance")).toBe(true);
    expect(canEditModule("counsellor_consultant", "hr_attendance")).toBe(false);
    expect(canViewModule("student_portal", "hr_attendance")).toBe(false);
    expect(canViewModule("student_portal", "banking_finance")).toBe(false);
  });
});
