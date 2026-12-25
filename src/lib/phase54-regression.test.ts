import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { localPrivateDiskAllowed } from "@/server/document-blob-store";
import { canEditModule } from "./business-permissions";
import { FEE_PROOF_NOTE_PREFIX, stripFeeProofMeta } from "./signup-fee-voucher-pdf";

function src(rel: string) {
  return readFileSync(join(process.cwd(), rel), "utf8");
}

describe("phase 5.4 Vercel runtime", () => {
  it("keeps disk blobs off Vercel and skips the in-process scheduler there", () => {
    expect(localPrivateDiskAllowed({})).toBe(true);
    expect(localPrivateDiskAllowed({ VERCEL: "1" })).toBe(false);
    expect(src("src/server/task-automation-scheduler.ts")).toMatch(
      /if \(process\.env\["VERCEL"\]\) return/,
    );
    expect(src("src/server.ts")).toMatch(/status: 499/);
    expect(src("src/start.ts")).toMatch(/createCsrfMiddleware/);
  });

  it("fails closed on live Storage and does not depend on process-memory preview grants", () => {
    const intake = src("src/server/portal-intake.ts");
    const docs = src("src/server/portal-documents.ts");
    expect(intake).not.toMatch(/writePrivateDocumentBlob/);
    expect(intake).not.toMatch(/readPrivateDocumentBlob/);
    expect(docs).toMatch(/Live preview uses a signed storage URL/);
    expect(docs).toMatch(/if \(session\.source !== "supabase"\)/);
    expect(src("package.json")).toMatch(/"node": ">=22.12.0"/);
    expect(src("scripts/assert-production-build.mjs")).toMatch(/process\.env\.VERCEL/);
    expect(src("scripts/assert-production-build.mjs")).not.toMatch(/writeFileSync/);
  });
});

describe("phase 5.4 HR completion", () => {
  it("validates attendance status and loads employee-scoped history", () => {
    expect(src("src/server/portal-hr.ts")).toMatch(/validateAttendanceStatus\(data\.status\)/);
    expect(src("src/routes/admin/hr.tsx")).toMatch(/listHrAttendance\(\{ employeeId:/);
    expect(src("src/routes/admin/hr.tsx")).toMatch(/listHrLeave\(\{ employeeId:/);
    expect(src("src/routes/admin/hr.tsx")).toMatch(/Today attendance/);
    expect(src("src/lib/hr-rules.ts")).toMatch(/jobTitle/);
  });
});

describe("phase 5.4 finance completion", () => {
  it("strips proof metadata on intake register and requires claimed verify", () => {
    expect(stripFeeProofMeta(`Desk note${FEE_PROOF_NOTE_PREFIX}{"path":"x"}`)).toBe("Desk note");
    expect(src("src/server/portal-intake.ts")).toMatch(
      /notes: stripFeeProofMeta\(data\.signupFee\.notes\)/,
    );
    expect(src("src/server/portal-intake.ts")).toMatch(/signupFeeVerifyRequiresClaimed/);
  });

  it("fails closed when signup claim, fee-request, or reconcile audits fail", () => {
    const intake = src("src/server/portal-intake.ts");
    const desk = src("src/server/portal-front-desk.ts");
    expect(intake).toMatch(/signup_fee\.proof_submitted/);
    expect(intake).not.toMatch(/signup_fee\.proof_submitted[\s\S]{0,400}best-effort/);
    expect(intake).not.toMatch(/student\.fee_verification_requested[\s\S]{0,250}audit best-effort/);
    expect(desk).not.toMatch(/student\.fee_verification_reconciled[\s\S]{0,250}best-effort/);
  });

  it("hides university mutate controls from view-only counsellors", () => {
    expect(canEditModule("counsellor_consultant", "fees_payments")).toBe(false);
    expect(canEditModule("admission_team", "fees_payments")).toBe(true);
    expect(src("src/routes/admin/finance.tsx")).toMatch(
      /canEditModule\(sessionQ\.data\?\.businessRole \?\? null, "fees_payments"\)/,
    );
    expect(src("src/routes/admin/finance.tsx")).toMatch(/outstandingByCurrency/);
    expect(src("src/server/portal-finance.ts")).toMatch(/portalListFeeDecisionHistory/);
  });
});
