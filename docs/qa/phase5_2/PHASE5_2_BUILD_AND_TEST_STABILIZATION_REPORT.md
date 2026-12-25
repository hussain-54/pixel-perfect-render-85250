# Phase 5.2 — Build Recovery, Test Stabilization, and Development Continuation

**Date:** 2026-12-25  
**Scope:** Local build recovery, Playwright stabilization, regression coverage, and honest quality-gate evidence.  
**Not done:** branch, stage, commit, push, merge, deploy, remote SQL, staging setup, service-role use.

Staging and database verification are **DEFERRED**.  
A green TypeScript, ESLint, or Vitest run is **not** production readiness.  
This phase did **not** deploy.

Statuses used below: **PASS**, **FAIL**, **NOT COMPLETED**, **BLOCKED**, **DEFERRED**, **NOT TESTED**.

---

## 1. Initial Git status

Recorded in [PHASE5_2_BASELINE.md](PHASE5_2_BASELINE.md) before Phase 5.2 product changes.

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` |
| Dirty tree at baseline | 194 modified, 52 untracked, 0 staged |
| Destructive git | Not run |
| Resume instruction | No branch, stage, commit, push, merge, reset, stash, clean, or discard |

Git status was not re-run on 2026-12-25 because Git operations were forbidden for this continuation. Existing modified and untracked files were preserved.

Phase 5.1 HR self-decision SQL remains present:

`supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql`

---

## 2. Root causes identified

### 2.1 Production build termination

The previously reported missing Nitro entry was an **interrupted build**, not a proven compiler or Rolldown crash.

Evidence:

- Agent-hosted `vite build` / `npm run build` previously returned a fake exit 0 after ~40–55s, with no Nitro emit.
- On 2026-12-25, an agent-hosted `npm run build` again died after ~54s. Stdout stopped after the npm script header. `.output/server/index.mjs` and `.output/nitro.json` were then **missing** because the interrupted rebuild had already cleared the previous emit.
- The same `npm run build` launched outside the agent job through WMI/`cmd.exe` completed with exit 0, Nitro emit, and fail-closed assert success.
- `rolldown@1.2.1` still differs from Vite 8.3.8’s declared `~1.2.18`. `npm ls rolldown` shows Vite, Nitro, and the router plugin resolving `1.2.1`. `import('rolldown')` succeeded (`ROLLDOWN_LOAD_OK`). Dependencies were **not** upgraded or downgraded.
- Antivirus / 360 Total Security remains a **hypothesis only**. It was not proven as the terminator.

The fail-closed assert was retained. It never writes `.output/server/index.mjs`.

### 2.2 Logout failure, Vite `ECONNRESET`, and error overlay

Playwright logout previously failed because `<vite-error-overlay>` intercepted **Sign out**.

Cause chain:

1. Browser navigation or tab close aborted an in-flight Vite/SSR request.
2. Vite logged `read ECONNRESET` as an Internal Server Error.
3. Vite HMR broadcast an error overlay to other clients.
4. TanStack Start SSR catch paths could also turn the abort into a 500 error page.

Fixes keep the Sign out assertions and add overlay absence checks. Tests were not skipped or weakened.

### 2.3 Vite/Nitro startup and Mode A stability

Playwright Mode B (`webServer` starts Vite) remains fragile on this Windows host. Local verification used Mode A: a hidden Vite process on `http://127.0.0.1:3000`.

Evidence on 2026-12-25:

- Mode A PID `18252`, `VITE v8.3.8 ready in 10480 ms`
- `/sign-in` returned HTTP 200 after startup, after the incomplete full suite, and after the production rebuild
- Current Mode A stderr contained **0** `ECONNRESET` / `Internal server error` matches
- Hidden Mode A avoided later `^C` deaths that previously stopped console Vite sessions

### 2.4 Later Playwright test-runner deaths

After the long 2026-12-25 resume suite, later `playwright test` launches repeatedly:

- started a Playwright Node process
- launched Chrome
- died without stdout, stderr, JSON, or HTML summary
- never hit Mode A

This was **not** a Chrome launch failure. Direct Playwright library probes succeeded:

- system Chrome launch + `/sign-in` HTTP 200
- browser context + `#sign-in-email` visible

`playwright test --list` still discovered 158 tests. The remaining Playwright blocker is host process death of the **test runner**, not a demonstrated application assertion failure in those later attempts.

---

## 3. Files changed and reasons

### Application and test stabilization

