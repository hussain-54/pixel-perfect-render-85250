import { describe, expect, it } from "vitest";
import { documentExpiryInputDenied, parseDocumentExpiryDate } from "./document-expiry-rules";

describe("document expiry rules", () => {
  it("accepts a valid YYYY-MM-DD date", () => {
    expect(parseDocumentExpiryDate("2026-12-31")).toBe("2026-12-31");
    expect(documentExpiryInputDenied("2026-12-31")).toBeNull();
  });

  it("treats an empty expiry as optional", () => {
    expect(parseDocumentExpiryDate("")).toBeNull();
    expect(documentExpiryInputDenied("")).toBeNull();
  });

  it("rejects malformed dates", () => {
    expect(parseDocumentExpiryDate("31-12-2026")).toBeNull();
    expect(documentExpiryInputDenied("2026-13-40")).toMatch(/YYYY-MM-DD/);
  });
});
