import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function src(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("phase 5.5 honest unavailable KPIs", () => {
  it("does not present demo finance-desk zeros as a live ledger", () => {
    const desk = src("src/components/portal/FinanceDesk.tsx");
    expect(desk).toMatch(/const unavailable = !data\.schemaReady/);
    expect(desk).toMatch(/unavailable \? "—" : formatPkr\(value\)/);
    expect(desk).toMatch(/Tax payable on the books" value=\{money\(data\.taxPayable\)\}/);
    expect(desk).toMatch(/Pay orders not cleared" value=\{money\(data\.clearing\)\}/);
    expect(desk).toMatch(/Figures below are unavailable, not a zero-balance ledger/);
    expect(desk).toMatch(
      /Office ledger records are unavailable until the live data plane is connected/,
    );
  });

  it("does not present demo CMS zeros as published content counts", () => {
    const cms = src("src/routes/admin/website.tsx");
    expect(cms).toMatch(/unavailable \? "—" : String\(data\.documents\.length\)/);
    expect(src("src/server/portal-cms.ts")).toMatch(/Website CMS requires the live data plane/);
    expect(cms).toMatch(/\/live data plane\/i\.test\(overviewQ\.data\.note \|\| ""\)/);
  });

  it("fails closed when the university fee queue is requested without a live data plane", () => {
    const finance = src("src/server/portal-finance.ts");
    expect(finance).toMatch(/University fee queue requires the live data plane/);
    expect(finance).not.toMatch(/if \(!usesSupabaseDataPlane\(session\)\) return \[\];/);
    expect(src("src/routes/admin/finance.tsx")).toMatch(
      /canMutateUniversityFees && !feesQ\.isError/,
    );
  });

  it("does not export an empty signup-fee file when the live data plane is missing", () => {
    const finance = src("src/server/portal-finance.ts");
    expect(finance).toMatch(/Signup fee export requires the live data plane/);
    expect(finance).not.toMatch(/signupFeeExportRows\(\[\]\)/);
    expect(src("src/routes/admin/finance.tsx")).toMatch(/\{!signupQ\.isError \? \(/);
  });

  it("does not present demo blog zeros as published article counts", () => {
    const blog = src("src/routes/admin/blog.tsx");
    expect(blog).toMatch(/const unavailable = !data\.schemaReady/);
    expect(blog).toMatch(/unavailable \? "—" : String\(value\)/);
    expect(blog).toMatch(/Article list is unavailable until the live data plane is connected/);
    expect(src("src/server/portal-blog.ts")).toMatch(/Blog CMS requires the live data plane/);
    expect(blog).toMatch(/\/live data plane\/i\.test\(dashQ\.data\.note \|\| ""\)/);
  });
});
