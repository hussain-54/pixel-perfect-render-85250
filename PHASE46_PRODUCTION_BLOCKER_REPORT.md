# GlobalRoots — Phase 4.6 Production Blocker Report

**Date:** 2026-12-24  
**Scope:** Finance/HR security hardening and production-build recovery.  
**Not done:** remote SQL apply, production DB writes, commit, push, deploy, UI redesign, auth/role/URL changes.

A local migration file is **not** live RLS. Owner apply plus JWT/PostgREST negative tests are still required.

Baseline: [FRONTEND_PHASE45_REPORT.md](FRONTEND_PHASE45_REPORT.md), [FINANCE_HR_AUDIT.md](FINANCE_HR_AUDIT.md), [FINANCE_HR_COMPLETION_REPORT.md](FINANCE_HR_COMPLETION_REPORT.md), [docs/qa/VERCEL_READINESS_REPORT.md](docs/qa/VERCEL_READINESS_REPORT.md).

---

## 1. Root cause of missing Nitro server output

The production build still does **not** emit a Nitro server entry.

Observed on 2026-12-24:

- `vite.config.ts` still uses `tanstackStart({ server: { entry: "server" } })` and `nitro()`.
- `src/server.ts` is present. `vercel.json` remains `"framework": "tanstack-start"`.
- Node `v22.15.0`, Vite `8.3.8`, Nitro `3.0.260603-beta`, `@tanstack/react-start` `1.168.60`.
- `package.json` still overrides `rolldown` to `1.2.1`. Vite declares `~1.2.18`. That mismatch is still an **unproven** risk. The override was not changed, because no log showed a rolldown abort.
- Repeated `npm run build` / `vite build` runs stop during client public-asset copy. Four destination/consult JPEGs are rewritten, then the process disappears.
- After those stops: `.output/public` remains (140 files), `.output/server` is absent, `.output/server/index.mjs` is absent, `.output/nitro.json` is absent.
- Detached runs that lived past 40s wrote heartbeats, then died at the same JPEG-copy point with **no** `EXIT` line.
- `vite build --debug` reached Nitro `build:before` / `rollup:before` and config load. It did **not** flush `building client`, `modules transformed`, SSR, or a Nitro server-success line before death. See [docs/qa/phase46/vite-build-debug-progress.txt](docs/qa/phase46/vite-build-debug-progress.txt).
- Windows Application Error / Resource-Exhaustion events and a fresh `node.exe` crash dump were not found for these stops. The 2026-12-12 `node.exe` dump is unrelated.
- Free physical memory dipped as low as ~489–1171 MB during some runs, and was ~2.5 GB on others. OOM is **not proven**.
- 360 Total Security processes (`QHActiveDefense`, `QHSafeTray`, `QHWatchdog`) are running. Bundled Chromium install previously failed with `EPERM` on `chrome_elf.dll` / `D3DCompiler_47.dll`. AV interference is possible and **not proven** as the build-kill cause.
- Agent-hosted `npm run build` shells often return in ~50s with empty stdout and a fake exit 0. `BUILD_EXIT` is then missing. That host cutoff is real, but detached builds also died at JPEG copy, so the missing server entry is not explained by the agent timeout alone.

**Verified root cause:** the Vite/Nitro production process terminates before server generation. Exit 0 from an interrupted `vite build` is not a production build.

**Not proven:** native rolldown abort versus external process kill. No speculative major upgrade was applied. No placeholder `index.mjs` was written.

Smallest product fix in this phase: fail the build when the server entry is missing.

- [`scripts/assert-production-build.mjs`](scripts/assert-production-build.mjs)
- `"build": "vite build && node scripts/assert-production-build.mjs"`

Independent assert after the latest interrupted build: **exit 1**, `.output/server/index.mjs is missing`.

---

## 2. Exact changes made

