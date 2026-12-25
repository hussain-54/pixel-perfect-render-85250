# GlobalRoots — Phase 5 Completion and Release Readiness Report

**Date:** 2026-12-24  
**Scope:** Controlled completion, simplification, quality, and reliability of existing workflows.  
**Not done:** commit, push, deploy, remote SQL apply, production DB writes, fake Nitro server file.

Evidence lives under [docs/qa/phase5/](docs/qa/phase5/). A local migration file is not live RLS.

---

## 1. Executive summary

Phase 5 preserved the dirty `main` tree, wrote a baseline before product changes, audited existing desks, and applied the smallest confirmed fixes:

- University fee verify now **fails closed** if `verify_university_fee_obligation` is missing. The JWT UPDATE fallback is gone.
- HR/Manager/Admin can no longer approve or reject their **own** leave in app rules or the HR UI. Owners may still cancel pending leave.
- Front Desk is denied university create, claim, and export.
- University claim is limited to `due` / `rejected` and locked to the loaded status.
- Finance desk reverse now fails if the reversing row or audit insert fails.
- Signup queue no longer returns raw proof metadata in `notes`.
- Admin dashboard/reports no longer link into consultant-only `/staff/*` routes.
- Digital Manager `/staff/leads` is allowed when marketing View is granted.

Static gates are green: TypeScript, lint, Vitest **678/678**.

Production remains **NO-GO**. `.output/server/index.mjs` is still missing. Phase 4.6 SQL is still **NOT APPLIED**. Playwright smoke/full Chromium **NOT COMPLETED** on this host. Live JWT negative tests **NOT TESTED**.

---

## 2. Baseline findings

See [docs/qa/phase5/PHASE5_BASELINE_AUDIT.md](docs/qa/phase5/PHASE5_BASELINE_AUDIT.md) and [docs/qa/phase5/PHASE5_BUSINESS_WORKFLOW_AUDIT.md](docs/qa/phase5/PHASE5_BUSINESS_WORKFLOW_AUDIT.md).

At Phase 5 start:

- Branch `main` tracking `origin/main`, dirty tree preserved, nothing staged.
- Existing desks were already implemented: Front Desk, counsellor, admission, fees, banking, HR, ops, marketing, student, admin.
- Confirmed source defects included university verify fail-open, HR self-approve when the owner had decide rights, and admin links into `/staff/*`.
- Phase 4.6 SQL authored and unapplied. Production Nitro entry absent.

No existing feature was removed.

---

## 3. Finance functionality completed

Did not rebuild Fees or Banking.

| Fix | Evidence |
| --- | --- |
| Fail-closed university verify | [src/server/portal-finance.ts](src/server/portal-finance.ts) maps every RPC error, including missing RPC, and throws. No table UPDATE fallback. |
| Narrow missing-RPC detection | [src/lib/university-fee-rpc.ts](src/lib/university-fee-rpc.ts) no longer treats bare `does not exist` as a missing verify RPC. Missing RPC still maps to **503**. |
| Front Desk create/claim/export deny | Same server module. UI hides create/claim/export when `businessRole` is Front Desk. |
| Claim concurrency | Claim allowed only from `due`/`rejected`; UPDATE requires the loaded status; lost race returns 409. |
| Accounts student lookup | Verifiers/admin look up the student by id instead of counsellor-desk visibility. RLS still applies. Live Accounts create **NOT TESTED**. |
| Signup proof notes | Queue `notes` now carries stripped display text, not raw proof JSON. UI uses `notesDisplay`. |
| Desk reverse integrity | Reverse insert and audit insert errors are thrown instead of ignored. |

Intentionally not added: refunds, payment gateways, GL, FBR filing, tax engines, forecasting.

Live fee post/verify against staging: **NOT TESTED**. Demo admin UI showed honest live-plane error/empty states. See [docs/qa/phase5/ui-verification.md](docs/qa/phase5/ui-verification.md).

---

## 4. HR functionality completed

Did not rebuild directory, attendance, or leave. No payroll/recruitment/onboarding.

| Fix | Evidence |
| --- | --- |
| Self-approve / self-reject denied | [src/lib/hr-rules.ts](src/lib/hr-rules.ts) `canDecideLeaveRequest`. Owner cancel still allowed. |
| UI hides Approve/Reject on own pending leave | [src/routes/admin/hr.tsx](src/routes/admin/hr.tsx) |
| Terminated attendance correction blocked | [src/server/portal-hr.ts](src/server/portal-hr.ts) |

Existing submit overlap, terminated submit block, pending-only decide lock, and correction history remain in place.

Live HR mutations: **NOT TESTED**. Demo HR page showed honest empty states.

---

## 5. Features intentionally not added and why

| Feature | Why not |
| --- | --- |
| Payroll, recruitment, onboarding, performance | Not in current HR schema or daily Milestone 3 workflow |
| Refunds, student gateways, post-verify fee reversal | Not in current finance schema |
| Double-entry GL, FBR filing, tax engine | Banking FBR tab is already a not-connected status panel |
| New manager portal or admin CRM clone of staff workspaces | Would expand scope; admin lists remain oversight surfaces |
| Manager leaderboard UI under `/staff` | Would change portal boundaries; needs owner approval |
| Removal of dual registration paths | Audit recorded them; removal needs approval |

