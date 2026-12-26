import { describe, expect, it } from "vitest";
import {
  displayAppointmentTimeUtc,
  isStudentUpcomingAppointmentStatus,
  utcTodayYmd,
} from "./appointment-upcoming";

describe("student upcoming appointments", () => {
  it("keeps requested, confirmed, and rescheduled slots visible", () => {
    expect(isStudentUpcomingAppointmentStatus("Requested")).toBe(true);
    expect(isStudentUpcomingAppointmentStatus("Confirmed")).toBe(true);
    expect(isStudentUpcomingAppointmentStatus("Rescheduled")).toBe(true);
  });

  it("excludes closed appointment statuses", () => {
    expect(isStudentUpcomingAppointmentStatus("Completed")).toBe(false);
    expect(isStudentUpcomingAppointmentStatus("Cancelled")).toBe(false);
    expect(isStudentUpcomingAppointmentStatus("No Show")).toBe(false);
  });

  it("uses the UTC calendar day for live appointment dates", () => {
    expect(utcTodayYmd(new Date("2026-12-26T23:30:00.000Z"))).toBe("2026-12-26");
  });

  it("labels appointment times as UTC without duplicating the suffix", () => {
    expect(displayAppointmentTimeUtc("10:00")).toBe("10:00 UTC");
    expect(displayAppointmentTimeUtc("10:00 UTC")).toBe("10:00 UTC");
    expect(displayAppointmentTimeUtc("—")).toBe("—");
  });
});
