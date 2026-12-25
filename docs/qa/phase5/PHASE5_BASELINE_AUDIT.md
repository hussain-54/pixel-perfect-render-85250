# Phase 5 Baseline Audit

**Date:** 2026-12-24  
**Scope:** Protect and understand the current GlobalRoots working tree before any Phase 5 product change.  
**Not done in this step:** product code changes, remote SQL apply, commit, push, deploy.

Local migration files are **not** live RLS. Live JWT / PostgREST behaviour was **NOT TESTED** during this baseline.

---

## 1. Repository protection

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` (`feat: implement public website audit improvements`) |
| Other local branch | `feat/global-roots-portal-workflows` exists and was not checked out |
| Dirty tree | **191** modified, **46** untracked status entries, **0** staged (237 short-status lines) |
| Destructive git | Not run. No `reset`, `clean`, commit, or push |
| Phase 4.6 / 4.7 work | Preserved in the dirty tree, including the three unapplied SQL files, assert script, harness, and reports |

Untracked entries include Phase 4.6/4.7 reports, `docs/qa/`, `e2e/`, Playwright config, assert script, Phase 4.6 helper modules, and the three Phase 4.6 migrations.

---

## 2. Documents reviewed

- [PHASE46_PRODUCTION_BLOCKER_REPORT.md](../../../PHASE46_PRODUCTION_BLOCKER_REPORT.md)
- [PHASE47_BUILD_INFRASTRUCTURE_REPORT.md](../../../PHASE47_BUILD_INFRASTRUCTURE_REPORT.md)
- [FINANCE_HR_AUDIT.md](../../../FINANCE_HR_AUDIT.md)
- [FINANCE_HR_COMPLETION_REPORT.md](../../../FINANCE_HR_COMPLETION_REPORT.md)
- [FRONTEND_PHASE45_REPORT.md](../../../FRONTEND_PHASE45_REPORT.md)
- [docs/database/README.md](../../database/README.md)
- `docs/qa/phase46/` and `docs/qa/phase47/` artifacts
- [package.json](../../../package.json), [vite.config.ts](../../../vite.config.ts), [src/server.ts](../../../src/server.ts), [scripts/assert-production-build.mjs](../../../scripts/assert-production-build.mjs), [playwright.config.ts](../../../playwright.config.ts)

Historical Phase 4.6 static gates (not re-run in this baseline step): `tsc` PASS, Vitest 123 files / 672 tests PASS, lint PASS.

---

## 3. Existing functionality

The platform is a TanStack Start app with public marketing pages and three authenticated portals: `/admin`, `/staff`, `/student`.

Technical app roles: `student | consultant | admin | super_admin`. Staff desks use `appRole: consultant` plus `business_role`.

### Portals and desks already present

| Actor | Primary surfaces | Status from source |
| --- | --- | --- |
| Front Desk | `/staff/front-desk`, `/staff/register`, `/staff/intake` | Implemented live-plane intake, registration, fee coordination |
| Counsellor | `/staff/dashboard`, students, appointments, applications, documents, offers, tasks, reports | Implemented CRM workspace |
| Admission | Same CRM shell plus handover / pipeline / offers-visa | Implemented |
| Accounts / Finance | `/admin/finance`, `/staff/finance` | Shared Fees & Payments workspace |
| Banking & Finance | `/admin/banking`, `/staff/banking` | Shared office ledger desk |
| HR | `/admin/hr`, `/staff/hr` | Shared directory, attendance, leave |
| Office Ops | `/admin/operations`, `/staff/operations` | Shared suppliers / inventory / POs / expenses |
| Marketing | `/admin/marketing`, `/staff/marketing` | Shared campaign workspace |
| Manager | Staff CRM + specialty modules | Permission overlay, no dedicated `/manager` tree |
| Student | `/student/*` | Implemented self-service; fee gate on live reads |
| Admin | `/admin/*` | Oversight, CMS, catalog, users, shared specialty pages |

Fees & Payments and Banking & Finance remain separate desks. Payroll, refunds, student payment gateways, GL, and FBR filing are **not in schema**. The Banking FBR tab is a status panel, not a filing integration.

Admin CRM lists (`/admin/students`, `/admin/appointments`, `/admin/applications`, `/admin/documents`) are thinner than staff workspaces. That is existing architecture, not proof that the operational workflow is missing.

---

## 4. Verified working functionality

“Verified” here means **source + historical unit coverage**, not a new live E2E pass in this step.

- Session trust: JWT Bearer required for live data; roles from `profiles` / `app_metadata`, not `user_metadata` or request body ([src/server/portal-auth.ts](../../../src/server/portal-auth.ts)).
- Portal boundary: `roleCanAccessPortal("admin", "staff")` is `false` ([src/lib/roles.ts](../../../src/lib/roles.ts)).
- Signup fee verify: Accounts / Manager / Admin, Front Desk denied, RPC `verify_signup_fee_and_activate`. Missing RPC maps to **503** with no status UPDATE fallback ([src/server/portal-intake.ts](../../../src/server/portal-intake.ts), [src/lib/signup-fee-gate.ts](../../../src/lib/signup-fee-gate.ts)).
- University verify / waive / reject: Front Desk denied; `canVerifyUniversityFeePayment`; claimed is required before verify/reject.
- Desk post requires `status = draft`; reverse requires `status = posted`; lost races return 409.
- HR leave submit blocks terminated employees; overlapping pending/approved leave is rejected in app code; decide UPDATE requires `pending`.
- Production matrix load fails closed if unavailable.
- Build assert never writes `.output/server/index.mjs`.

---

## 5. Incomplete functionality

These are existing product gaps, not invitations to add enterprise modules:

| Gap | Evidence | Phase 5 treatment |
| --- | --- | --- |
| Payroll, salary, recruitment, onboarding | HR schema is directory / attendance / leave / corrections only | Out of scope |
| Refunds, student self-pay, post-verify fee reversal, GL, FBR filing | Finance completion report and FBR status panel | Out of scope |
| Admin operational CRM | Admin students/appointments/applications/documents are view-only lists | Document; do not rebuild staff workspaces unless a confirmed defect requires it |
| Manager leaderboard UI | Server allows manager; UI lives under `/admin`, which consultant appRole cannot enter | Document; portal architecture change needs approval |
| Settings notification flags | Preferences only; documented in `ADMIN-SETTINGS-PREVIEW-LIMITATION.md` | Out of scope |
| Dual / extra registration paths | FD register, staff Quick register, leftover `portalRegisterStudent`, student sign-up, Users & Roles student account | Document; do not remove without approval |
| University obligation uniqueness | M2 table has no unique `(student_id, kind)` | Existing schema; do not add a table/column unless confirmed essential |

---

## 6. Known bugs and confirmed source defects

Confirmed from current source. Live reproduction against staging was **NOT TESTED** at baseline.

1. **University verify fail-open.** If `verify_university_fee_obligation` is treated as missing, [portalVerifyUniversityFeePayment](../../../src/server/portal-finance.ts) JWT-UPDATEs the obligation to `verified` / `waived` / `rejected`. `mapVerifyUniversityFeeRpcError` already maps missing RPC to 503, but the handler does not use that path when the regex matches.
2. **Missing-RPC regex is too broad.** [isMissingUniversityFeeVerifyRpc](../../../src/lib/university-fee-rpc.ts) matches bare `does not exist`, which can match unrelated missing objects.
3. **HR/Manager/Admin self-approve.** [canDecideLeaveRequest](../../../src/lib/hr-rules.ts) allows approve/reject when `canDecide` is true even if `isOwner` is true. HR UI shows Approve/Reject for own pending rows when `canDecideLeave` is true. Existing tests only cover owner **without** decide rights.
4. **Admin links into consultant-only `/staff/*`.** [admin/dashboard.tsx](../../../src/routes/admin/dashboard.tsx) links to `/staff/applications` and `/staff/students/$studentId`. [admin/reports.tsx](../../../src/routes/admin/reports.tsx) links to `/staff/reports`. Staff portal access is consultant-only, so admins are redirected away.
5. **Front Desk university create/claim.** Default Front Desk `fees_payments` Edit is enough for `portalCreateUniversityFeeObligation` and `portalClaimUniversityFeePayment`. Verify is denied; create/claim are not. Visibility still depends on `assertStudentVisibleDb`.
6. **University claim has no expected-status predicate.** Claim allows any status except `verified`/`waived`, including already-`claimed`, and UPDATE is not locked to the loaded status.
7. **Desk reverse insert/audit errors are unchecked.** Original row can be marked `reversed` even if the reversing insert or audit insert fails.
8. **Signup queue API still returns raw `notes`.** UI falls back to raw notes when `notesDisplay` is empty.
9. **Attendance correction** has no terminated-employee check and is not a single transaction.
10. **Digital Manager `/staff/leads` nav vs specialty allowlist** may bounce the user off Leads. Cited in source review; live click-path **NOT TESTED**.

---

## 7. Security risks

### App-layer, confirmed in source

- University verification can succeed through a table UPDATE when the RPC looks missing.
- Owner with HR decide rights can approve or reject their own leave through the app.
- Front Desk is not denied on university create/claim/export.
- `GRANT UPDATE ... TO authenticated` means remaining RLS holes are reachable from a user JWT, independent of server functions.

### Live RLS / RPC, unapplied or unconfirmed

Authored and listed **unapplied** in [docs/database/README.md](../../database/README.md):

| Migration | Intent | Apply status |
| --- | --- | --- |
| `20261224120000_hr_leave_update_restrict.sql` | Owner insert only `pending`; owner may cancel pending leave; trigger blocks self-approve | **NOT APPLIED** (unconfirmed remotely) |
| `20261224130000_finance_desk_matrix_rls.sql` | Desk RLS aligned to `banking_finance` View ≥1 / Edit ≥2 | **NOT APPLIED** |
| `20261224140000_university_fee_verify_rpc.sql` | Terminal university decisions via RPC; trigger blocks table UPDATE of terminal status | **NOT APPLIED** |
| Earlier `20261013010000` / `20261013020000` signup restrict / verify RPC | Signup UPDATE hardening and atomic verify | Listed unapplied |

Until owner apply:

- Live HR UPDATE policy still lets an owner update a pending row without forcing cancel-only.
- Finance desk SQL helpers remain hardcoded `accounts_banking_finance|manager|admin`.
- University M2 UPDATE still allows staff mutate; WITH CHECK is `can_access_student`.

Live JWT negative tests: **NOT TESTED**. `.env.e2e` is absent. Staging credentials for specialty desks are absent.

---

## 8. Database dependencies

- Target project ref documented as `gjasuvlqfofpvrqvvnyz`. Remote apply of M1–M4 remains **unconfirmed**.
- University verify RPC depends on Milestone 2 `university_fee_obligations`, `can_verify_signup_fee()`, and `write_audit_event()`.
- Finance desk matrix RLS depends on `business_module_permissions`; if that table is absent, the Phase 4.6 SQL keeps hardcoded role lists.
- HR leave restrict depends on Milestone 3 `hr_leave_requests` and HR helpers.
- Phase 5 must not apply these migrations automatically.

---

## 9. Existing tests

| Suite | Inventory |
| --- | --- |
| Vitest | 123 `*.test.ts` files under `src/` (Phase 4.6 historical run: 672/672) |
| Security / finance / HR focused | `phase46-security-regression`, `finance-hr-completion`, `hr-rules`, `m2-finance`, `finance-desk`, permission/portal guards |
| Playwright | 11 spec files under `e2e/`; Chromium project; `workers: 1` |
| Last completed counted Chromium | Phase 4.6 historical: **156 discovered / 143 passed / 1 failed / 12 skipped**. Not a current Phase 5 pass |
| Phase 4.7 Playwright | **NOT COMPLETED** |
| E2E credentials | `.env.e2e` absent. Specialty tests historically SKIPPED for missing `E2E_*` env |

---

## 10. Build and deployment blockers

| Check | Baseline result |
| --- | --- |
| Node / npm | `v22.15.0` / `10.9.2` |
| `"build"` | `vite build && node scripts/assert-production-build.mjs` |
| Vite / Nitro | Vite `8.3.8`, Nitro `3.0.260603-beta`, TanStack Start `1.168.60`, server entry `src/server.ts` |
| Rolldown override | `1.2.1` vs Vite `~1.2.18`. Unproven abort cause. Not changed |
| `.output/public` | Present, 140 files. Partial client emit |
| `.output/server` | **Absent** |
| `.output/server/index.mjs` | **Missing** |
| `.output/nitro.json` | **Absent** |
| Production smoke `/` and `/sign-in` | **NOT RUN** — no Nitro server entry |
| Linux / CI build | **NOT TESTED** in Phase 4.7; no WSL distro, Docker, or workflow |
| Vercel deploy | Not attempted. Production **NO-GO** |

Phase 4.7 proven mechanism: Windows hard-terminates Vite/Node before Nitro emit. Exact external actor remains unknown. Agent shells sit in a Windows job and can return early. A detached build also died.

---

## 11. Phase 5 work that may start after this baseline

Allowed next, in order:

1. Business workflow audit.
2. Security review, then fail-close university verify, deny leave self-approve, and fix other confirmed defects with the smallest safe change.
3. Targeted Finance, HR, and UX repairs.
4. Honest testing and build verification.
5. Final readiness report.

Out of scope unless a later owner decision changes it: new modules, payroll, refunds, gateways, GL/FBR, auth architecture changes, production migrations, commit, push, deploy.
