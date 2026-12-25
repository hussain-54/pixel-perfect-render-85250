# Phase 5.3 Changelog

**Date:** 2026-12-25  
**Baseline:** [PHASE5_3_BASELINE.md](PHASE5_3_BASELINE.md)

Staging and database work remain **DEFERRED**. No migrations were added or applied.

## Student lifecycle

- Live student reads of appointments, documents, and applications now require `portal_activated_at`.
- Student document upload and preview use the same activation gate.
- Student signup-fee status reads use the same activation gate. Counsellor/admin access is unchanged.
- Application pipeline `canCreate` now follows admissions Edit, not View.
- Counsellor workspace `canCreateApplication` now follows admissions Edit.

## Finance and HR

- Front Desk and intake signup-fee returns strip `[FEE_PROOF_META]` from notes.
- Finance-desk draft and post now fail closed when the audit insert fails, matching reverse.
- HR self-decision denial and university-fee fail-closed mapping were left intact.
- No payroll, refunds, or payment-gateway work was added.

## Portal and public site

- Staff leads empty copy no longer points staff at the admin leads view.
- Demo program catalog notice uses the programs noun.
- Public blog list surfaces an honest error when the backend returns `source: "fallback"`.
- Admin and staff CRM lists use server-enriched student names instead of mock `lookupStudent`.
- Mock appointment lists now attach consultant names after the mock lookup was removed. Missing consultant names are omitted so optional fields stay type-safe.
- Public search no longer imports mock universities or scholarships. Live catalog hits are used when the published source is live.
- Hardcoded program-category counts such as `1240` were removed.
- Homepage and footer stats use published CMS hero items when present, with approved fallbacks.
- Published homepage SEO is applied after CMS load. Other public routes keep their page titles.
- Approved public stats are now **2,000+ universities, 30+ countries, 500+ students guided**.
- Existing success-story copy was left unchanged.
- Resources are labelled as consultation prompts rather than published articles.

## Tests

- Added `src/lib/phase53-regression.test.ts`.
- Updated `src/data/site-marketing.test.ts` for the approved stats.
- Production artifact assert now accepts a generated Vercel server function when `VERCEL` is set, and still requires local `.output/server/index.mjs` otherwise.

## Verification notes

- Playwright `--list` still discovers 158 Chromium tests.
- Counted Chromium execution remains **NOT COMPLETED** because the runner still dies after launch with empty logs.
- After the first Preview build failed the local-only artifact assert, TypeScript, ESLint, and Vitest were re-run: tsc **PASS**, lint **PASS**, Vitest **128 files / 705 tests PASS**.
- Specialty E2E, password-recovery inbox, Firefox/WebKit, and live JWT/RLS remain blocked or untested as in Phase 5.2.
- GitHub delivery used branch `phase-5-3` because Vercel Production tracks `main`.