| Area | Change |
| --- | --- |
| Build gate | `scripts/assert-production-build.mjs` plus `src/lib/assert-production-build.ts`. Build fails if `index.mjs` is missing, empty, or not a generated module. The script never writes the server file. |
| HR leave SQL | Unapplied [`supabase/migrations/20261224120000_hr_leave_update_restrict.sql`](supabase/migrations/20261224120000_hr_leave_update_restrict.sql) |
| Finance desk SQL | Unapplied [`supabase/migrations/20261224130000_finance_desk_matrix_rls.sql`](supabase/migrations/20261224130000_finance_desk_matrix_rls.sql) |
| University fee SQL | Unapplied [`supabase/migrations/20261224140000_university_fee_verify_rpc.sql`](supabase/migrations/20261224140000_university_fee_verify_rpc.sql) |
| University app path | [`src/server/portal-finance.ts`](src/server/portal-finance.ts) calls `verify_university_fee_obligation` first. Missing RPC (`PGRST202` / does not exist) falls back to the current JWT UPDATE + status predicate. Other RPC errors map to 401 / 403 / 404 / 400 / 409. Journey advance after verify/waive is preserved. |
| Types | `verify_university_fee_obligation` added to [`src/types/database.ts`](src/types/database.ts) |
| Tests | [`src/lib/phase46-security-regression.test.ts`](src/lib/phase46-security-regression.test.ts) plus pure helpers `hr-leave-rls-rules.ts`, `finance-desk-rls-rules.ts`, `university-fee-rpc.ts` |
| Playwright | Chromium uses system Chrome only when `PLAYWRIGHT_USE_SYSTEM_CHROME=1`. JSON reporter writes only when `PLAYWRIGHT_JSON_OUTPUT_FILE` is set. HTML folder can be overridden with `PLAYWRIGHT_HTML_OUTPUT_DIR`. |
| Owner docs | Phase 4.6 migrations listed as authored/unapplied in [`docs/database/README.md`](docs/database/README.md) |

Not changed: TanStack/Nitro/Vite majors, `rolldown` override, auth, roles, URLs, shells, public pages.

---

## 3. HR RLS findings and proposed migration

**Live finding (unchanged until owner apply):** [`hr_leave_update`](supabase/migrations/20261012041000_milestone3_hr_leave_corrections.sql) lets an owner update a pending row. `WITH CHECK` is only `is_own_hr_employee`. Direct PostgREST can set `approved` / `rejected`. `hr_leave_insert` does not force `pending`.

App cancel/decide in `portalDecideHrLeave` is stricter than live RLS. JWT/RLS remains the PostgREST data plane.

**Proposed unapplied migration** `20261224120000_hr_leave_update_restrict.sql`:

- Insert: mutators keep insert. Non-mutators may insert only own `pending` rows with null decision fields.
- Update `USING`: mutator, or owner + `pending`.
- Update `WITH CHECK`: mutator, or owner + `status in ('pending','cancelled')`.
- `BEFORE UPDATE` trigger `enforce_hr_leave_update_guard`: non-mutators may only cancel `pending` → `cancelled` and may not change employee, type, dates, or reason.
- Helpers stay `SECURITY DEFINER` with `search_path = public`. They read `profiles` / `hr_employees`, not `hr_leave_requests`.
- `can_access_hr` / `can_mutate_hr` were not matrix-rewritten.

Vitest covers owner self-approve/reject denial, owner cancel, and HR mutate allow. **HR security is not live-fixed until the owner applies this SQL and JWT UPDATE self-approve is denied.**

---

## 4. Finance RLS findings and proposed migration

App view/mutate is `banking_finance` 1 / 2 in [`src/server/portal-finance-desk.ts`](src/server/portal-finance-desk.ts). Live SQL `can_view_finance_desk()` / `can_mutate_finance_desk()` are the same hardcoded `accounts_banking_finance|manager|admin` lists. Server uses the user JWT, so RLS is the PostgREST gate.

**Proposed unapplied migration** `20261224130000_finance_desk_matrix_rls.sql`:

- View: `is_admin()` OR `banking_finance >= 1`
- Mutate: `is_admin()` OR `banking_finance >= 2`
- Missing matrix row fails closed except `is_admin()`
- If `business_module_permissions` is absent, keep the current hardcoded role lists
- No DELETE grant. No anon grant. SELECT stays separate from INSERT/UPDATE
- Table grants stay `authenticated` SELECT/INSERT/UPDATE on entries and SELECT/INSERT on audits

**Seed impact, honest:** `office_ops` has `banking_finance = 1`, so matrix alignment grants desk SELECT that current SQL denies. That matches app View and does **not** grant mutate. Accounts / manager / admin seed levels stay view+mutate. Counsellor, student, and HR defaults stay denied.

Posting/reversal app guards are unchanged: post only from `draft`, reverse only from `posted` non-reversal rows, concurrent attempts 409.

**Finance desk RLS is not live-aligned until owner apply.**

---

## 5. University verification RPC assessment

Current live path is JWT `UPDATE` plus a status predicate. `university_fee_update` lets `can_staff_mutate_student` update fees. Claim still needs a non-terminal table UPDATE.

**Proposed unapplied RPC** `verify_university_fee_obligation(p_obligation_id, p_action, p_notes, p_expected_status)`:

