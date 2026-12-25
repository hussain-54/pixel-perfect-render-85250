# GlobalRoots — Phase 3 QA Remediation Report

**Date:** 2026-12-21  
**Scope:** Close remaining QA gaps after Phase 2. No redesign, no schema/RLS change, no production mutation, no deploy, no commit/push.

**Runtime:** Chromium against `http://127.0.0.1:3000`. `.env.e2e` **absent**. Demo auth only.  
**Acceptance Chromium run:** Playwright `webServer` Mode B fallback (`npx vite --host 127.0.0.1 --port 3000`) because the earlier Mode A process was no longer listening. Health URL returned HTTP 200.

## Verdict

| Scope | Recommendation |
| --- | --- |
| Local public + demo student / counsellor / admin | **CONDITIONAL GO** |
| Front Desk, Accounts, specialty desks, lifecycle, password-email, unfinished production build, Vercel production sign-off | **NO-GO** |

Gates that ran: Chromium **144 passed / 0 failed / 12 skipped** (156 discovered, 25.1m); `tsc` pass; Vitest **121 files / 655 tests**; lint **0 errors, 0 warnings**. Production build **did not complete** in this verification: client bundle succeeded, SSR/Nitro server output did not. Firefox / WebKit **NOT TESTED**. Vercel deploy **NOT TESTED**.

---

## Issue register

Each item: ID, severity, root cause, files, reproduced?, fixed?, fix, regression, evidence, remaining prerequisites.

### P1 — Student notifications nested buttons

| Field | Value |
| --- | --- |
| Severity | High (invalid HTML + hydration) |
| Root cause | Notification card `<button>` wrapped **Mark read** |
| Files | `src/routes/student/notifications.tsx` |
| Reproduced in Phase 3? | No new failure. Sibling-button markup still present. |
| Fixed? | **FIXED** in Phase 2 and preserved |
| Fix | Open control and **Mark read** are siblings |
| Regression | `e2e/student/portal.spec.ts` nested-button assertion |
| Evidence | Student suite **9/9**; full Chromium **144/0/12** |
| Remaining | None for this markup defect |

### S2 — Live JWT masks later demo login

| Field | Value |
| --- | --- |
| Severity | Medium, DEV-only |
| Root cause | `getAuthSession()` prefers a live Supabase JWT; demo sign-in does not sign out Supabase |
| Files | `src/lib/auth.ts` |
| Reproduced in Phase 3? | **No** — not re-reproduced without a leftover live session |
| Fixed? | No product change. Production JWT-first behaviour left unchanged. |
| Fix | None in this pass |
| Regression | Not added; setup was not available |
| Evidence | Isolated Playwright demo logins passed |
| Remaining | Shared-browser manual QA should sign out first. Status: observed / **NOT TESTED** as a full E2E |

### L1 — ESLint Fast Refresh warnings

| Field | Value |
| --- | --- |
| Severity | Low (not a product defect) |
| Root cause | Non-component exports from component files |
| Files | `StatusBadge.tsx`, `common.tsx`, `ActionRequiredDocs.tsx`, shadcn `button`/`badge`/`toggle`/`form`/`navigation-menu`/`sidebar` and consumers |
| Reproduced? | Yes, Phase 2 lint (11 warnings) |
| Fixed? | **FIXED** by extraction. Rule not disabled. Helpers not re-exported from component files. |
| Fix | `src/lib/status-label.ts`, `portal-error-message.ts`, `fmt-date.ts`, `action-required-docs.ts`; `src/components/ui/{button,badge,toggle}-variants.ts`, `form-field.ts`, `navigation-menu-trigger-style.ts`, `sidebar-context.ts` |
| Regression | `npm run lint` and `eslint . --max-warnings=0` |
| Evidence | **0 errors, 0 warnings** |
| Remaining | None for the 11 Phase 2 warnings |

### A1 — Specialty desk Playwright coverage

| Field | Value |
| --- | --- |
| Severity | Medium (coverage gap) |
| Root cause | Specialty URLs had unit coverage and almost no Playwright route checks |
| Files | `e2e/staff/specialty-blocked.spec.ts`, `e2e/staff/counsellor.spec.ts`, `e2e/security/access.spec.ts`, `e2e/fixtures/routes.ts` |
| Reproduced? | Yes — Phase 2 suite lacked these checks |
| Fixed? | Runnable unauth + demo counsellor checks added. Authenticated specialty desks remain **BLOCKED**. |
| Fix | Unauth redirects; counsellor intake leave-FD-shell; specialty URLs never open `/admin` |
| Regression | Those specs in the Chromium suite |
| Evidence | Specialty unauth **5/5**; counsellor **18/18**; security specialty unauth loop passed |
| Remaining | Owner `E2E_AO_*` / `E2E_HR_*` / `E2E_MKT_*` / `E2E_OPS_*` / `E2E_MGR_*` |

