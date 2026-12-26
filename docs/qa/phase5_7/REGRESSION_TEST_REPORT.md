# Phase 5.7 Regression Test Report

**Date:** 2026-12-26  
**Local verification is not live Preview verification.**

Statuses: PASS / FAIL / BLOCKED / NOT TESTED

---

## Quality gates

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** — `TSC_EXIT=0` |
| `npx eslint .` | **PASS** — `ESLINT_EXIT=0` |
| `npx vitest run` | **PASS** — 136 files, 757 tests, `VITEST_EXIT=0` |
| First agent `npm run build` / `npx vite build` | False exit 0; `.output/server/index.mjs` missing. Not counted as PASS |
| WMI/`cmd.exe` `npm run build` | **PASS** — `PHASE57_NPM_BUILD_EXIT:0` |
| `node scripts/assert-production-build.mjs` | **PASS** — `.output/server/index.mjs` 73261 bytes, mtime `2026-12-26 2:29:20 PM` |
| Playwright discovery `--project=chromium` | **PASS** — 158 tests in 11 files |
| Relevant Chromium E2E | **PASS** — line reporter listed `[1/101]` through `[101/101]` with no failure traces in `playwright-relevant-stdout.txt` |
| Full 158-test Chromium suite | **NOT TESTED** in this sprint after the relevant 101 |
| Firefox / WebKit | **NOT TESTED** |
| Live JWT / RLS / RPC | **BLOCKED** |

Relevant Chromium files: `e2e/public`, `e2e/student`, `e2e/staff/counsellor.spec.ts`, `e2e/admin`, `e2e/security`, `e2e/auth/sign-in.spec.ts`. The password-reset email case is coded `test.skip` and is **BLOCKED**.

An earlier public-pages run in `playwright-public-stdout.txt` failed before ffmpeg was available. That run is not counted. The later relevant suite included the public page cases.

---

## Focused unit coverage

| Required area | Test file | Result |
| --- | --- | --- |
| Live document checklist authorization | `src/lib/phase57-regression.test.ts` | PASS |
| Live document request wiring | `phase57-regression.test.ts` + documents source | PASS |
| Live task automation idempotency | `phase57-regression.test.ts` | PASS |
| Document rejection follow-up | `phase57-regression.test.ts` | PASS |
| Digital Manager positive/negative lead permissions | `phase57-regression.test.ts`, `lead-mappers.test.ts` | PASS |
| Signup fee proof validation | `signup-fee-claim-rules.test.ts` | PASS |
| Registration failure without required proof | `signup-fee-claim-rules.test.ts`, `phase57-regression.test.ts` | PASS |
| Appointment rescheduling persistence | `appointment-reschedule-rules.test.ts`, `phase57-regression.test.ts` | PASS |
| Appointment conflict handling | `appointment-reschedule-rules.test.ts` | PASS |
| Secure student document preview | `phase57-regression.test.ts` | PASS |
| Admin student detail authorization | `phase57-regression.test.ts` source checks | PASS |
| CMS draft/publish behaviour | `cms-inner-pages.test.ts`, `phase57-regression.test.ts` | PASS |
| Ranking versus website mapping | `catalog-mappers.test.ts`, `phase57-regression.test.ts` | PASS |
| Live consultant metrics | `consultant-mappers.test.ts`, `phase57-regression.test.ts` | PASS |
| Document expiry persistence | `document-expiry-rules.test.ts`, `phase57-regression.test.ts` | PASS |
| Staff document upload permissions | source/UI wiring; live permission matrix **BLOCKED** | PARTIAL |
| Finance evidence notes | `phase57-regression.test.ts` | PASS |
| Live name resolution | `live-display-names.test.ts` | PASS |
| Demo registration consistency | `phase57-regression.test.ts` | PASS |

These tests are unit and source-wiring checks. They do not execute live Supabase.

---

## Demo regression observed in browser

| Surface | Result |
| --- | --- |
| Demo admin dashboard, students, consultants, universities, leads, settings | Loaded |
| Demo counsellor appointments and student documents | Loaded |
| Demo student dashboard and documents | Loaded |
| Public about/services/contact/destinations | Loaded with static fallback |
| Demo finance queues | Honest live-plane error, not an empty successful ledger |
| Demo CMS | Honest schema-not-ready state |

No existing demo portal route in the relevant Playwright set failed.

---

## Build notes

Agent-hosted Vite builds on this Windows host again returned a false exit 0 after about 45–55 seconds and did not emit Nitro `index.mjs`. The WMI/`cmd.exe` rebuild completed, generated `.output/nitro.json`, and passed the fail-closed artifact assert. Chunk-size and plugin-timing warnings were recorded in stderr and did not fail the assert.
