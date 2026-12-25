/** Homepage stats: published CMS hero items win; approved site fallbacks otherwise. */

export type PublicStat = { value: string; label: string };

export function publishedHomeStats(
  items: Array<Record<string, string | number | boolean>> | undefined,
  fallback: PublicStat[],
): PublicStat[] {
  const mapped = (items ?? [])
    .map((item) => ({
      value: String(item["value"] ?? "").trim(),
      label: String(item["label"] ?? "").trim(),
    }))
    .filter((item) => item.value && item.label);
  return mapped.length > 0 ? mapped : fallback;
}
