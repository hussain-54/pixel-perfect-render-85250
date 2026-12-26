import { describe, expect, it } from "vitest";
import {
  signupFeeClaimDenied,
  signupFeeNeverVerifiedAtRegistration,
} from "./signup-fee-claim-rules";

const proof = {
  fileName: "receipt.pdf",
  mimeType: "application/pdf",
  contentBase64: Buffer.from("%PDF-1.4 proof").toString("base64"),
};

describe("signup fee claim rules", () => {
  it("does not require proof when the fee is not claimed", () => {
    expect(signupFeeClaimDenied({ markClaimed: false })).toBeNull();
  });

  it("rejects a claimed fee without method, reference, or proof", () => {
    expect(signupFeeClaimDenied({ markClaimed: true })).toMatch(/method/i);
    expect(signupFeeClaimDenied({ markClaimed: true, paymentMethod: "Bank" })).toMatch(
      /reference/i,
    );
    expect(
      signupFeeClaimDenied({
        markClaimed: true,
        paymentMethod: "Bank",
        referenceReceipt: "TX-1",
      }),
    ).toMatch(/proof/i);
  });

  it("accepts a claimed fee with method, reference, and proof", () => {
    expect(
      signupFeeClaimDenied({
        markClaimed: true,
        paymentMethod: "Bank",
        referenceReceipt: "TX-1",
        proofFile: proof,
      }),
    ).toBeNull();
  });

  it("never treats registration as finance verification", () => {
    expect(signupFeeNeverVerifiedAtRegistration("claimed")).toBe(true);
    expect(signupFeeNeverVerifiedAtRegistration("unpaid")).toBe(true);
    expect(signupFeeNeverVerifiedAtRegistration("verified")).toBe(false);
  });
});
