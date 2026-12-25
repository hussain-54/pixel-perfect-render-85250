import { describe, expect, it } from "vitest";
import { isClientAbortError } from "./client-abort-error";

describe("client abort error detection", () => {
  it("recognizes ECONNRESET objects, causes, and Vite log strings", () => {
    const reset = Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" });
    expect(isClientAbortError(reset)).toBe(true);
    expect(isClientAbortError({ cause: reset })).toBe(true);
    expect(isClientAbortError("[vite] Internal server error: read ECONNRESET")).toBe(true);
    expect(isClientAbortError(new DOMException("The operation was aborted.", "AbortError"))).toBe(
      true,
    );
  });

  it("does not treat ordinary application errors as client aborts", () => {
    expect(isClientAbortError(new Error("Invalid email or password"))).toBe(false);
    expect(isClientAbortError({ code: "EACCES", message: "permission denied" })).toBe(false);
    expect(isClientAbortError(null)).toBe(false);
  });
});
