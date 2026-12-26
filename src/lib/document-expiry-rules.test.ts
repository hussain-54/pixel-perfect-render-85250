import { describe, expect, it } from "vitest";
import {
  documentExpiryInputDenied,
  parseDocumentExpiryDate,
  presentDocumentExpiry,
} from "./document-expiry-rules";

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

  it("labels expired, expiring, valid, and missing dates honestly", () => {
    const now = Date.parse("2026-12-26T12:00:00.000Z");
    expect(presentDocumentExpiry(null, now).label).toBe("—");
    expect(presentDocumentExpiry("2026-12-15", now).label).toBe("Expired");
    expect(presentDocumentExpiry("2026-12-31", now).label).toBe("Expiring soon");
    expect(presentDocumentExpiry("2027-12-31", now).label).toBe("Valid");
  });
});