### A2 — Counsellor default matrix

| Field | Value |
| --- | --- |
| Severity | Low (test honesty) |
| Root cause | Default counsellor matrix grants View on fees, HR, and reports |
| Files | `src/lib/business-permissions.ts`, `src/lib/phase3-security-regression.test.ts`, counsellor Playwright assertions |
| Reproduced? | Matrix confirmed in unit tests |
| Fixed? | Tests assert the existing matrix; denials were not invented |
| Fix | Unit + Playwright checks match `counsellor_consultant: [2, 3, 1, 2, 1, 0, 1, 0, 0, 1, 0, 0]` |
| Regression | Phase 3 security unit tests; counsellor specialty Playwright checks |
| Evidence | Unit **PASS**; Chromium counsellor specialty checks **PASS** |
| Remaining | Live Admin matrix can differ from the compile-time default |

### S1 — Live student-to-student IDOR / RLS

| Field | Value |
| --- | --- |
| Severity | High if present; **not executed** |
| Root cause | Needs two disposable staging student identities |
| Files | `src/lib/phase2-security-regression.test.ts`, `src/lib/phase3-security-regression.test.ts` |
| Reproduced? | Live path **BLOCKED** |
| Fixed? | No RLS change |
| Fix | Unit self-scope negatives only |
| Regression | Existing + Phase 3 unit tests |
| Evidence | Vitest **655/655** |
| Remaining | Disposable staging students |

### C1–C4 — Credentialed Front Desk, Accounts, lifecycle, password inbox

| Field | Value |
| --- | --- |
| Severity | High for production sign-off |
| Root cause | `.env.e2e` absent; no inbox / allow-list evidence |
| Files | `e2e/staff/front-desk.spec.ts`, `accounts.spec.ts`, `specialty-blocked.spec.ts`, password-recovery + security specs |
| Reproduced? | Skips observed on the final run |
| Fixed? | Env-gated structure expanded. Credentials were not invented. |
| Fix | Dry-run / read-only steps documented in specs; skips keep BLOCKED reasons |
| Regression | 12 skips on the final Chromium run |
| Evidence | Exact skip reasons listed in [QA_TEST_REPORT.md](./QA_TEST_REPORT.md) |
| Remaining | Owner credentials, disposable staging, inbox, `E2E_ALLOW_MUTATIONS=1` only on staging |

### R1 — Local traces never collected

| Field | Value |
| --- | --- |
| Severity | Low (harness) |
| Root cause | `retries: 0` + `trace: "on-first-retry"` |
| Files | `playwright.config.ts` |
| Reproduced? | Config inspection |
| Fixed? | **FIXED** — `trace: "retain-on-failure"` |
| Fix | Config change; screenshots/videos on failure kept |
| Regression | Final run had 0 failures |
| Evidence | Config file |
| Remaining | None for this harness setting |

### H6 — Playwright hung clearing output folders

| Field | Value |
| --- | --- |
| Severity | Medium (local harness) |
| Root cause | `test-results` / `playwright-report` removal stalled; Vite also watched those folders |
| Files | `vite.config.ts` (`server.watch.ignored`); leftover output folders |
| Reproduced? | Yes — test runs produced no reporter output and never reached global setup |
| Fixed? | **FIXED** for this environment after folders were cleared. Watch ignore added. Nitro/Vite plugins unchanged. |
| Fix | Clear stuck folders; ignore Playwright output dirs in Vite watch |
| Regression | Minimal Chromium test passed after the unblock; full suite completed |
| Evidence | Final Chromium **144/0/12** |
| Remaining | If a future run hangs before the first test, check for locked `test-results` / `playwright-report` |

### X1 — Firefox / WebKit