- `SECURITY DEFINER`, `search_path = public`, `auth.uid()` required
- Authorize with `can_verify_signup_fee()` before write
- Revoke `public`/`anon`; grant `authenticated` only
- Lock `FOR UPDATE`; expected status must match or raise stale
- verify/reject require `claimed`; waive allows `due|claimed|rejected`; terminal `verified|waived` rejected
- Writes `verified_by` / `verified_at` / notes and `write_audit_event`
- Table UPDATE restricted: claim metadata stays; terminal statuses require the RPC transaction flag
- Re-claim after reject may clear `verified_by` / `verified_at`
- Verifier SELECT on obligations, plus narrow students SELECT for queue names

App wiring is in place with missing-RPC fallback so local/dev is not broken before owner apply. After apply, the RPC is authoritative. Fallback remains a JWT UPDATE until then.

**University fee verification is not RPC-hardened in production until owner apply.** Signup verify remains `verify_signup_fee_and_activate`.

---

## 6. Playwright exact results

Mode A: `npm run dev:e2e` on `127.0.0.1:3000`. `/sign-in` returned HTTP 200. `workers: 1`. Explicit timeouts remain in [`playwright.config.ts`](playwright.config.ts).

Bundled Chromium 1260 could not be installed on this host: 360 Total Security denied `chrome_elf.dll` and `D3DCompiler_47.dll`. The counted suite used installed Google Chrome via `PLAYWRIGHT_USE_SYSTEM_CHROME=1`.

### Only completed counted suite

Evidence: [docs/qa/phase46/playwright-first-counted-run.md](docs/qa/phase46/playwright-first-counted-run.md)

| Item | Value |
| --- | --- |
| Discovered | 156 |
| Passed | 143 |
| Failed | 1 |
| Skipped | 12 |
| Exit code | Not persisted. Reporter finalization did not write the list summary line. JSON/HTML were not persisted. |
| Wall time | about 18.5 minutes |

**Failed:** `e2e/auth/sign-in.spec.ts` › logout returns to public/auth surface. `TimeoutError` clicking Sign out because `<vite-error-overlay>` intercepted pointer events after Vite `read ECONNRESET`. Isolated sign-in smoke had previously passed 16/16, including logout. See [docs/qa/phase46/playwright-logout-failure-error-context.md](docs/qa/phase46/playwright-logout-failure-error-context.md).

**Skipped, not passed:**

1. full inbox recovery chain — `BLOCKED: needs dedicated test inbox + Supabase redirect allow-list for http://127.0.0.1:3000/reset-password`
2. password reset end-to-end email — `BLOCKED: password email lifecycle needs Supabase redirect allow-list + inbox access`
3. Accounts finance and banking read-only smoke — `BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E`
4. Front Desk dashboard + register dry-run — `BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E`
5. Front Desk smoke — `BLOCKED: set E2E_FD_EMAIL and E2E_FD_PASSWORD for Front Desk E2E`
6. Accounts / finance smoke — `BLOCKED: set E2E_ACC_EMAIL and E2E_ACC_PASSWORD for Accounts E2E`
7. Admission Team smoke — `BLOCKED: set E2E_AO_EMAIL and E2E_AO_PASSWORD for Admission Team E2E`
8. HR desk smoke — `BLOCKED: set E2E_HR_EMAIL and E2E_HR_PASSWORD for HR E2E`
9. Digital Marketing desk smoke — `BLOCKED: set E2E_MKT_EMAIL and E2E_MKT_PASSWORD for Digital Marketing E2E`
10. Office Ops desk smoke — `BLOCKED: set E2E_OPS_EMAIL and E2E_OPS_PASSWORD for Office Ops E2E`
11. Manager desk smoke — `BLOCKED: set E2E_MGR_EMAIL and E2E_MGR_PASSWORD for Manager E2E`
12. Student lifecycle FD→fee→student portal — `BLOCKED: needs disposable staging + E2E_FD_* + E2E_ACC_* + E2E_ALLOW_MUTATIONS=1`

`.env.e2e` is absent. `E2E_ACC_*` / `E2E_HR_*` / `E2E_FD_*` are unset.

### Later recovery attempts

Later counted reruns to persist list/JSON/HTML died around 45–70s with fake exit 0, empty or heartbeat-only list files, and no JSON/HTML. Details: [docs/qa/phase46/playwright-recovery-attempts.md](docs/qa/phase46/playwright-recovery-attempts.md).

`npx playwright test --list --project=chromium` discovered 156 tests. That list JSON is **not** a suite result.

