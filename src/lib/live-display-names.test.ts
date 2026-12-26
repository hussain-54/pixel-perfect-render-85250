import { describe, expect, it } from "vitest";
import {
  isLiveRecordId,
  resolveConsultantDisplayName,
  resolveStudentDisplayName,
} from "./live-display-names";

describe("live display names", () => {
  it("detects UUID live records", () => {
    expect(isLiveRecordId("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(isLiveRecordId("c1")).toBe(false);
  });

  it("does not use mock consultant names on the live plane", () => {
    expect(
      resolveConsultantDisplayName({
        consultantId: "11111111-1111-4111-8111-111111111111",
        consultantName: null,
        demoLookupName: "Mock Name",
        livePlane: true,
      }),
    ).toBeNull();
    expect(
      resolveConsultantDisplayName({
        consultantId: "c1",
        demoLookupName: "Mock Name",
        livePlane: false,
      }),
    ).toBe("Mock Name");
  });

  it("prefers server-enriched student names", () => {
    expect(
      resolveStudentDisplayName({
        studentId: "11111111-1111-4111-8111-111111111111",
        studentName: "Ayesha Khan",
        demoLookupName: "Mock Student",
        livePlane: true,
      }),
    ).toBe("Ayesha Khan");
  });
});
