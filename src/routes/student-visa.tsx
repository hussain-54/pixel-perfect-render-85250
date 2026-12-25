import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Reveal, Stagger, StaggerItem } from "@/components/site/motion";
import { CtaBand } from "@/components/site/blocks";
import { Button } from "@/components/ui/button";
import { visaSteps } from "@/data/site";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/student-visa")({
  head: () =>
    pageHead({
      path: "/student-visa",
      title: "Student Visa Support — Global Roots Consultants",
      description:
        "Document preparation, financial evidence, interview prep and full visa application support.",
    }),
  component: Page,
});

function Page() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Student visa"
        title="Your visa, prepared properly"
        body="Visa decisions hinge on detail. Our dedicated visa officers make sure nothing is left to chance."
      >
        <Button asChild variant="bright" size="lg">
          <Link to="/contact">Talk to a Visa Consultant</Link>
        </Button>
      </PageHero>
      <Reveal
        as="section"
        section
        className="container-page section-y grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14"
      >
        <Stagger as="ol" className="divide-y border-y border-border" stagger={0.04}>
          {visaSteps.map((v, i) => (
            <StaggerItem key={v.title} as="li" className="py-5 md:py-6">
              <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-royal">
                Step {i + 1}
              </span>
              <h2 className="mt-1.5 font-sans text-base font-semibold text-navy md:text-[1.05rem]">
                {v.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <aside className="h-fit bg-navy p-6 text-navy-foreground md:p-7">
          <h2 className="font-sans text-[1.05rem] font-semibold">What's included</h2>
          <ul className="mt-5 space-y-2.5 text-sm text-navy-foreground/85">
            {[
              "Country-specific checklist",
              "CAS / LOA / I-20 guidance",
              "Bank statement review",
              "Mock embassy interview",
              "Biometrics booking",
              "Post-decision support",
            ].map((x) => (
              <li key={x} className="flex gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-bright" aria-hidden />
                {x}
              </li>
            ))}
          </ul>
        </aside>
      </Reveal>
      <CtaBand />
    </SiteLayout>
  );
}
