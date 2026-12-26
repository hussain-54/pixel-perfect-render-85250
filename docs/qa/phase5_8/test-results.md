# Phase 5.8 Test Results

**Date:** 2026-12-26  
**Local verification is not live Preview verification.**

Statuses: PASS / FAIL / BLOCKED — SUPABASE / NOT TESTED / NOT APPLICABLE

A test is recorded as PASS only when it actually executed and produced a readable result. Empty agent-hosted Playwright logs with a false exit 0 were **not** counted.

---

## Quality gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** — `TSC_EXIT=0` after the final code edits |
| `npx eslint .` | **PASS** — `ESLINT_EXIT=0` after the final code edits |
| `npx vitest run` | **PASS** — 140 files, 775 tests, `VITEST_EXIT=0` |
| Agent-hosted Playwright without a durable log | **NOT TESTED / not counted** — several runs returned exit 0 in ~35–50s with empty stdout |
| WMI/`cmd.exe` `npm run build` | **PASS** — `PHASE58_NPM_BUILD_EXIT:0` |
| `node scripts/assert-production-build.mjs` | **PASS** — `.output/server/index.mjs` 73777 bytes, mtime `2026-12-26 4:09:59 PM` |
| Playwright discovery `--project=chromium` | **PASS** — 158 tests in 11 files, `DISCOVERY_EXIT=0`. Discovery is not a browser execution. |
| Relevant Chromium E2E | **PASS** — 154 tests, 143 passed, 11 skipped, 0 failed, 16.0m, `PLAYWRIGHT_RELEVANT_EXIT:0` |
| Password-recovery Chromium UI | **PASS** — 4 tests, 3 passed, 1 skipped, `PLAYWRIGHT_RECOVERY_EXIT:0` |
| Firefox / WebKit | **NOT TESTED** |
| Live JWT / RLS / Storage | **BLOCKED — SUPABASE** |

Relevant Chromium files: `e2e/public`, `e2e/student`, `e2e/staff/counsellor.spec.ts`, `e2e/admin`, `e2e/security`, `e2e/auth/sign-in.spec.ts`, `e2e/responsive`, `e2e/staff/front-desk.spec.ts`, `e2e/staff/specialty-blocked.spec.ts`, `e2e/staff/accounts.spec.ts`.

The 11 skipped relevant tests are environment-gated specialty/accounts/front-desk smokes plus the password-reset email case. Those skips are **BLOCKED — SUPABASE**, not failures.

---

## Focused unit coverage

| Area | Test file | Result |
| --- | --- | --- |
| Document expiry presentation | `document-expiry-rules.test.ts`, `phase58-regression.test.ts` | PASS |
| Client storage-path stripping | `document-client-safety.test.ts`, `phase58-regression.test.ts` | PASS |
| Rescheduled upcoming appointments and UTC labels | `appointment-upcoming.test.ts`, `phase58-regression.test.ts` | PASS |
| Published inner-page SEO helpers | `cms-inner-pages.test.ts`, `phase58-regression.test.ts` | PASS |
| http(s) university website links | `catalog-mappers.test.ts`, `phase58-regression.test.ts` | PASS |
| HR leave self-decision denial | `hr-rules.test.ts`, `phase58-regression.test.ts` | PASS |
| Status label formatting | `status-label.test.ts` | PASS |
| No public cron URL | `phase58-regression.test.ts` | PASS |
| Admin documents queue wiring | `phase58-regression.test.ts` | PASS |

---

## Demo browser checks

| Surface | Result |
| --- | --- |
| Admin roster → student profile | PASS |
| Admin and counsellor Overview appointment history | PASS — Ali Raza showed Confirmed and Completed UTC rows |
| Admin documents queue | PASS — Expired IELTS/passport, no storage path, profile link `/admin/students/s1?tab=documents` |
| Counsellor documents tab | PASS — Expired labels, allowed types, honest private-file preview copy |
| Admin HR | PASS — title-case labels and honest empty states |
| Admin notifications | PASS — in-app copy; email/push not connected |
| Student dashboard | PASS — next appointment `03 Oct 2026 at 10:00 UTC`, status Rescheduled |
| Student documents / notifications | PASS — honest empty requirements; in-app inbox copy |
| Public `/about` | PASS — static fallback note |
| Public `/scholarships` | PASS — honest empty published catalog |

---

## Build notes

The counted production build is the WMI rebuild after the final application edits. Chunk-size and plugin-timing warnings were recorded in stderr and did not fail the artifact assert.
