/**
 * Signup fee claim rules. Claimed is never verified.
 * A claimed fee requires method, reference, and a proof file (or an already stored proof).
 */
import { validateDocumentUpload } from "@/lib/document-storage";
import type { SignupFeeProofFileInput } from "@/types/intake";

export function signupFeeClaimDenied(input: {
  markClaimed?: boolean | undefined;
  paymentMethod?: string | null | undefined;
  referenceReceipt?: string | null | undefined;
  proofFile?: SignupFeeProofFileInput | null | undefined;
  hasStoredProof?: boolean | undefined;
}): string | null {
  if (!input.markClaimed) return null;
  if (!input.paymentMethod?.trim()) {
    return "Payment method is required when submitting proof.";
  }
  if (!input.referenceReceipt?.trim()) {
    return "Transaction / receipt reference is required when submitting payment proof.";
  }
  if (!input.proofFile && !input.hasStoredProof) {
    return "Payment proof is required when marking a signup fee as claimed.";
  }
  if (input.proofFile) {
    const raw = input.proofFile.contentBase64?.replace(/\s/g, "") ?? "";
    if (!raw) return "Payment proof file could not be decoded.";
    const padding = raw.endsWith("==") ? 2 : raw.endsWith("=") ? 1 : 0;
    const byteLength = Math.max(0, Math.floor((raw.length * 3) / 4) - padding);
    if (!byteLength) return "Payment proof file could not be decoded.";
    const checked = validateDocumentUpload({
      mimeType: input.proofFile.mimeType,
      byteLength,
      fileName: input.proofFile.fileName,
    });
    if (!checked.ok) return checked.error;
  }
  return null;
}

export function signupFeeNeverVerifiedAtRegistration(status: string | null | undefined): boolean {
  const value = (status ?? "").trim().toLowerCase();
  return value !== "verified" && value !== "waived";
}
