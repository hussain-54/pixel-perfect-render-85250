import { describe, expect, it } from "vitest";
import { formatStatusLabel } from "./status-label";

describe("status label formatting", () => {
  it("title-cases HR attendance, employment, and leave values", () => {
    expect(formatStatusLabel("present")).toBe("Present");
    expect(formatStatusLabel("on_leave")).toBe("On Leave");
    expect(formatStatusLabel("pending")).toBe("Pending");
    expect(formatStatusLabel("annual")).toBe("Annual");
  });

  it("keeps existing title-case document and appointment labels", () => {
    expect(formatStatusLabel("Needs Correction")).toBe("Needs Correction");
    expect(formatStatusLabel("Rescheduled")).toBe("Rescheduled");
    expect(formatStatusLabel("Expiring soon")).toBe("Expiring soon");
  });
});
