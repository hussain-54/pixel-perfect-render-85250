# Phase 5.1 Baseline — Security Closure and Database Verification

**Date:** 2026-12-24  
**Scope:** Protect and inspect the current GlobalRoots working tree before any Phase 5.1 SQL or helper change.  
**Not done in this step:** SQL authoring, helper/test edits, remote SQL apply, JWT mutation tests, commit, push, deploy.

Local migration files are **not** live RLS. Live JWT / PostgREST behaviour was **NOT TESTED** during this baseline.

---

## 1. Repository protection

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` (`feat: implement public website audit improvements`) |
| Other local branch | `feat/global-roots-portal-workflows` exists and was not checked out |
| Dirty tree | **194** modified, **48** untracked status entries, **0** staged (**242** short-status lines) |
| Destructive git | Not run. No `reset`, `clean`, stash, commit, or push |
| Phase 4.6 / 5 work | Preserved, including the three unapplied Phase 4.6 SQL files and Phase 5 app fixes |

Untracked entries include Phase 4.6/4.7/5 reports, `docs/qa/`, `e2e/`, Playwright config, assert script, Phase 4.6 helper modules, and the three Phase 4.6 migrations.

Phase 5.1 artifacts did **not** exist at baseline start:

- `docs/qa/phase5_1/` absent
- `supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql` absent

---

## 2. Documents and files reviewed

- [PHASE5_COMPLETION_AND_RELEASE_READINESS_REPORT.md](../../../PHASE5_COMPLETION_AND_RELEASE_READINESS_REPORT.md)
- [docs/qa/phase5/PHASE5_SECURITY_REVIEW.md](../phase5/PHASE5_SECURITY_REVIEW.md)
- [docs/qa/phase5/PHASE5_BASELINE_AUDIT.md](../phase5/PHASE5_BASELINE_AUDIT.md)
- [docs/database/README.md](../../database/README.md)
- [docs/database/REMOTE-STATUS-PROBE-2026-10-13.md](../../database/REMOTE-STATUS-PROBE-2026-10-13.md)
- [docs/database/MILESTONE3-HR-OWNER-APPLY.md](../../database/MILESTONE3-HR-OWNER-APPLY.md)
- [docs/testing/STAGING-TEST-ACCOUNTS.md](../../testing/STAGING-TEST-ACCOUNTS.md)
- [supabase/migrations/20261012041000_milestone3_hr_leave_corrections.sql](../../../supabase/migrations/20261012041000_milestone3_hr_leave_corrections.sql)
- [supabase/migrations/20261012040000_milestone3_hr_attendance.sql](../../../supabase/migrations/20261012040000_milestone3_hr_attendance.sql)
- [supabase/migrations/20261224120000_hr_leave_update_restrict.sql](../../../supabase/migrations/20261224120000_hr_leave_update_restrict.sql)
- [supabase/migrations/20261224130000_finance_desk_matrix_rls.sql](../../../supabase/migrations/20261224130000_finance_desk_matrix_rls.sql)
- [supabase/migrations/20261224140000_university_fee_verify_rpc.sql](../../../supabase/migrations/20261224140000_university_fee_verify_rpc.sql)
- [supabase/migrations/20261108160000_finance_desk_foundation.sql](../../../supabase/migrations/20261108160000_finance_desk_foundation.sql)
- [supabase/migrations/20261012030000_milestone2_university_finance.sql](../../../supabase/migrations/20261012030000_milestone2_university_finance.sql)
- [src/lib/hr-rules.ts](../../../src/lib/hr-rules.ts)
- [src/lib/hr-leave-rls-rules.ts](../../../src/lib/hr-leave-rls-rules.ts)
- [src/server/portal-hr.ts](../../../src/server/portal-hr.ts)
- [src/routes/admin/hr.tsx](../../../src/routes/admin/hr.tsx)
- [src/server/portal-finance.ts](../../../src/server/portal-finance.ts)
- [src/server/portal-finance-desk.ts](../../../src/server/portal-finance-desk.ts)
- [src/lib/university-fee-rpc.ts](../../../src/lib/university-fee-rpc.ts)

---

## 3. Environment presence (no secret values)

Target host from `.env`: `gjasuvlqfofpvrqvvnyz.supabase.co`

| Key | Presence |
| --- | --- |
| `VITE_SUPABASE_URL` | present |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | present |
| `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY` | missing |
| All `STAGING_*` JWT keys | missing |
| All `STAGING_*` email/password keys | missing |
| `.env.e2e` | absent |

Service-role will not be used. Real JWT negatives cannot run from this host until the owner provides disposable staging credentials.

---

## 4. Migration apply status

Repo docs list the three Phase 4.6 files as **authored, not applied**. This baseline cannot confirm live schema, policies, triggers, or `schema_migrations` because:

- No service-role key
- No Dashboard SQL session
- Anon OpenAPI previously returned 401 on this project

**Apply status for every environment:** unconfirmed from live inspection. Documented repo status remains **NOT APPLIED**. A local file is not live enforcement.

The three Phase 4.6 files will **not** be rewritten. Apply is unconfirmed, so a silent amend would risk changing an already-applied migration.

---

## 5. HR authorization chain (source only)

### Helpers

`can_mutate_hr()` from Milestone 3:

- `is_admin()` **or**
- `current_business_role()` in `hr_system`, `manager`, `admin`

`is_own_hr_employee(employee_id)` matches `hr_employees.profile_id = auth.uid()`.

`can_access_hr()` uses the same role set as `can_mutate_hr()` for SELECT of other employees.

App decide rights are **not** identical: [src/server/portal-hr.ts](../../../src/server/portal-hr.ts) uses matrix `hr_attendance >= 3`, or admin/super_admin. Database mutate is role-hardcoded. Phase 5.1 does not realign that matrix; it closes self-decision.

### Live Milestone 3 policies (expected until a later migration is applied)

- SELECT: `can_access_hr()` or own employee
- INSERT: `can_mutate_hr()` or own employee, any status
- UPDATE USING: `can_mutate_hr()` or own pending
- UPDATE WITH CHECK: `can_mutate_hr()` or own employee, any status
- Grants: `select, insert, update` to `authenticated`. No DELETE grant in that file.
- No leave UPDATE trigger in Milestone 3

Owner cancellation is not distinguished from approval on the live Milestone 3 path. An owner JWT can PostgREST-set `approved` / `rejected`.

### Phase 4.6 `20261224120000` (authored, apply unconfirmed)

- Tightens non-mutator INSERT to pending + null decision fields
- Tightens non-mutator UPDATE WITH CHECK to `pending` or `cancelled`
- Adds `enforce_hr_leave_update_guard` BEFORE UPDATE
- Trigger **returns early when `can_mutate_hr()` is true**

That early return is the residual Phase 5 blocker. After 4.6 apply, an HR / Manager / Admin JWT can still PostgREST-approve or reject their own leave.

Owner cancel is currently distinguished only for non-mutators: own employee, current `pending`, next `cancelled`, leave fields unchanged.

INSERT remains a second bypass: `can_mutate_hr()` may insert an already-approved own row.

### Application layer (already tightened in Phase 5)

- [src/lib/hr-rules.ts](../../../src/lib/hr-rules.ts) `canDecideLeaveRequest`: owner approve/reject denied even when `canDecide` is true; owner cancel still allowed
- [src/routes/admin/hr.tsx](../../../src/routes/admin/hr.tsx): Approve/Reject hidden when `isOwnLeave`
- App submit always inserts `status: "pending"`
- App decide UPDATE is JWT-scoped to the user client, not service-role

A hidden button is not database authorization.

### Pure mirror at baseline

[src/lib/hr-leave-rls-rules.ts](../../../src/lib/hr-leave-rls-rules.ts) still encodes the 4.6 hole:

```ts
if (input.canMutateHr) return true;
```

---

## 6. Finance desk chain (source only)

Foundation policies call `can_view_finance_desk()` / `can_mutate_finance_desk()`. Grants are `select, insert, update` on entries and `select, insert` on audits. No DELETE. RLS is enabled.

Phase 4.6 `20261224130000` replaces the two helpers only. After apply:

- SELECT: `is_admin()` or `banking_finance >= 1`
- INSERT/UPDATE: `>= 2`
- Front Desk default matrix `banking_finance = 0` denied
- `office_ops` default View `1` can SELECT and cannot mutate
- Missing matrix table falls back to `accounts_banking_finance` / `manager` / `admin`
- Missing matrix row fails closed except admin

App desk gates: consultant/admin, Front Desk denied, `banking_finance` View 1 / mutate via module permission.

Residual: post and reverse are both table UPDATEs. RLS does not distinguish create / post / reverse. App reverse now throws if the reversing insert or audit insert fails, but those three writes are not one database transaction.

---

## 7. University fee chain (source only)

Milestone 2 UPDATE WITH CHECK is `can_access_student(student_id)` and does not block terminal status.

Phase 4.6 `20261224140000`:

- Terminal `verified` / `waived` / `rejected` requires transaction flag `globalroots.university_fee_verify = rpc` and `can_verify_signup_fee()`
- RPC `verify_university_fee_obligation` is SECURITY DEFINER, `search_path = public`, `auth.uid()` required, `FOR UPDATE`, expected-status lock, audit via `write_audit_event`
- EXECUTE revoked from public/anon; granted to authenticated
- Claim remains a non-terminal table UPDATE

App verify in [src/server/portal-finance.ts](../../../src/server/portal-finance.ts) calls the RPC and maps every RPC error. There is no JWT UPDATE fallback. Missing RPC maps to **503**. Front Desk create/claim/export are denied in the server handler.

Until owner apply, live university terminal protection remains the weaker Milestone 2 policy.

---

## 8. Phase 5 app fixes present at baseline

Source inspection only, not a live UI re-test:

- HR self-approve buttons hidden on own pending leave
- Front Desk university create/claim denied in server functions
- University verify fail-closed; no `fallbackRow`
- Finance reverse throws on reversing-row or audit insert failure
- Admin dashboard links `/admin/students` and `/admin/applications`, not `/staff/*`
- Digital Manager `/staff/leads` allowlist remains in `specialty-desk-access.ts`

---

## 9. Intended Phase 5.1 change after this baseline

Do not rewrite the three Phase 4.6 files.

Author a new forward-only migration:

`supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql`

That file must deny self-approve and self-reject for every actor, including HR mutators, while preserving own pending cancel and HR processing of other employees.

Do not apply SQL from this session. Do not claim live security PASS from unit tests.
