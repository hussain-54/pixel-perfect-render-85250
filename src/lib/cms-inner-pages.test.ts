import { describe, expect, it } from "vitest";
import {
  applyPublishedInnerPageSeo,
  innerPageHeroCopy,
  innerPageSeo,
  publishedInnerPage,
} from "./cms-inner-pages";
import { DEFAULT_CMS_ABOUT } from "./cms-defaults";

describe("CMS inner pages", () => {
  it("ignores missing published payloads so drafts stay hidden", () => {
    expect(publishedInnerPage({}, "page.about")).toBeNull();
    expect(publishedInnerPage({ "page.about": { seo: {} } }, "page.about")).toBeNull();
  });

  it("uses published hero copy and SEO when present", () => {
    const page = publishedInnerPage({ "page.about": DEFAULT_CMS_ABOUT }, "page.about");
    expect(page).not.toBeNull();
    expect(
      innerPageHeroCopy(page, { eyebrow: "About us", title: "Fallback", body: "Static" }).title,
    ).toBe("Rooted in trust. Global in reach.");
    expect(innerPageSeo(page, { title: "Fallback", description: "Static" }).title).toMatch(/About/);
  });

  it("falls back to static marketing copy when nothing is published", () => {
    expect(
      innerPageHeroCopy(null, { eyebrow: "About us", title: "Fallback", body: "Static" }),
    ).toEqual({ eyebrow: "About us", title: "Fallback", body: "Static" });
  });

  it("does not apply SEO when no published page is present", () => {
    expect(() =>
      applyPublishedInnerPageSeo(null, { title: "Fallback", description: "Static" }),
    ).not.toThrow();
  });
});
