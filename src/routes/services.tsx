import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero, SectionHead } from "@/components/site/SiteLayout";
import { CtaBand } from "@/components/site/blocks";
import { Reveal, Stagger, StaggerItem } from "@/components/site/motion";
import { services, howItWorks } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { usePublishedCms } from "@/hooks/use-published-cms";
import { innerPageHeroCopy } from "@/lib/cms-inner-pages";
import {
  CmsContentSourceNote,
  PublishedInnerPageSeo,
} from "@/components/site/PublishedInnerPageSeo";

export const Route = createFileRoute("/services")({
  head: () =>
    pageHead({
      path: "/services",
      title: "Services — Global Roots Consultants",
      description:
        "Counseling, university selection, applications, scholarships, visa and pre-departure support.",
    }),
  component: Page,
});

function Page() {
  const cms = usePublishedCms();
  const hero = innerPageHeroCopy(cms.innerPages.services, {
    eyebrow: "Services",
    title: "Every step, handled by experts",
    body: "One team, one plan, one place to track it all.",
  });
  return (
    <SiteLayout>
      <PublishedInnerPageSeo
        page={cms.innerPages.services}
        fallbackTitle="Services — Global Roots Consultants"
        fallbackDescription="Counseling, university selection, applications, scholarships, visa and pre-departure support."
      />
      <CmsContentSourceNote published={Boolean(cms.innerPages.services)} />
      <PageHero eyebrow={hero.eyebrow} title={hero.title} body={hero.body} />
      <Reveal as="section" section className="container-page section-y">
        <Stagger className="divide-y border-y border-border" stagger={0.04}>
          {services.map((s, i) => (
            <StaggerItem
              key={s.title}
              className="grid gap-2 py-6 sm:gap-3 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.6fr)] md:items-start md:gap-6 md:py-7"
            >
              <span className="font-display text-xl font-semibold text-royal md:text-2xl">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className="font-sans text-base font-semibold text-navy md:text-[1.05rem]">
                {s.title}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground md:text-[0.95rem]">
                {s.body}
              </p>
            </StaggerItem>
          ))}
        </Stagger>
      </Reveal>
      <Reveal as="section" section className="section-y bg-surface">
        <div className="container-page">
          <SectionHead eyebrow="Process" title="How we work together" />
          <Stagger className="grid gap-8 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
            {howItWorks.map((h, i) => (
              <StaggerItem
                key={h.title}
                className="rounded-lg border border-border/80 bg-white p-4 shadow-soft md:border-0 md:bg-transparent md:p-0 md:shadow-none"
              >
                <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-royal">
                  Step {i + 1}
                </span>
                <h3 className="mt-2 font-sans text-[0.95rem] font-semibold text-navy">{h.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{h.body}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </Reveal>
      <CtaBand />
    </SiteLayout>
  );
}
