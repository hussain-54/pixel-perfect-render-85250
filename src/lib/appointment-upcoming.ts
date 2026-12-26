/** Open appointment statuses that still belong on a student "next appointment" card. */
export const STUDENT_UPCOMING_APPOINTMENT_STATUSES = [
  "Requested",
  "Confirmed",
  "Rescheduled",
] as const;

export function isStudentUpcomingAppointmentStatus(status: string | null | undefined): boolean {
  return STUDENT_UPCOMING_APPOINTMENT_STATUSES.includes(
    status as (typeof STUDENT_UPCOMING_APPOINTMENT_STATUSES)[number],
  );
}

/** UTC calendar day matching live appointment mappers. */
export function utcTodayYmd(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Display appointment clock times with an explicit UTC suffix when missing. */
export function displayAppointmentTimeUtc(time: string | null | undefined): string {
  const value = time?.trim() ?? "";
  if (!value || value === "—") return "—";
  return /UTC/i.test(value) ? value : `${value} UTC`;
}
