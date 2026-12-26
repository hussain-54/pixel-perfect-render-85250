import { describe, expect, it } from "vitest";
import {
  appointmentRescheduleConflicts,
  buildStaffAppointmentReschedule,
} from "./appointment-reschedule-rules";

describe("staff appointment reschedule rules", () => {
  it("rejects a status-only reschedule without a new slot", () => {
    const built = buildStaffAppointmentReschedule({}, Date.parse("2026-01-01T00:00:00.000Z"));
    expect(built.ok).toBe(false);
    if (built.ok) return;
    expect(built.error).toMatch(/date and time/i);
  });

  it("persists a future UTC slot", () => {
    const built = buildStaffAppointmentReschedule(
      { date: "2026-12-31", time: "10:00" },
      Date.parse("2026-01-01T00:00:00.000Z"),
      30,
    );
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.slot.scheduled_at).toBe("2026-12-31T10:00:00.000Z");
    expect(built.slot.duration_minutes).toBe(30);
  });

  it("detects overlapping open appointments for the same student", () => {
    const slot = {
      scheduled_at: "2026-12-31T10:00:00.000Z",
      duration_minutes: 30,
    };
    expect(
      appointmentRescheduleConflicts("a1", slot, [
        {
          id: "a2",
          scheduled_at: "2026-12-31T10:15:00.000Z",
          duration_minutes: 30,
          status: "confirmed",
        },
      ]),
    ).toBe(true);
    expect(
      appointmentRescheduleConflicts("a1", slot, [
        {
          id: "a1",
          scheduled_at: "2026-12-31T10:00:00.000Z",
          duration_minutes: 30,
          status: "confirmed",
        },
      ]),
    ).toBe(false);
  });
});
