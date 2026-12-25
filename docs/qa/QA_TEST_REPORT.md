# GlobalRoots — QA Test Report (Playwright Full Audit + Phase 3)

**Date:** 2026-12-21  
**Prior phases:** 2026-12-07 audit; 2026-12-20 Phase 2  
**Repo:** local workspace (GlobalRoots Consultants)  
**App under test:** `http://127.0.0.1:3000`  
**Runner:** `@playwright/test` Chromium (`workers: 1`). Firefox / WebKit projects exist but browsers are not installed.  
**Auth mode:** DEV demo (student / counsellor / admin). Specialty env credentials **not** set. `.env.e2e` absent.

## Executive verdict

**CONDITIONAL GO** for local smoke of the public site + demo student / counsellor / admin portals.  
**NO-GO** for production specialty / lifecycle / password-email sign-off.  
The full local production build did **not** complete in this verification (client bundle yes, SSR/Nitro server output no).

Front Desk authenticated flows, Accounts authenticated flows, Admission / HR / Digital / Ops / Manager specialty desks, the FD → fee → student lifecycle, and the password-email inbox chain were **not** executed. They remain **BLOCKED** on missing owner credentials / staging inbox, not passed.

No unresolved high-severity reproduced product defect remains in the executed Chromium suite. The Phase 2 student notifications sibling-button fix is still in place.

## Totals (Chromium, Phase 3 final run)

| Metric | Count |
| --- | ---: |
| Tests discovered (suite) | 156 |
| Passed | 144 |
| Failed | 0 |
| Skipped / BLOCKED | 12 |
| Product bugs verified and fixed in Phase 3 | 0 |
| Duration | 25.1m |

Phase 2 baseline was 138 discovered / 131 passed / 0 failed / 7 skipped. The suite grew with unauth specialty URLs, counsellor intake + specialty shell checks, extra HTML leak checks, a student fake-id staff detail check, and env-gated Admission / HR / Digital / Ops / Manager placeholders.

The acceptance Chromium run started after the earlier Mode A Vite process was no longer listening. Playwright `webServer` started `npx vite --host 127.0.0.1 --port 3000` (Mode B fallback). `http://127.0.0.1:3000/sign-in` returned HTTP 200 during that run. Prefer Mode A (`npm run dev:e2e`, then tests) when a pre-started server is already healthy.

### Suite breakdown (final Chromium run)

| Suite | Result |
| --- | --- |
| `e2e/admin/portal.spec.ts` | 25 passed |
| `e2e/auth/password-recovery.spec.ts` | 3 passed, 1 skipped |
| `e2e/auth/sign-in.spec.ts` | 16 passed |
| `e2e/public/pages.spec.ts` | 20 passed |
| `e2e/responsive/viewports.spec.ts` | 31 passed |
| `e2e/security/access.spec.ts` | 10 passed, 1 skipped |
| `e2e/staff/accounts.spec.ts` | 3 passed, 1 skipped |
| `e2e/staff/counsellor.spec.ts` | 18 passed |
| `e2e/staff/front-desk.spec.ts` | 4 passed, 1 skipped |
| `e2e/staff/specialty-blocked.spec.ts` | 5 passed, 8 skipped |
| `e2e/student/portal.spec.ts` | 9 passed |

Skipped (exact reasons):

1. Password recovery inbox chain — `BLOCKED: needs dedicated test inbox + Supabase redirect allow-list for http://127.0.0.1:3000/reset-password`
2. Security password-reset email E2E — `BLOCKED: password email lifecycle needs Supabase redirect allow-list + inbox access`
3. Accounts env-gated authenticated smoke — `E2E_ACC_EMAIL` / `E2E_ACC_PASSWORD` unset
4. Front Desk env-gated dashboard + register dry-run — `E2E_FD_EMAIL` / `E2E_FD_PASSWORD` unset
5. Specialty Front Desk smoke — same FD env gap
6. Specialty Accounts smoke — same ACC env gap
7. Admission Team smoke — `E2E_AO_EMAIL` / `E2E_AO_PASSWORD` unset
8. HR desk smoke — `E2E_HR_EMAIL` / `E2E_HR_PASSWORD` unset
9. Digital Marketing desk smoke — `E2E_MKT_EMAIL` / `E2E_MKT_PASSWORD` unset
10. Office Ops desk smoke — `E2E_OPS_EMAIL` / `E2E_OPS_PASSWORD` unset
11. Manager desk smoke — `E2E_MGR_EMAIL` / `E2E_MGR_PASSWORD` unset
12. Student lifecycle FD→fee→student — needs disposable staging + FD + ACC + `E2E_ALLOW_MUTATIONS=1`

Auth spec × 3 was not re-run in Phase 3. Login/session product code was not changed. Phase 2 recorded **16/16 × 3**.

## Routes exercised (Chromium)

