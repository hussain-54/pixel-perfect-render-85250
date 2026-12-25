import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { usePublishedCms } from "@/hooks/use-published-cms";

function setMeta(selector: string, attr: string, value: string) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

/** Apply published homepage SEO and safe global defaults after CMS load. */
export function PublishedCmsSeo() {
  const cms = usePublishedCms();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const homeTitle = cms.home.seo.title?.trim();
    const homeDescription = cms.home.seo.description?.trim();
    const globalTitle = cms.seo.title?.trim();
    const globalDescription = cms.seo.description?.trim();
    const ogImage = cms.home.seo.ogImagePath?.trim() || cms.seo.ogImagePath?.trim();

    if (pathname === "/") {
      const title = homeTitle || globalTitle;
      const description = homeDescription || globalDescription;
      if (title) {
        document.title = title;
        setMeta('meta[property="og:title"]', "content", title);
        setMeta('meta[name="twitter:title"]', "content", title);
      }
      if (description) {
        setMeta('meta[name="description"]', "content", description);
        setMeta('meta[property="og:description"]', "content", description);
        setMeta('meta[name="twitter:description"]', "content", description);
      }
    }

    if (ogImage) {
      const absolute = ogImage.startsWith("http")
        ? ogImage
        : `${window.location.origin}${ogImage.startsWith("/") ? ogImage : `/${ogImage}`}`;
      setMeta('meta[property="og:image"]', "content", absolute);
      setMeta('meta[name="twitter:image"]', "content", absolute);
    }
  }, [cms.home.seo, cms.seo, pathname]);

  return null;
}