---

## 6. UI/UX improvements

Used the existing portal design system. No public-site restyle. No second visual system.

- Admin dashboard links now stay on `/admin/*`. The broken “Handover / apps desk” staff link was removed after the remaining Applications link already covered that destination.
- Admin reports no longer deep-link to `/staff/reports`.
- Front Desk no longer sees university create/claim/export controls.
- HR no longer offers Approve/Reject on the reviewer’s own leave.
- Digital Manager Leads path is no longer blocked by the specialty-only allowlist.

Browser verification: demo admin dashboard, applications, reports, finance, HR, and banking. Details in [docs/qa/phase5/ui-verification.md](docs/qa/phase5/ui-verification.md). Mobile layout of changed screens: **NOT TESTED** in this pass.

---

## 7. Security findings and fixes

See [docs/qa/phase5/PHASE5_SECURITY_REVIEW.md](docs/qa/phase5/PHASE5_SECURITY_REVIEW.md).

App-layer fixes in this phase:

1. University verify fail-closed.
2. Missing-RPC matcher tightened.
3. Leave self-approve/self-reject denied in app rules.
4. Front Desk university create/claim/export denied.
5. University claim status lock.

Residual risks:

- Live PostgREST HR owner self-approve remains possible until `20261224120000` is applied **and** JWT negatives pass.
- After that SQL, `can_mutate_hr()` still bypasses the owner-cancel trigger. An HR mutator JWT could still self-approve via PostgREST. No new migration was authored.
- Finance desk live RLS remains hardcoded until `20261224130000`.
- University terminal table UPDATE remains possible until `20261224140000`.

Live negative tests: **NOT TESTED**. No security check is reported as passed from source review alone.

---

## 8. Database migrations authored, applied, and verified

| Migration | Authored | Applied | Verified live |
| --- | --- | --- | --- |
| `20261224120000_hr_leave_update_restrict.sql` | Yes, Phase 4.6 | **NOT APPLIED** | **NOT TESTED** |
| `20261224130000_finance_desk_matrix_rls.sql` | Yes, Phase 4.6 | **NOT APPLIED** | **NOT TESTED** |
| `20261224140000_university_fee_verify_rpc.sql` | Yes, Phase 4.6 | **NOT APPLIED** | **NOT TESTED** |

Phase 5 authored **no** new SQL. Owner apply order remains the three files above. The app now requires the university RPC; a missing RPC returns 503 instead of silently updating the table.

---

## 9. Bugs discovered and fixed

| Bug | Root cause | Fix | Regression |
| --- | --- | --- | --- |
| University verify succeeded without RPC | Missing-RPC path JWT-updated terminal status | Fail closed with mapped 503/4xx | `phase5-security-regression`, `phase46-security-regression` |
| Unrelated DB errors treated as missing RPC | Bare `does not exist` matcher | Require PGRST202 or the verify function name | same |
| Owner with decide rights could approve own leave | `canDecideLeaveRequest` ignored `isOwner` on approve/reject | Deny owner approve/reject | `hr-rules`, `phase5-security-regression` |
| Front Desk could create/claim/export university fees | Only verify called Front Desk deny | Deny those mutations/exports | source + UI hide |
| University claim race / re-claim | No expected-status predicate; claimed rows claimable | `assertUniversityFeeClaimable` + status lock | `phase5-security-regression` |
| Desk reverse could succeed without reversing row | Insert/audit errors unchecked | Throw on insert/audit error | source review |
| Signup review could show raw proof notes | UI fell back to raw `notes` | Strip notes on the queue payload | source review |
| Admin links opened consultant-only staff routes | Dashboard/reports used `/staff/*` | Point to `/admin/*` or remove staff link | `phase5-security-regression` + browser |
| Digital Manager Leads bounced | Specialty allowlist denied `/staff/leads` | Allow Leads when marketing View is granted | `phase5-security-regression` |
| Attendance correction ignored terminated staff | No employee-status check | Reject terminated corrections | source review |

Attendance correction remains two writes (update then correction insert). A true transaction would need SQL; not added in this phase.

---

## 10. TypeScript, lint, unit and integration test results

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | **PASS** (`TSC_EXIT=0`) |
| `npm run lint` | **PASS** after Prettier on Phase 5 files and two Phase 4.7 scripts (`LINT_EXIT=0`) |
| `npm test` | **PASS** — 124 files, **678 / 678** (`TEST_EXIT=0`) |
| Targeted Phase 5 Vitest | **PASS** — `phase5-security-regression` 6/6 |

Evidence: [docs/qa/phase5/static-gates.txt](docs/qa/phase5/static-gates.txt).

There is no separate integration-test runner beyond Vitest and Playwright.

---

## 11. Playwright discovered/passed/failed/skipped counts

