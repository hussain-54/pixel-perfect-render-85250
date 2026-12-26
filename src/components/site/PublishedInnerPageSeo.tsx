import { useEffect } from "react";
import type { CmsPageContent } from "@/lib/cms-types";
import { applyPublishedInnerPageSeo } from "@/lib/cms-inner-pages";

/** Overlay published CMS SEO after hydration. Drafts never reach this component. */
export function PublishedInnerPageSeo({
  page,
  fallbackTitle,
  fallbackDescription,
}: {
  page: CmsPageContent | null;
  fallbackTitle: string;
  fallbackDescription: string;
}) {
  useEffect(() => {
    applyPublishedInnerPageSeo(page, {
      title: fallbackTitle,
      description: fallbackDescription,
    });
  }, [page, fallbackTitle, fallbackDescription]);
  return null;
}

export function CmsContentSourceNote({ published }: { published: boolean }) {
  return (
    <p role="note" className="container-page pt-4 text-xs text-muted-foreground">
      {published
        ? "Hero copy on this page is published CMS content."
        : "This page is showing static fallback copy until CMS content is published."}
    </p>
  );
}
