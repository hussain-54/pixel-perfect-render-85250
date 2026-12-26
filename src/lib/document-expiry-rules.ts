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