| | Count / status |
| --- | --- |
| Public URLs smoke-loaded | 14 static + blog listing — PASS |
| Auth URLs loaded | 5 — PASS |
| Student modules | 6 + nested-button check + staff detail deny — PASS |
| Staff counsellor CRM | 10 + FD/intake deny + specialty shell checks — PASS |
| Front Desk unauth | 3 URLs — PASS |
| Accounts unauth | 2 URLs — PASS |
| Specialty unauth (`/staff/intake`, `/staff/hr`, `/staff/marketing`, `/staff/operations`, `/staff/banking`) | PASS |
| Admin sidebar | 15 — PASS |
| Admin deep links | 9 + accounts redirect — PASS |

Counsellor specialty assertions follow the existing default matrix: fees/HR may stay in the staff shell; banking/marketing/operations must never open `/admin`. Live Admin matrix edits can differ from the compile-time default.

## Responsive

Five viewports × (home, contact, sign-in, student/staff/admin shells) + mobile nav open: **PASS** on Chromium.

## Security (safe)

Executed and passed:

- Unauthenticated portals → `/sign-in`
- Unauthenticated specialty/admin URLs (`/staff/front-desk`, `/staff/finance`, `/staff/intake`, `/staff/hr`, `/staff/marketing`, `/staff/operations`, `/staff/banking`, `/admin/users-roles`) → `/sign-in`
- Cross-role redirects (student ↛ admin/staff, consultant ↛ admin, admin ↛ student home)
- Student ↛ `/staff/students/s1`
- No `service_role` / `SUPABASE_SERVICE_ROLE` in homepage, `/sign-in`, `/about`, `/sign-up`, `/forgot-password`, or `/privacy` HTML

Not executed: live RLS IDOR against another real student, FD-vs-finance matrix with specialty accounts, session-expiry against production Auth.

Password email E2E: **BLOCKED**

S2 (`getAuthSession()` prefers a live Supabase JWT over a later demo session) was **not re-reproduced** in this pass. Production JWT-first behaviour was left unchanged.

## Cross-browser

| Project | Status |
| --- | --- |
| Chromium | **PASS** — 144 / 0 / 12 |
| Firefox | **NOT TESTED** — browser binary not installed under `%LOCALAPPDATA%\ms-playwright` |
| WebKit | **NOT TESTED** — browser binary not installed |

## Gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (exit 0), reconfirmed after the Vite watch-ignore change |
| `npm test` (Vitest) | **PASS** — 121 files / **655** tests |
| `npm run lint` | **PASS** — exit 0, **0 errors, 0 warnings** (`eslint . --max-warnings=0`) |
| `npm run build` | **FAIL / incomplete in this verification** — client bundle completed (`vite` client `✓ built`, `.output/public` refreshed). SSR started and transformed 476 modules, then the process stopped before Nitro wrote server files. `.output/server` exists but is empty; no `index.mjs`. Directory presence alone is not a pass. Re-run `npm run build` locally and confirm `.output/server` contains the Nitro server entry before treating the production build as green. |
| `npx playwright test --project=chromium` | **144 passed, 12 skipped, 0 failed** (25.1m) |
| Firefox / WebKit | **NOT TESTED** |

## Artifacts

- HTML report: `playwright-report/` (gitignored). Open with `npm run test:e2e:report`
- Failure screenshots/videos/traces: `test-results/` (gitignored). Config uses `trace: "retain-on-failure"`
- Inventory / coverage: [ROUTE_INVENTORY.md](./ROUTE_INVENTORY.md), [TEST_COVERAGE.md](./TEST_COVERAGE.md)
- Bugs: [BUG_REPORT.md](./BUG_REPORT.md)
- Phase 3 buckets: [QA_REMEDIATION_REPORT.md](./QA_REMEDIATION_REPORT.md)
- Staging prerequisites: [STAGING_TEST_SETUP.md](./STAGING_TEST_SETUP.md)
- Vercel: [VERCEL_READINESS_REPORT.md](./VERCEL_READINESS_REPORT.md)

## How to re-run

Mode A (preferred):

```powershell
cd "C:\Users\Black Scorpion\Downloads\pixel-perfect-render-85250-main"
npm run dev:e2e
# other terminal:
$env:PLAYWRIGHT_BROWSERS_PATH = "$env:LOCALAPPDATA\ms-playwright"
npm run test:e2e:chromium
```

Health check: `http://127.0.0.1:3000/sign-in` should return HTTP 200.

Optional specialty: copy `.env.e2e.example` → `.env.e2e` and set the matching `E2E_*` names. Do not commit `.env.e2e`.

Firefox / WebKit: install those Playwright browsers first, then `npm run test:e2e:firefox` / `npm run test:e2e:webkit`. Do not claim coverage until those commands actually run.

## Final recommendation

| Scope | Recommendation |
| --- | --- |
| Public + demo auth portals (local) | **CONDITIONAL GO** for continued local QA / regression |
| Staging specialty desks + fee lifecycle + password-email + Vercel production sign-off | **NO-GO** until a finished local production build, provisioned disposable accounts, inbox, staging matrix rows, and a real Vercel deploy are unblocked |