Stale `playwright-report*` / `test-results-stale-*` folders were not reused as evidence.

---

## 7. TypeScript, Vitest, lint and build results

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (`TSC_EXIT=0`) |
| `npm test` | **PASS** — 123 files, **672 / 672** tests (`TEST_EXIT=0`) |
| Focused Phase 4.6 / Finance-HR Vitest | **PASS** — `phase46-security-regression`, `finance-hr-completion`, `m2-finance` |
| `npm run lint` | **PASS** (`LINT_EXIT=0`) after the Playwright config HTML-folder change |
| `npm run build` | **FAIL for production.** Hosted shell often returns in ~50s with no `BUILD_EXIT`. `vite build` does not emit `.output/server/index.mjs`. |
| `node scripts/assert-production-build.mjs` | **FAIL** exit 1 — server entry missing |
| `npx playwright test --project=chromium` | First counted run: **143 passed / 1 failed / 12 skipped**. Later persist reruns interrupted. |

Finance/HR workflow regression used Vitest plus source review. No invented employees, no real fee posts, no production attendance/leave mutations.

Covered in unit/source review:

- Signup verify RPC path `verify_signup_fee_and_activate`
- University claim/verify/reject/waive rules, notes, 409 stale UPDATE fallback
- CSV/Excel export helpers
- Desk draft → post → reverse and 409 concurrency
- Role gates for fees and banking
- HR directory/attendance/correction/leave overlap/decide/cancel rules

Live specialty Accounts/HR Playwright workflows remain **BLOCKED** without credentials.

---

## 8. Remaining owner actions

1. Produce a real Nitro emit on a host where `vite build` can finish, then confirm `.output/server/index.mjs` is non-empty and smoke `/` and `/sign-in` with `node .output/server/index.mjs`.
2. Apply, in order, after review:
   - `supabase/migrations/20261224120000_hr_leave_update_restrict.sql`
   - `supabase/migrations/20261224130000_finance_desk_matrix_rls.sql`
   - `supabase/migrations/20261224140000_university_fee_verify_rpc.sql`
3. After apply, run JWT/PostgREST negative tests: employee cannot self-approve leave; counsellor cannot read finance desk; university terminal status cannot be set by table UPDATE.
4. Provide `E2E_ACC_*` and `E2E_HR_*` (and other specialty creds) on disposable staging before claiming live desk E2E.
5. Re-run counted Chromium with persisted list, JSON, and HTML after a stable 18+ minute host window.
6. Do **not** treat this report, or the presence of migration files, as live RLS.

Remote apply status of earlier M1–M4 SQL remains unconfirmed, as already documented in `docs/database/README.md`.

---

## 9. Evidence of successful server output

**None.**

| Artifact | Status |
| --- | --- |
| `.output/public` | Present, 140 files after interrupted builds. Partial client emit is not a production build. |
| `.output/server` | Absent after the latest interrupted builds |
| `.output/server/index.mjs` | **Missing** |
| `.output/nitro.json` | Absent |
| `node scripts/assert-production-build.mjs` | Exit 1 |
| Production smoke of `/` and `/sign-in` against Nitro output | **Not run** — no server entry to start |

No fake or placeholder server file was written.

---

## 10. Separate Finance, HR and overall production-readiness verdicts

### Finance

**CONDITIONAL GO** for local app-path Finance: signup verify RPC wiring, university claim/verify rules, exports, and desk post/reverse guards remain in code and Vitest.

**NO-GO** for production Finance security until the owner applies `20261224130000` and `20261224140000` and live JWT/PostgREST checks pass. Until then, finance desk RLS stays hardcoded, and university verify stays a JWT UPDATE on environments where the RPC is absent.

### HR

**CONDITIONAL GO** for local app-path HR: directory, attendance, correction history, leave submit/overlap/decide/cancel remain gated in app code and Vitest.

**NO-GO** for production HR security until the owner applies `20261224120000` and a live employee JWT cannot self-approve leave. App handlers alone do not close the PostgREST path.

### Overall

**NO-GO** for production deploy.

Reasons:

- `.output/server/index.mjs` is still absent, so there is no verifiable Nitro production server.
- Phase 4.6 SQL is authored and **unapplied**.
- Counted Chromium is not clean: 1 failed logout, 12 honest skips, JSON/HTML not persisted, later reruns interrupted.
- Specialty Accounts/HR E2E remains blocked without credentials.

Local static quality is green: TypeScript, Vitest 672/672, and lint. That does not make the production build or live RLS ready.

No commit, push, deploy, or production migration was performed.
