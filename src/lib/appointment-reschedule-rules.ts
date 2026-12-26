/**
 * Staff appointment reschedule validation.
 * Reuses student booking date/time rules; never accepts a status-only reschedule.
 */
import {
  DEFAULT_DURATION_MINUTES,
  appointmentBookingConflicts,
  normalizeBookingTime,
  type ExistingAppointmentSnap,
} from "@/lib/appointment-booking-rules";

export type StaffRescheduleInput = {
  date?: string | null | undefined;
  time?: string | null | undefined;
  durationMinutes?: number | null | undefined;
};

export type StaffRescheduleSlot = {
  scheduled_at: string;
  duration_minutes: number;
};

function isValidDatePart(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const ms = Date.parse(`${date}T12:00:00.000Z`);
  if (Number.isNaN(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === date;
}

export function buildStaffAppointmentReschedule(
  input: StaffRescheduleInput,
  nowMs: number = Date.now(),
  existingDurationMinutes?: number | null,
): { ok: true; slot: StaffRescheduleSlot } | { ok: false; error: string } {
  const date = input.date?.trim() ?? "";
  const timeRaw = input.time?.trim() ?? "";
  if (!date || !timeRaw) {
    return { ok: false, error: "Rescheduling requires a new date and time." };
  }
  if (!isValidDatePart(date)) {
    return { ok: false, error: "Date must be YYYY-MM-DD." };
  }
  const time = normalizeBookingTime(timeRaw);
  if (!time) {
    return { ok: false, error: "Time must be HH:MM (UTC)." };
  }
  const scheduledAt = `${date}T${time}:00.000Z`;
  const scheduledMs = Date.parse(scheduledAt);
  if (Number.isNaN(scheduledMs)) {
    return { ok: false, error: "Invalid appointment date/time." };
  }
  if (scheduledMs <= nowMs) {
    return { ok: false, error: "Choose a future appointment time." };
  }
  const duration =
    input.durationMinutes && input.durationMinutes > 0
      ? input.durationMinutes
      : existingDurationMinutes && existingDurationMinutes > 0
        ? existingDurationMinutes
        : DEFAULT_DURATION_MINUTES;
  return {
    ok: true,
    slot: { scheduled_at: scheduledAt, duration_minutes: duration },
  };
}

export function appointmentRescheduleConflicts(
  appointmentId: string,
  slot: StaffRescheduleSlot,
  existing: readonly (ExistingAppointmentSnap & { id?: string })[],
): boolean {
  const others = existing.filter((row) => row.id !== appointmentId);
  return appointmentBookingConflicts(slot.scheduled_at, slot.duration_minutes, others);
}
