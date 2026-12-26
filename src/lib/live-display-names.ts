/**
 * Live-plane display names must come from server-enriched fields.
 * Mock lookups are reserved for demo ids that exist in the fixture store.
 */

export function isLiveRecordId(id: string | null | undefined): boolean {
  return Boolean(
    id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id),
  );
}

export function resolveConsultantDisplayName(input: {
  consultantId?: string | null | undefined;
  consultantName?: string | null | undefined;
  demoLookupName?: string | null | undefined;
  livePlane: boolean;
}): string | null {
  const enriched = input.consultantName?.trim();
  if (enriched) return enriched;
  if (input.livePlane) return null;
  const demo = input.demoLookupName?.trim();
  return demo || null;
}

export function resolveStudentDisplayName(input: {
  studentId?: string | null | undefined;
  studentName?: string | null | undefined;
  demoLookupName?: string | null | undefined;
  livePlane: boolean;
}): string | null {
  const enriched = input.studentName?.trim();
  if (enriched) return enriched;
  if (input.livePlane) return null;
  const demo = input.demoLookupName?.trim();
  return demo || null;
}
