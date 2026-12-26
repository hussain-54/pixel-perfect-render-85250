import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Reveal, Stagger, StaggerItem } from "@/components/site/motion";
import { ScholarshipCard, CtaBand } from "@/components/site/blocks";
import { FilterSelect, EmptyState, LoadingRows, ErrorState } from "@/components/common";
import { portalErrorMessage } from "@/lib/portal-error-message";
import { Button } from "@/components/ui/button";
import type { ScholarshipListFilters } from "@/lib/scholarship-rules";
import { listPublishedScholarships } from "@/services";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/scholarships")({
  head: () =>
    pageHead({
      path: "/scholarships",
      title: "Scholarships — Global Roots Consultants",
      description:
        "Browse published scholarships by country, degree level, funding type and field.",
    }),
  component: Page,
});

function Page() {
  const [f, setF] = useState({ country: "", level: "", funding: "", field: "" });
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["scholarships", "published", f.country, f.level, f.funding],
    queryFn: () => {
      const filters: ScholarshipListFilters = { pageSize: 100 };
      if (f.country) filters.country = f.country;
      if (f.level) filters.level = f.level;
      if (f.funding) filters.funding = f.funding;
      return listPublishedScholarships(filters);
    },
    staleTime: 60_000,
  });

  const all = data?.rows ?? [];
  const filtered = all.filter((s) => !f.field || s.field === f.field);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const list = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const uniq = (xs: string[]) => [...new Set(xs.filter((x) => x && x !== "—"))].sort();
  const set = (k: keyof typeof f) => (v: string) => {
    setPage(1);
    setF({ ...f, [k]: v });
  };

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Scholarships"
        title="Scholarships and funding"
        body="Published awards and funding opportunities. Confirm eligibility and deadlines with a Global Roots consultant before applying."
      />
      <Reveal as="section" section className="container-page section-y">
        {data?.source === "unavailable" ? (
          <p
            role="note"
            className="mb-6 border border-border bg-surface px-4 py-3 text-sm leading-relaxed text-muted-foreground"
          >
            The live scholarship catalog is not available yet. Check back after listings are
            published, or contact a consultant for current opportunities.
          </p>
        ) : null}
        <div className="mb-8 flex flex-wrap gap-2.5 border-b border-border pb-5">
          <FilterSelect
            label="Country"
            value={f.country}
            onChange={set("country")}
            options={uniq(all.map((s) => s.country))}
          />
          <FilterSelect
            label="Degree"
            value={f.level}
            onChange={set("level")}
            options={uniq(all.map((s) => s.level))}
          />
          <FilterSelect
            label="Funding"
            value={f.funding}
            onChange={set("funding")}
            options={["Fully Funded", "Partial Funding", "Tuition Waiver"]}
          />
          <FilterSelect
            label="Field"
            value={f.field}
            onChange={set("field")}
            options={uniq(all.map((s) => s.field))}
          />
        </div>
        {isLoading ? (
          <LoadingRows rows={6} />
        ) : isError ? (
          <ErrorState body={portalErrorMessage(error)} onRetry={() => void refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            title="No published scholarships"
            body={
              f.country || f.level || f.funding || f.field
                ? "No published scholarships match these filters. Try clearing a filter."
                : "There are no published scholarships right now. Speak with a consultant about current funding options."
            }
          />
        ) : (
          <>
            <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => (
                <StaggerItem key={s.id}>
                  <ScholarshipCard s={s} />
                </StaggerItem>
              ))}
            </Stagger>
            {totalPages > 1 ? (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {safePage} of {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </>
        )}
      </Reveal>
      <CtaBand />
    </SiteLayout>
  );
}
