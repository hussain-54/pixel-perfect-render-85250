import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { studentPortalAccessAllowed } from "./signup-fee-gate";
import { canEditModule } from "./business-permissions";
import {
  evaluateProductionBuildArtifacts,
  evaluateVercelProductionBuildArtifacts,
} from "./assert-production-build";
import { publishedHomeStats } from "./cms-public-stats";
import { stats } from "@/data/site";
import { buildSearchIndex, filterSearch } from "@/data/navigation";
import { FEE_PROOF_NOTE_PREFIX, stripFeeProofMeta } from "./signup-fee-voucher-pdf";

function src(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("phase 5.3 student activation gates", () => {
  it("denies live students without portal activation and allows demo", () => {
    expect(studentPortalAccessAllowed({ source: "supabase", portalActivatedAt: null })).toBe(false);
    expect(
      studentPortalAccessAllowed({
        source: "supabase",
        portalActivatedAt: "2026-12-01T00:00:00Z",
      }),
    ).toBe(true);
    expect(studentPortalAccessAllowed({ source: "demo", portalActivatedAt: null })).toBe(true);
  });

  it("applies the activation gate on remaining student handlers", () => {
    const data = src("src/server/portal-data.ts");
    const docs = src("src/server/portal-documents.ts");
    const intake = src("src/server/portal-intake.ts");
    expect(data).toMatch(/assertStudentPortalActivated/);
    expect(docs).toMatch(/assertStudentPortalActivated/);
    expect(intake).toMatch(/assertStudentPortalActivated/);
    expect(src("src/server/student-portal-gate.ts")).toMatch(/studentPortalAccessAllowed/);
  });
});

describe("phase 5.3 application create flags", () => {
  it("sets pipeline canCreate from admissions Edit rather than View", () => {
    const pipeline = src("src/server/portal-applications.ts");
    expect(pipeline).toMatch(/sessionHasModulePermission\(session, "admissions", 2\)/);
    expect(pipeline).not.toMatch(/canCreate: true/);
    expect(canEditModule("counsellor_consultant", "admissions")).toBe(false);
    expect(canEditModule("admission_team", "admissions")).toBe(true);
  });

  it("aligns counsellor workspace create flags with admissions Edit", () => {
    expect(src("src/server/ao-data.ts")).toMatch(/canCreateApplication: canOperateAdmissions/);
    expect(src("src/server/portal-officer.ts")).toMatch(
      /canCreateApplication: canOperateAdmissions/,
    );
    expect(src("src/server/ao-data.ts")).not.toMatch(
      /canCreateApplication: canEdit \|\| canOperateAdmissions/,
    );
  });

  it("omits missing mock consultant names instead of writing undefined", () => {
    const data = src("src/server/portal-data.ts");
    expect(data).toMatch(/if \(!consultantName\) return row/);
    expect(data).not.toMatch(
      /consultantName: consultantNameById\.get\(row\.consultantId\) \?\? row\.consultantName/,
    );
  });
});

describe("phase 5.3 finance residuals", () => {
  it("strips proof metadata from Front Desk and intake fee notes", () => {
    expect(stripFeeProofMeta(`Paid at desk${FEE_PROOF_NOTE_PREFIX}{"path":"x"}`)).toBe(
      "Paid at desk",
    );
    expect(src("src/server/portal-intake.ts")).toMatch(/stripFeeProofMeta\(row\.notes\)/);
    expect(src("src/server/portal-front-desk.ts")).toMatch(/stripFeeProofMeta\(feeRow\.notes\)/);
  });

  it("fails closed when finance-desk draft or post audit inserts fail", () => {
    const desk = src("src/server/portal-finance-desk.ts");
    expect(desk).toMatch(/action: "entry.draft"/);
    expect(desk).toMatch(/action: "entry.post"/);
    expect(
      desk.match(/if \(auditErr\) throw new AuthError\(auditErr\.message, 500\)/g)?.length,
    ).toBe(3);
  });
});

describe("phase 5.3 public and portal copy", () => {
  it("uses approved public stats and published catalog search", () => {
    expect(stats.find((s) => s.label === "Countries")?.value).toBe("30+");
    expect(stats.find((s) => s.label === "Students Guided")?.value).toBe("500+");
    const hits = buildSearchIndex();
    expect(hits.some((h) => h.meta?.includes("1240"))).toBe(false);
    expect(src("src/data/navigation.ts")).not.toMatch(/@\/data\/mock/);
    expect(filterSearch("germany").some((h) => h.group === "Destinations")).toBe(true);
  });

  it("prefers published CMS hero stats when present", () => {
    expect(
      publishedHomeStats([{ value: "9+", label: "Campuses" }], stats).map((s) => s.label),
    ).toEqual(["Campuses"]);
    expect(publishedHomeStats([], stats)).toEqual(stats);
  });
});

describe("phase 5.3 Vercel production artifact assert", () => {
  it("keeps the local node-server assert fail-closed and accepts a generated Vercel server function", () => {
    expect(
      evaluateProductionBuildArtifacts({
        serverIndexExists: false,
        serverIndexBytes: 0,
        serverIndexText: "",
      }).ok,
    ).toBe(false);
    expect(
      evaluateVercelProductionBuildArtifacts({
        nitroJsonExists: false,
        serverIndexExists: true,
        serverIndexBytes: 48,
        serverIndexText: 'export default { fetch() { return new Response("ok"); } }',
      }).ok,
    ).toBe(false);
    expect(
      evaluateVercelProductionBuildArtifacts({
        nitroJsonExists: true,
        serverIndexExists: true,
        serverIndexBytes: 48,
        serverIndexText: 'export default { fetch() { return new Response("ok"); } }',
      }).ok,
    ).toBe(true);
    const script = src("scripts/assert-production-build.mjs");
    expect(script).toMatch(/Never writes \.output\/server\/index\.mjs/);
    expect(script).toMatch(/process\.env\.VERCEL/);
    expect(script).not.toMatch(/writeFileSync/);
  });
});