| File | Reason |
| --- | --- |
| `src/lib/client-abort-error.ts` | Detect client abort codes/messages without treating ordinary app errors as aborts. |
| `src/lib/client-abort-error.test.ts` | Unit coverage for abort detection. |
| `src/vite/suppress-client-abort.ts` | Stop Vite from logging abort errors or broadcasting HMR overlays; return 499 for abort middleware errors. |
| `vite.config.ts` | Register the abort plugin; ignore Playwright/QA output in the watcher; keep `.ts` plugin import. |
| `src/server.ts` | Return 499 for aborted SSR requests instead of a 500 error page. |
| `e2e/fixtures/ready.ts` | Portal ready now requires Sign out **and** zero `vite-error-overlay` nodes. |
| `e2e/fixtures/auth.ts` | Logout asserts no overlay, then Sign out, then `/sign-in` or `/`. |
| `e2e/auth/sign-in.spec.ts` | Student, consultant, and admin logout coverage; protected home redirects after logout. |
| `src/lib/phase52-regression.test.ts` | Local contracts for auth, roles, Front Desk, finance, HR self-decision, university fees, student/admin access, fail-closed assert, and Phase 5.1 SQL presence. |

### Evidence and runners

Phase 5.2 logs, WMI/cmd runners, and probes live under `docs/qa/phase5_2/`. They are verification artifacts, not product features.

No migration was modified, reordered, or deleted. No dependency versions were changed. Phase 5.1 HR UI denial `data.canDecideLeave && !isOwnLeave` remains in `src/routes/admin/hr.tsx`. University verify remains fail-closed through `mapVerifyUniversityFeeRpcError`. Front Desk university create/claim/verify/export denies remain in `src/server/portal-finance.ts`.

No new incomplete workflow defect was demonstrated in source after the Phase 5 / 5.1 fixes. No cosmetic product rewrite was made.

---

## 4. Build recovery evidence

### Interrupted agent-hosted rebuild — 2026-12-25

Command:

```text
npm run build
```

Result: **FAIL / interrupted**. Agent shell returned after ~54s with empty completion evidence. Exit file was not written. Artifacts after interruption:

| Artifact | Status |
| --- | --- |
| `.output/server/index.mjs` | Missing |
| `.output/nitro.json` | Missing |

This is not a production-build pass.

### Recovered WMI/`cmd.exe` rebuild — 2026-12-25

Command:

```text
npm run build
```

which runs:

```text
vite build && node scripts/assert-production-build.mjs
```

| Item | Result |
| --- | --- |
| Exit code | `BUILD_EXIT:0` |
| Client | `✓ built in 43.44s` |
| SSR | `✓ built in 18.82s` |
| Nitro | `Generated .output/nitro.json` |
| Assert | `[assert-production-build] ok ... index.mjs (71507 bytes)` |
| `.output/server` files | 355 |
| Separate assert | `node scripts/assert-production-build.mjs` → exit 0, 71507 bytes |

Previous 2026-12-24 recovery also produced exit 0 and a 71507-byte server entry. The 2026-12-25 rebuild is the current artifact evidence.

Rolldown:

```text
npm ls rolldown
```

Exit 0. Installed version `1.2.1` (overridden/deduped). Native import exit 0.

---

## 5. Test execution results

Never treat an unexecuted or unfinished suite as passed.

### 5.1 TypeScript — PASS

```text
npx tsc --noEmit
```

| Item | Result |
| --- | --- |
| Exit code | `TSC_EXIT:0` |
| stderr | empty |

### 5.2 ESLint — PASS

```text
npm run lint
```

| Item | Result |
| --- | --- |
| Exit code | `LINT_EXIT:0` |
| stdout | `eslint .` |

### 5.3 Vitest — PASS

```text
npm test
```

| Item | Result |
| --- | --- |
| Exit code | `VITEST_EXIT:0` |
| Files | 127 passed (127) |
| Tests | 695 passed (695) |
| Failed | 0 |
| Duration | 174.71s |

Relevant files from that run:

- `src/lib/phase52-regression.test.ts` — 9 tests
- `src/lib/phase51-security-regression.test.ts` — 6 tests
- `src/lib/client-abort-error.test.ts` — 2 tests

These are local unit/source-contract tests. They are **not** database security verification.

### 5.4 Playwright discovery — PASS

```text
npx playwright test --project=chromium --list
```

| Item | Result |
| --- | --- |
| Exit code | 0 |
| Discovered | **158 tests in 11 files** |

Environment for executed Chromium runs:

```text
PLAYWRIGHT_USE_SYSTEM_CHROME=1
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000
```

Mode A server: hidden `vite --host 127.0.0.1 --port 3000`.

### 5.5 Playwright focused runs — PASS, with recorded skips

Admin sidebar, 2026-12-25:

```text
npx playwright test e2e/admin/portal.spec.ts --project=chromium --grep "sidebar module /admin/blog"
```

The Start-Process argument split caused `--grep sidebar` to run all 15 sidebar module tests. Result: **15 passed (2.7m)**, including `/admin/blog`. Earlier unfinished `/admin/blog` failure did not reproduce.

Auth suite, 2026-12-25:

```text
npx playwright test e2e/auth --project=chromium
```

