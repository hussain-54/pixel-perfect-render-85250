# GlobalRoots — Bug Report (Playwright QA Audit + Phase 3)

**Date:** 2026-12-21  
**Prior reports:** 2026-12-07 audit; 2026-12-20 Phase 2  
**Target:** Local Vite (`http://127.0.0.1:3000`)  
**Browser:** Chromium (Playwright). Firefox / WebKit **NOT TESTED**.

## Product bugs verified this run

No new application defect was reproduced that required a `src/` product change.

| ID | Severity | Status | Notes |
| --- | --- | --- | --- |
| P1 | High (hydration / invalid HTML) | **FIXED** (Phase 2, preserved) | `/student/notifications` open-card and **Mark read** remain sibling buttons in `src/routes/student/notifications.tsx`. Regression `notifications list has no nested buttons` passed in the Phase 3 Chromium suite (student **9/9**). |
| S2 | Medium (DEV session masking) | Observed in Phase 2 shared-browser QA; **not re-reproduced** in Phase 3 | `getAuthSession()` still prefers a live Supabase JWT over a demo session. Production JWT-first behaviour was not changed. Isolated Playwright contexts did not show masking. |

## Lint / harness issues fixed (not product bugs)

| ID | Severity | Symptom | Root cause | Fix | Regression / evidence |
| --- | --- | --- | --- | --- | --- |
| L1 | Low | `npm run lint` reported 11 `react-refresh/only-export-components` warnings | Non-component helpers were exported from component files | Helpers moved to `src/lib/*` and sibling `src/components/ui/*` modules. The rule was **not** disabled. | Phase 3 lint: **0 errors, 0 warnings** |
| R1 | Low | Local Playwright failures did not keep traces (`retries: 0` + `trace: "on-first-retry"`) | Trace mode never collected on first local failure | `playwright.config.ts` → `trace: "retain-on-failure"` | Config in place. Final Chromium run had 0 failures, so no failure traces were retained. |
| H6 | Medium (local harness) | Playwright test runs hung before the first test and were killed with no reporter output | Clearing `test-results` / `playwright-report` stalled; Vite was also watching those folders (`page reload playwright-report/index.html`) | Renamed/removed the stuck output folders. `vite.config.ts` now ignores `test-results`, `playwright-report`, and `blob-report` in `server.watch`. Nitro/Vite plugins were not rewritten. | After the folders were cleared, a minimal Chromium test passed. Final suite **144 passed / 0 failed / 12 skipped**. |
| H1 retry | Low (harness flake) | Demo login sometimes stayed on `/sign-in` with `Unable to sign in right now` after a Vite `ECONNRESET` | Transient DEV sign-in failure was treated as a hard alert | `e2e/fixtures/auth.ts` retries once when that alert is shown | Final Chromium suite login paths passed. Auth × 3 was not re-run because product login code did not change. |

## Known gaps / non-bugs (BLOCKED or NOT TESTED, not failures)

| ID | Area | Reason |
| --- | --- | --- |
| B1 / C1 | Front Desk authenticated E2E | No `E2E_FD_EMAIL` / `E2E_FD_PASSWORD` — skipped. Unauth + counsellor deny **did** run. |
| B2 / C2 | Accounts / finance authenticated E2E | No `E2E_ACC_*` — skipped. Unauth + counsellor guard **did** run. |
| B3 / C3 | FD → fee → student lifecycle | Requires isolated staging data + fee RPC — skipped by design |
| B4 / C4 | Password reset email E2E | Requires Supabase allow-list + dedicated inbox — skipped. Forgot/reset UI without inbox **did** run. |
| A1 | Authenticated Admission / HR / Digital / Ops / Manager desks | Matching `E2E_AO_*` / `E2E_HR_*` / `E2E_MKT_*` / `E2E_OPS_*` / `E2E_MGR_*` unset. Demo counsellor is **not** used as those desks. |
| S1 | Live student-to-student IDOR / RLS | Needs disposable staging identities. Unit self-scope coverage exists. |
| X1 | Firefox / WebKit | Projects added; binaries not installed — **NOT TESTED** |
| V1 | Vercel Preview / Production | No account access — **NOT TESTED**. See [VERCEL_READINESS_REPORT.md](./VERCEL_READINESS_REPORT.md). |
| V2 | Local production build | Client bundle completed. SSR/Nitro server output did not finish in this verification — **FAIL / incomplete**. Empty `.output/server` is not a pass. |
| B5 | Playwright auto-start of Vite via `webServer` | Still the Mode B fallback. Phase 3 acceptance run used Mode B because Mode A was no longer listening. Prefer Mode A when a healthy DEV server is already up. |

## Remaining issues

- Specialty desk and full lifecycle coverage remain **owner-blocked** until disposable staging credentials exist. See [STAGING_TEST_SETUP.md](./STAGING_TEST_SETUP.md).
- Cross-student IDOR against live records, FD finance denial with a real Front Desk account, and Auth session expiry were not executed.
- Shared-browser manual QA should sign out of any leftover live Supabase session before a later demo login (S2).
