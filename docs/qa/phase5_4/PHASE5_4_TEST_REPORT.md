# Phase 5.4 Test Report

**Date:** 2026-12-25  
**Local verification is not live Preview verification.**

Statuses: PASS / FAIL / BLOCKED / NOT TESTED / NOT COMPLETED / DEFERRED

---

## Quality gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** |
| `npm run lint` | **PASS** after Prettier fixes in `portal-hr.ts` and `phase54-regression.test.ts` |
| `npm test` | **PASS** — 129 files, 715 tests |
| Targeted HR / finance / Phase 5.4 Vitest | **PASS** |
| Local `vite build` via WMI | **PASS** |
| `node scripts/assert-production-build.mjs` | **PASS** — `.output/server/index.mjs` 71734 bytes |
| `.output/nitro.json` | Present |
| Playwright `--list` Chromium | **PASS** — 158 tests in 11 files |
| Counted Chromium one-test / full suite | **NOT COMPLETED** — runner died after launch with empty stdout/stderr and no exit code |
| Specialty authenticated E2E | **BLOCKED** — `.env.e2e` absent |
| Firefox / WebKit | **NOT TESTED** |
| Live JWT / RLS / RPC | **NOT TESTED** |
| Staging SQL apply | **DEFERRED** |

The first agent-hosted `npm run build` returned a false exit 0 and left `.output` missing. The WMI/`cmd.exe` rebuild produced a genuine server artifact and the assert passed. Artifact validation was not bypassed.

## Local browser checks (Mode A, `http://127.0.0.1:3000`)

| Check | Result |
| --- | --- |
| Homepage SSR/title and `2,000+` / `30+` / `500+` | **PASS** |
| Demo admin `/admin/hr` shows today board, leave KPIs, designation search, empty live-plane copy | **PASS** |
| Demo admin `/admin/finance` signup error is honest; KPI cards show `—` rather than zeros | **PASS** |
| University tab remains a separate ledger with outstanding card | **PASS** |
| Unauthenticated `/admin/hr` and `/staff/finance` redirect to sign-in | **PASS** |
| Admin visiting `/staff/hr` or `/staff/finance` redirected to `/admin/dashboard` | Observed existing role routing |
| Interactive specialty HR/Accounts live data | **NOT TESTED** |

## Vercel Preview checks

Deployment `dpl_B4SeWYSy8RCz6kGFf955DpQzorN9` built Ready for branch `phase-5-4` commit `787f73be2c416da25b408bc6cd5cfef5f30ab7a1`. Later deployment `dpl_D7tS1YSnYSBxe6uVPhbXiknjacQh` built Ready for report commit `d281418737b44d63e0fb099584a89d95e395d63d`.

| Check | Result |
| --- | --- |
| Preview belongs to `phase-5-4` and the pushed commits | **PASS** |
| Authenticated `vercel curl` public SSR routes | **PASS** |
| Authenticated unauthenticated-session portal redirects | **PASS** |
| Unauthenticated curl / browser | **BLOCKED** — Vercel SSO |
| Interactive Preview browsing | **BLOCKED** |
| Preview runtime logs | **0 records** |
| Preview env vars via `vercel env ls preview` | None listed |
| Live JWT/RLS on Preview | **NOT TESTED** |
| Production `main` / Production deploy | Untouched |

## Host notes

Counted Playwright launched through WMI with system Chrome. The process disappeared; stdout and stderr stayed empty; the exit file never received an exit code. Tests were not removed or weakened.