Stdout summary: **1 skipped, 21 passed (2.5m)**.

- Student, consultant, and admin logout tests passed.
- Unauthenticated portal redirects passed.
- Skipped: `full inbox recovery chain` — **BLOCKED** (dedicated inbox + redirect allow-list).

Isolated `/admin/students` after an interrupted full-suite attempt:

```text
npx playwright test e2e/admin/portal.spec.ts --project=chromium --grep /admin/students --reporter=line
```

Stdout: **1 passed (11.6s)**.

Waiter exit files for some focused runs were not written because the waiter process died after stdout completion. Counts above come from Playwright stdout, not from an assumed exit code.

### 5.6 Full Chromium suite — NOT COMPLETED

2026-12-24 attempt:

```text
npx playwright test --project=chromium
```

Discovered 158. Stopped after `/admin/applications` Sign out was not visible, then Mode A went down. **NOT COMPLETED**.

2026-12-25 resume attempt, list reporter replaced by line reporter:

```text
npx playwright test --project=chromium --reporter=line,html,json
```

Stdout shows tests `[1/158]` through `[158/158]` starting, including logout, public, responsive, security, counsellor, Front Desk, specialty, and student routes. The process died before the summary, JSON, and HTML report. Line reporter did not persist per-test pass/fail marks. **This is not a counted pass.**

Later counted reruns and single-test reruns died after Chrome launch, with empty logs. Full-suite discovered/passed/failed/skipped counts for a completed 2026-12-25 Chromium run: **NOT COMPLETED**.

Specialty authenticated E2E remains **BLOCKED**: `.env.e2e` is absent. Unauthenticated specialty redirects remain in the discovered suite; their completed full-suite result was not recorded.

### 5.7 Production artifact assertion — PASS

```text
node scripts/assert-production-build.mjs
```

Exit 0. `index.mjs` 71507 bytes.

---

## 6. Remaining blockers

1. **Full counted Chromium Playwright suite: NOT COMPLETED.** A 158-test resume run started every test, then died before the official summary. Later test-runner launches die after Chrome starts. This host still cannot be treated as a finished E2E pass.
2. **Specialty desk authenticated E2E: BLOCKED.** `.env.e2e` is absent. No mock credentials were introduced.
3. **Password-recovery inbox chain: BLOCKED.** Needs a dedicated inbox and redirect allow-list.
4. **Host process termination** of some long or Playwright test-runner jobs remains. Agent-hosted `npm run build` still cannot be trusted. WMI/`cmd.exe` recovered the production build.
5. **Rolldown override mismatch remains** (`1.2.1` vs Vite `~1.2.18`). It was not changed. Native load and the recovered production build succeeded with `1.2.1`.
6. **Live JWT / RLS / RPC verification: NOT TESTED.** Unit tests do not prove database security.
7. Firefox and WebKit Playwright projects were **NOT TESTED**.

---

## 7. Database / staging work

**DEFERRED.**

- No staging Supabase project was requested or configured.
- No remote database connection was made.
- No SQL was executed against production or staging.
- No migration was applied, modified, reordered, or deleted.
- No service-role credential was used.

Local Phase 5.1 SQL presence is not live RLS proof.

---

## 8. Production deployment status

**Not deployed.**

- No Vercel deploy.
- No production environment change.
- No claim of production readiness.

Local production artifacts currently exist and the fail-closed assert passed. That is a local build result only.

---

## 9. Recommended next development phase

1. Finish a **counted** Chromium Playwright run on a host that can keep the test runner alive through summary/JSON/HTML output. Do not weaken assertions or skip failing tests.
2. After counted E2E evidence exists, perform **authorized staging verification** of HR, Finance, and University database security. Keep this deferred until staging access is explicitly provided.
3. Leave the Rolldown override unchanged unless a future build fails with a demonstrated Rolldown error.
4. Do not deploy from this Phase 5.2 evidence alone.

---

## Gate summary

| Gate | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | **PASS** exit 0 |
| ESLint | `npm run lint` | **PASS** exit 0 |
| Vitest | `npm test` | **PASS** 127 files / 695 tests / exit 0 |
| Playwright list | `npx playwright test --project=chromium --list` | **PASS** 158 discovered / exit 0 |
| Playwright focused auth | `npx playwright test e2e/auth --project=chromium` | **PASS with skip** 21 passed / 1 skipped |
| Playwright admin sidebar | focused admin portal run | **PASS** 15 passed |
| Playwright full Chromium | `npx playwright test --project=chromium` | **NOT COMPLETED** |
| Production build | `npm run build` | **PASS** exit 0 after WMI recovery |
| Artifact assert | `node scripts/assert-production-build.mjs` | **PASS** exit 0, 71507 bytes |
| Staging / live DB | — | **DEFERRED** |
| Deploy | — | **Not deployed** |
