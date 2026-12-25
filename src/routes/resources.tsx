import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Reveal, Stagger, StaggerItem } from "@/components/site/motion";
import { CtaBand } from "@/components/site/blocks";
import { resources } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/resources")({
  head: () =>
    pageHead({
      path: "/resources",
      title: "Resources & Guides — Global Roots Consultants",
      description:
        "Ask a Global Roots consultant about visas, scholarships, applications and English tests.",
    }),
  component: Page,
});

function Page() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Resources"
        title="Consultation topics"
        body="These topics are prompts for a free consultation. Full articles are published on the blog when available."
      />
      <Reveal as="section" section className="container-page section-y">
        <Stagger as="ul" className="divide-y border-y border-border" stagger={0.04}>
          {resources.map((r) => (
            <StaggerItem key={r.title} as="li">
              <Link
                to="/contact"
                className="group flex flex-col gap-2 py-5 transition-colors hover:bg-accent/40 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              >
                <div className="min-w-0">
                  <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-royal">
                    {r.tag}
                  </span>
                  <h2 className="mt-1 font-sans text-[1.05rem] font-semibold text-navy group-hover:text-royal">
                    {r.title}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ask a consultant about this topic
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-royal" />
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Reveal>
      <CtaBand />
    </SiteLayout>
  );
}
