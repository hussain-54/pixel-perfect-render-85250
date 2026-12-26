import { describe, expect, it } from "vitest";
import { stripClientDocumentStorage } from "./document-client-safety";

describe("document client safety", () => {
  it("removes private storage metadata from browser payloads", () => {
    const safe = stripClientDocumentStorage({
      id: "d1",
      name: "Passport",
      storagePath: "students/s1/passport.pdf",
      storageBucket: "student-documents",
    });
    expect(safe).toEqual({ id: "d1", name: "Passport" });
    expect("storagePath" in safe).toBe(false);
    expect("storageBucket" in safe).toBe(false);
  });
});
