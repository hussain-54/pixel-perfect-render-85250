/**
 * Published inner-page CMS overlay helpers.
 * Drafts never appear here — callers must pass the public published bundle only.
 */
import type { CmsPageContent } from "@/lib/cms-types";

export const CMS_INNER_PAGE_KEYS = [
  "page.about",
  "page.services",
  "page.contact",
  "page.destinations",
] as const;

export type CmsInnerPageKey = (typeof CMS_INNER_PAGE_KEYS)[number];

export function publishedInnerPage(
  documents: Record<string, unknown> | null | undefined,
  key: CmsInnerPageKey,
): CmsPageContent | null {
  const raw = documents?.[key];
  if (!raw || typeof raw !== "object") return null;
  const page = raw as CmsPageContent;
  if (!page.seo || !Array.isArray(page.sections)) return null;
  return page;
}

export function innerPageHeroCopy(
  page: CmsPageContent | null,
  fallback: { eyebrow: string; title: string; body: string },
): { eyebrow: string; title: string; body: string } {
  const intro = page?.sections.find(
    (section) =>
      section.visible !== false &&
      (section.id === "intro" || section.type === "hero" || section.type === "custom_content"),
  );
  return {
    eyebrow: intro?.eyebrow?.trim() || fallback.eyebrow,
    title: intro?.title?.trim() || fallback.title,
    body: intro?.body?.trim() || fallback.body,
  };
}

export function innerPageSeo(
  page: CmsPageContent | null,
  fallback: { title: string; description: string },
): { title: string; description: string } {
  return {
    title: page?.seo?.title?.trim() || fallback.title,
    description: page?.seo?.description?.trim() || fallback.description,
  };
}

/** Apply published CMS SEO in the browser. Static route head remains the fallback. */
export function applyPublishedInnerPageSeo(
  page: CmsPageContent | null,
  fallback: { title: string; description: string },
): void {
  if (typeof document === "undefined" || !page) return;
  const seo = innerPageSeo(page, fallback);
  document.title = seo.title;
  const setMeta = (selector: string, value: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute("content", value);
  };
  setMeta('meta[name="description"]', seo.description);
  setMeta('meta[property="og:title"]', seo.title);
  setMeta('meta[property="og:description"]', seo.description);
  setMeta('meta[name="twitter:title"]', seo.title);
  setMeta('meta[name="twitter:description"]', seo.description);
}
