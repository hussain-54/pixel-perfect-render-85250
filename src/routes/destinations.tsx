import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { CtaBand } from "@/components/site/blocks";
import { Stagger, StaggerItem } from "@/components/site/motion";
import { Button } from "@/components/ui/button";
import { destinations } from "@/data/site";
import { pageHead } from "@/lib/seo";
import { usePublishedCms } from "@/hooks/use-published-cms";
import { innerPageHeroCopy } from "@/lib/cms-inner-pages";
import {
  CmsContentSourceNote,
  PublishedInnerPageSeo,
} from "@/components/site/PublishedInnerPageSeo";

export const Route = createFileRoute("/destinations")({
  head: () =>
    pageHead({
      path: "/destinations",
      title: "Study Destinations — Global Roots Consultants",
      description:
        "Explore study destinations across Europe, North America, Asia and beyond with Global Roots Consultants.",
    }),
  component: Page,
});

function Page() {
  const cms = usePublishedCms();
  const hero = innerPageHeroCopy(cms.innerPages.destinations, {
    eyebrow: "Study destinations",
    title: "Study destinations worldwide.",
    body: "Compare work rights, intakes and opportunities across our partner countries, then let our specialists build your plan.",
  });
  return (
    <SiteLayout>
      <PublishedInnerPageSeo
        page={cms.innerPages.destinations}
        fallbackTitle="Study Destinations — Global Roots Consultants"
        fallbackDescription="Explore study destinations across Europe, North America, Asia and beyond with Global Roots Consultants."
      />
      <CmsContentSourceNote published={Boolean(cms.innerPages.destinations)} />
      <PageHero eyebrow={hero.eyebrow} title={hero.title} body={hero.body} />
      <Stagger
        className="container-page section-y space-y-10 md:space-y-12"
        as="section"
        stagger={0.08}
      >
        {destinations.map((d, i) => (
          <StaggerItem
            key={d.name}
            as="article"
            id={d.name.toLowerCase().replace(/\s/g, "-")}
            className="grid scroll-mt-28 gap-5 border-b border-border pb-10 last:border-0 sm:gap-6 md:grid-cols-2 md:gap-10 md:pb-12"
          >
            <img
              src={d.img}
              alt={`Study in ${d.name}`}
              loading="lazy"
              width={1024}
              height={768}
              className={`aspect-[16/10] w-full rounded-lg object-cover shadow-raised ${i % 2 ? "md:order-2" : ""}`}
            />
            <div className="flex flex-col justify-center">
              <p className="eyebrow">Study in</p>
              <h2 className="mt-2 font-display text-[1.65rem] font-semibold tracking-tight text-navy md:text-[1.85rem]">
                {d.name}
              </h2>
              <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-muted-foreground">
                {d.desc}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Post-study work
                  </dt>
                  <dd className="mt-1 font-semibold text-navy">{d.work}</dd>
                </div>
                <div>
                  <dt className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Intakes
                  </dt>
                  <dd className="mt-1 font-semibold text-navy">{d.intake}</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild>
                  <Link to="/contact">Explore {d.name}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/universities" search={{ country: d.name }}>
                    View universities
                  </Link>
                </Button>
              </div>
            </div>
          </StaggerItem>
        ))}
      </Stagger>
      <CtaBand />
    </SiteLayout>
  );
}