| Item | Result |
| --- | --- |
| Discovery | **156** tests in 11 files. [docs/qa/phase5/playwright-discovery.txt](docs/qa/phase5/playwright-discovery.txt) |
| Sign-in smoke | **NOT COMPLETED**. Agent host returned ~46s fake exit 0; detached retry died ~43s. JSON/HTML absent. |
| Full Chromium suite | **NOT COMPLETED** |
| Passed / failed / skipped | **Not claimed** |
| Specialty credentials | Absent. Those tests would be **SKIPPED**, not passed, if a suite completed. |

See [docs/qa/phase5/playwright-recovery-attempts.md](docs/qa/phase5/playwright-recovery-attempts.md).

Historical Phase 4.6 counted run (not a Phase 5 pass): 156 / 143 / 1 / 12.

---

## 12. Build result and actual exit code

Production build **FAIL**.

- Agent-hosted harness died ~40s. Shell reported exit 0. No harness `meta.json`. Real child exit was not captured.
- Detached harness launcher died ~54s with fake exit 0. Exit file has START/PID only.
- `node scripts/assert-production-build.mjs` **exit 1**: `.output/server/index.mjs is missing`.

See [docs/qa/phase5/build-attempts.md](docs/qa/phase5/build-attempts.md).

Linux/CI: **NOT TESTED**.

---

## 13. Nitro server artifact verification

| Artifact | Status |
| --- | --- |
| `.output/public` | Present, 140 files. Partial client emit. |
| `.output/server` | **Absent** |
| `.output/server/index.mjs` | **Missing** |
| `.output/nitro.json` | **Absent** |
| Assert script | Exit 1 |

No placeholder server file was written.

---

## 14. Production route smoke results

**NOT RUN.** No Nitro server entry existed.

Mode A development checks only: `/sign-in` HTTP 200, `/` HTTP 200. That is not production smoke. See [docs/qa/phase5/prod-smoke.txt](docs/qa/phase5/prod-smoke.txt).

---

## 15. Remaining blockers

1. Real Nitro production build on a host that can finish `vite build`.
2. Owner apply and live JWT verify of the three Phase 4.6 migrations.
3. Playwright smoke and full Chromium on a host that stays alive, with persisted JSON/HTML/exit code.
4. Specialty E2E credentials on disposable staging.
5. Live Accounts university create/verify, HR leave decide, and IDOR negatives.
6. Residual HR mutator self-approve via PostgREST even after current Phase 4.6 leave SQL, until a further owner SQL tighten.
7. Optional 360 Total Security review if Windows continues to hard-kill Node/Vite. Protection was not disabled.

---

## 16. Changed files

Phase 5 product/test/docs changes:

- `src/lib/university-fee-rpc.ts`
- `src/lib/university-fee-auth.ts`
- `src/lib/hr-rules.ts`
- `src/lib/hr-rules.test.ts`
- `src/lib/specialty-desk-access.ts`
- `src/lib/phase46-security-regression.test.ts`
- `src/lib/phase5-security-regression.test.ts` (new)
- `src/server/portal-finance.ts`
- `src/server/portal-finance-desk.ts`
- `src/server/portal-hr.ts`
- `src/server/portal-intake.ts`
- `src/routes/admin/dashboard.tsx`
- `src/routes/admin/finance.tsx`
- `src/routes/admin/hr.tsx`
- `src/routes/admin/reports.tsx`
- `docs/qa/phase47/trace-exit.mjs` (Prettier only, lint)
- `scripts/phase47-build-harness.mjs` (Prettier only, lint)
- `docs/qa/phase5/*` (new)
- `PHASE5_COMPLETION_AND_RELEASE_READINESS_REPORT.md` (this file)

The working tree still contains earlier uncommitted Phase 3–4.7 work. Those files were preserved and not reset.

---

## 17. Git branch and working-tree status

- Branch: `main` tracking `origin/main` at `69f6ced`
- Dirty tree after Phase 5: **194** modified, **47** untracked status entries, **0** staged
- No commit, push, merge, or deploy

---

## 18. Feature-branch push recommendation

**Do not push current `main`.** The branch is dirty with mixed uncommitted phases, and production gates are not green.

After owner review, a dedicated feature branch could be created from this preserved tree. That was not done in this phase.

---

## 19. Production deployment GO/NO-GO decision

**NO-GO.**

Reasons:

- No verifiable Nitro server artifact.
- Phase 4.6 SQL remains **NOT APPLIED**.
- Playwright Phase 5 run **NOT COMPLETED**.
- Live security negatives **NOT TESTED**.

Local static quality is green. That does not make production deploy ready.

Owner next actions:

1. Run `docs/qa/phase47/run-build-harness.ps1` in a local PowerShell window that is not an agent job. Accept only a real `index.mjs`, passing assert, and HTTP 200 for `/` and `/sign-in`.
2. Apply the three Phase 4.6 migrations after review, then run JWT/PostgREST negatives.
3. Re-run Playwright with persisted reports on a stable host.
4. Provide specialty E2E credentials before claiming live desk coverage.
