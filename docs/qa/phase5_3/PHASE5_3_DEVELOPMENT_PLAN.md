# Phase 5.3 Development Plan

**Date:** 2026-12-25  
**Baseline:** [PHASE5_3_BASELINE.md](PHASE5_3_BASELINE.md) and [Phase 5.2 report](../phase5_2/PHASE5_2_BUILD_AND_TEST_STABILIZATION_REPORT.md)

This is the approved execution plan. Staging and database verification remain **DEFERRED**. Production deploy is out of scope.

## Objective

Finish remaining local verification, fix demonstrated source defects, preserve existing workflows, and deliver reviewed GitHub work. Do not rewrite the application.

## Preserve

Keep Phase 5.2 abort/logout files and tests intact. Keep Phase 5.1 HR self-decision denial, university verify fail-closed mapping, and Front Desk university denies.

## Outstanding Phase 5.2 blockers

- Full counted Chromium suite: NOT COMPLETED
- Playwright runner death after Chrome starts
- Specialty authenticated E2E: BLOCKED without `.env.e2e`
- Password recovery inbox chain: BLOCKED
- Firefox/WebKit: NOT TESTED
- Live JWT/RLS/RPC: NOT TESTED
- Rolldown mismatch: leave unchanged unless a reproducible build failure appears

## Execution order

1. Investigate Playwright runner death and attempt a counted Chromium suite on Mode A.
2. If the runner remains blocked, document the reproduction and continue product work.
3. Fix demonstrated lifecycle, finance, portal, and public defects.
4. Run TypeScript, ESLint, Vitest, WMI production build, artifact assert, and honest Playwright status.
5. Review, stage only intended files, commit, and push.
6. Verify Vercel Preview if authorized access exists. Do not deploy Production.

## Product fixes

### Student lifecycle

- Apply `studentPortalAccessAllowed` to remaining student-role reads and document upload.
- Set pipeline `canCreate` from admissions Edit, not View.
- Align counsellor workspace `canCreateApplication` with server create rights.
- Add Vitest coverage. Do not duplicate records.

### Finance and HR

- Strip raw signup proof notes on Front Desk/intake returns.
- Fail closed when finance-desk draft/post audit inserts fail.
- Keep signup vs university fee separation and claimed/verified/rejected/waived rules.
- Do not add or apply migrations.

### Portal and public

- Staff-safe leads empty copy.
- Programs sample-notice noun.
- Honest blog fallback error.
- Stop admin live-name fallback to mock students.
- Public search must not use mock catalog hits or hardcoded program counts.
- Homepage stats from published CMS when present, with approved fallbacks.
- Apply published CMS SEO to public heads where safe.
- Align public stats to 2,000+ universities, 30+ countries, 500+ students guided.
- Keep existing success-story copy. Do not invent new claims.
- Relabel resources as consultation prompts rather than fake articles.

## Out of scope

Payroll, refunds, payment gateways, new departments, invented credentials, remote SQL, migration apply, Production deploy.

## Delivery rules

- Do not commit secrets, `.env*`, `.output`, stale Playwright reports, or `test-results`.
- Do not `git add .`.
- Do not force-push.
- A local build is not a Vercel Preview pass.