| Field | Value |
| --- | --- |
| Severity | Medium (coverage gap) |
| Root cause | Browsers not installed |
| Files | `playwright.config.ts`, `package.json` scripts |
| Reproduced? | `%LOCALAPPDATA%\ms-playwright` contains Chromium / headless shell only |
| Fixed? | Projects added. Execution **NOT TESTED**. Browsers were not installed. |
| Fix | `firefox` and `webkit` projects; Chromium kept |
| Regression | None executed |
| Evidence | Browser cache listing |
| Remaining | Install Firefox/WebKit Playwright browsers, then run the bounded smoke |

### V1 — Vercel readiness

| Field | Value |
| --- | --- |
| Severity | High for production sign-off |
| Root cause | No Vercel account access in this pass |
| Files | `vite.config.ts`, `src/server.ts`, `vercel.json`, `.env.example` |
| Reproduced? | Client production bundle completed. Full `vite build` did **not** finish: SSR transformed 476 modules, then stopped before server files were written. Hosted deploy **NOT TESTED**. |
| Fixed? | No code change. Incomplete local output is recorded; no proven Vercel config incompatibility was patched. |
| Fix | Documented in [VERCEL_READINESS_REPORT.md](./VERCEL_READINESS_REPORT.md) |
| Regression | Re-run `npm run build` and confirm Nitro server files under `.output/server` |
| Evidence | Fresh `.output/public` after client build. `.output/server` present but empty in this verification. |
| Remaining | Complete local production build evidence, owner env vars, Auth redirect allow-list, real deploy smoke |

## A. Verified application bugs

No new `src/` product defect was reproduced in Phase 3. P1 remains fixed.

## B. Bugs fixed and regression-tested

| ID | Change | Regression |
| --- | --- | --- |
| P1 | Preserved sibling-button notifications markup | Student **9/9**; full Chromium **144/0/12** |
| L1 | Extracted Fast Refresh helper exports | Lint **0/0** |
| R1 | `trace: "retain-on-failure"` | Config in place |
| H6 | Unblocked Playwright output-dir cleanup; Vite watch ignore | Full Chromium suite completed |

## C. Tests passed

| Gate | Count / result |
| --- | --- |
| Chromium full suite | **144 passed** |
| Vitest | **655 passed** (121 files) |
| `tsc --noEmit` | pass |
| `npm run build` | **incomplete** — client bundle yes; SSR/Nitro server output no |
| `npm run lint` | **0 errors, 0 warnings** |

Runnable specialty **substitutes that did pass:** unauth specialty redirects, counsellor intake/FD deny, counsellor specialty stay-on-staff / never-admin, student fake-id deny, expanded HTML leak checks.

## D. Tests failed

**0** on the final Chromium run.

Earlier Phase 3 attempts that exited quickly with empty reporter output were **not** acceptance evidence. One later attempt was interrupted after 109 successful checks and was discarded. The completed **144 / 0 / 12** run is the acceptance evidence.

## E. Tests blocked by missing configuration

`.env.e2e` was not present. **12 skipped.** Setup: [STAGING_TEST_SETUP.md](./STAGING_TEST_SETUP.md).

## F. Tests not executed

- Firefox / WebKit
- Authenticated Front Desk / Accounts / Admission / HR / Digital / Ops / Manager desks
- Full student lifecycle
- Recovery email send → link → new password → login
- Live RLS IDOR using two real student JWTs
- Vercel Preview / Production
- Auth spec × 3 (product login code unchanged)

## G. Remaining production risks

1. Specialty desks and the fee lifecycle have **no** authenticated E2E evidence in this environment.
2. Password recovery is proven only up to UI validation and the no-token `/reset-password` state.
3. Demo auth is DEV-only; production uses Supabase sessions.
4. Firefox / WebKit were not executed.
5. Vercel hosted runtime was not observed. The local production build also did not finish SSR/Nitro output in this verification.
6. Mode B Playwright `webServer` remains the fallback and can be fragile with Nitro. Prefer Mode A.
7. S2 remains a shared-browser DEV caution; it was not re-reproduced here.

## Related reports

- [QA_TEST_REPORT.md](./QA_TEST_REPORT.md)
- [BUG_REPORT.md](./BUG_REPORT.md)
- [TEST_COVERAGE.md](./TEST_COVERAGE.md)
- [ROUTE_INVENTORY.md](./ROUTE_INVENTORY.md)
- [STAGING_TEST_SETUP.md](./STAGING_TEST_SETUP.md)
- [VERCEL_READINESS_REPORT.md](./VERCEL_READINESS_REPORT.md)
