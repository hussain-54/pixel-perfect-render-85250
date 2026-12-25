/**
 * University fee verify RPC helpers. Pure mapping — does not call the database.
 * A missing RPC must fail closed. Do not treat unrelated "does not exist"
 * errors as a missing verify_university_fee_obligation function.
 */

export type MappedUniversityFeeRpcError = {
  status: number;
  message: string;
};

export function isMissingUniversityFeeVerifyRpc(rawMessage: string | null | undefined): boolean {
  const message = (rawMessage ?? "").trim();
  if (!message) return false;
  if (/PGRST202/i.test(message)) return true;
  if (
    /Could not find the function/i.test(message) &&
    /verify_university_fee_obligation/i.test(message)
  ) {
    return true;
  }
  return /function(?:\s+\S+)?\s*verify_university_fee_obligation[\s\S]*does not exist/i.test(
    message,
  );
}

export function mapVerifyUniversityFeeRpcError(rawMessage: string): MappedUniversityFeeRpcError {
  const message = rawMessage.trim();
  if (isMissingUniversityFeeVerifyRpc(message)) {
    return {
      status: 503,
      message:
        "University fee verification RPC unavailable. Apply migration 20261224140000_university_fee_verify_rpc.sql.",
    };
  }
  if (/authentication required/i.test(message)) {
    return { status: 401, message: "Sign in required to verify university fees." };
  }
  if (/not authorized to verify university fees/i.test(message)) {
    return {
      status: 403,
      message: "Only Accounts/Finance or Admin may verify university fees.",
    };
  }
  if (/university fee obligation not found/i.test(message)) {
    return { status: 404, message: "Fee obligation not found." };
  }
  if (/invalid action/i.test(message)) {
    return { status: 400, message: "Invalid verification action." };
  }
  if (/decision note of at least 3/i.test(message)) {
    return { status: 400, message: "A decision note of at least 3 characters is required." };
  }
  if (/already finalized/i.test(message)) {
    return { status: 400, message: "This fee is already finalized." };
  }
  if (/must be claimed/i.test(message)) {
    return { status: 400, message: "Fee must be claimed before this decision." };
  }
  if (/cannot be waived/i.test(message)) {
    return { status: 400, message: "This fee cannot be waived from its current status." };
  }
  if (/status is stale/i.test(message)) {
    return {
      status: 409,
      message: "This fee changed while you were reviewing it. Refresh and try again.",
    };
  }
  if (/must use verify_university_fee_obligation/i.test(message)) {
    return {
      status: 409,
      message: "University fee decisions must use the verification RPC.",
    };
  }
  return {
    status: 400,
    message: "Could not verify the university fee. Try again or contact an administrator.",
  };
}
