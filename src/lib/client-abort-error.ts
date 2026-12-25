/**
 * Detect client-aborted HTTP/SSR work. Vite logs these as `read ECONNRESET`
 * and, if treated as Internal Server Error, broadcasts a HMR error overlay.
 */

const ABORT_CODES = new Set([
  "ECONNRESET",
  "ECONNABORTED",
  "EPIPE",
  "ERR_STREAM_PREMATURE_CLOSE",
  "ABORT_ERR",
]);

function errorCode(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const code = (value as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

function errorName(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  const name = (value as { name?: unknown }).name;
  return typeof name === "string" ? name : undefined;
}

function errorMessage(value: unknown): string {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  const message = (value as { message?: unknown }).message;
  return typeof message === "string" ? message : "";
}

export function isClientAbortError(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") {
    return /ECONNRESET|ECONNABORTED|socket hang up|aborted|ERR_STREAM_PREMATURE_CLOSE/i.test(value);
  }

  const code = errorCode(value);
  if (code && ABORT_CODES.has(code)) return true;
  if (errorName(value) === "AbortError") return true;

  const message = errorMessage(value);
  if (/read ECONNRESET|write ECONNRESET|ECONNRESET|socket hang up|request aborted/i.test(message)) {
    return true;
  }

  const cause = (value as { cause?: unknown }).cause;
  if (cause && cause !== value) return isClientAbortError(cause);
  return false;
}
