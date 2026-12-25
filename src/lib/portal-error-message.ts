/** Parse `status:message` errors thrown by portal server functions. */
export function portalErrorMessage(error: unknown, fallback = "Something went wrong.") {
  if (!(error instanceof Error)) return fallback;
  const m = error.message.match(/^(\d{3}):([\s\S]+)$/);
  if (m?.[1] === "403") return m[2]?.trim() || "You do not have permission to view this data.";
  if (m?.[1] === "401") return m[2]?.trim() || "Please sign in to continue.";
  const raw = (m?.[2]?.trim() || error.message || fallback).trim();
  // Keep desk alerts readable — hide Seroval / serialization dumps from operators.
  if (/seroval caught an error|cannot be parsed\/serialized/i.test(raw)) {
    return "This module could not load data from the server. Try again shortly, or check the live data plane.";
  }
  if (raw.length > 240) return `${raw.slice(0, 240).trimEnd()}…`;
  return raw || fallback;
}
