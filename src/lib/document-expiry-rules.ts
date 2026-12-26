/** Staff-only document expiry date validation (YYYY-MM-DD). */

export function parseDocumentExpiryDate(raw: string | null | undefined): string | null {
  const value = raw?.trim() ?? "";
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const ms = Date.parse(`${value}T12:00:00.000Z`);
  if (Number.isNaN(ms)) return null;
  if (new Date(ms).toISOString().slice(0, 10) !== value) return null;
  return value;
}

export function documentExpiryInputDenied(raw: string | null | undefined): string | null {
  if (raw == null || !String(raw).trim()) return null;
  return parseDocumentExpiryDate(raw) ? null : "Expiry date must be YYYY-MM-DD.";
}

export type DocumentExpiryPresentation = {
  date: string | null;
  label: "—" | "Expired" | "Expiring soon" | "Valid";
  tone: "neutral" | "danger" | "warning" | "success";
};

/** Presentation only. Does not invent an expiry when none is recorded. */
export function presentDocumentExpiry(
  raw: string | null | undefined,
  nowMs: number = Date.now(),
  soonWithinDays = 90,
): DocumentExpiryPresentation {
  const date = parseDocumentExpiryDate(raw);
  if (!date) return { date: null, label: "—", tone: "neutral" };
  const expiryMs = Date.parse(`${date}T23:59:59.999Z`);
  const daysLeft = Math.ceil((expiryMs - nowMs) / 86_400_000);
  if (daysLeft < 0) return { date, label: "Expired", tone: "danger" };
  if (daysLeft <= soonWithinDays) return { date, label: "Expiring soon", tone: "warning" };
  return { date, label: "Valid", tone: "success" };
}
