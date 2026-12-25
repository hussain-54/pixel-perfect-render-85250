# GlobalRoots — Phase 5.1 Security Closure Report

**Date:** 2026-12-24  
**Scope:** Close outstanding database authorization gaps from Phase 5. Security-only.  
**Not done:** commit, push, merge, deploy, production SQL, staging SQL apply, service-role tests.

Evidence: [docs/qa/phase5_1/](docs/qa/phase5_1/).  
A local migration file is not live RLS. Mocked unit tests are not a real database security PASS.

Statuses used below: **PASS**, **FAIL**, **NOT TESTED**, **BLOCKED**.

---

## 1. Initial repository and database baseline

See [docs/qa/phase5_1/PHASE5_1_BASELINE.md](docs/qa/phase5_1/PHASE5_1_BASELINE.md).

At Phase 5.1 start:

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` |
| Dirty tree | 194 modified, 48 untracked, 0 staged |
| Destructive git | Not run |
| Phase 5 report | Production NO-GO; live JWT **NOT TESTED** |
| Target host | `gjasuvlqfofpvrqvvnyz.supabase.co` |
| Service role | missing |
| Staging JWTs / `.env.e2e` | missing |

Database baseline from this host:

- Anon OpenAPI: **BLOCKED** (HTTP 401, secret key required)
- `hr_leave_requests`, `hr_employees`, `university_fee_obligations`, `business_module_permissions`: tables exist
- `can_mutate_hr()`, `is_own_hr_employee()`, `can_access_hr()`: functions exist
- Finance desk tables: likely exist; anon SELECT denied
- Live policies, triggers, and `schema_migrations`: **NOT TESTED**

Repo docs previously listed the three Phase 4.6 migrations as unapplied. Live apply is no longer uniformly unconfirmed; see section 5.

---

## 2. Root cause of the HR `can_mutate_hr()` bypass

App rules already deny self-approve. Database authorization did not.

`can_mutate_hr()` is true for `is_admin()` or `business_role` in `hr_system`, `manager`, `admin`.

Milestone 3 `hr_leave_update` WITH CHECK allows any mutator update, and lets an owner rewrite their own row to any status. There is no leave UPDATE trigger in that file.

Phase 4.6 [supabase/migrations/20261224120000_hr_leave_update_restrict.sql](supabase/migrations/20261224120000_hr_leave_update_restrict.sql) tightens non-mutators, then:

```53:55:supabase/migrations/20261224120000_hr_leave_update_restrict.sql
  if public.can_mutate_hr() then
    return new;
  end if;
```

Owner cancellation was distinguished from approval only on the non-mutator path: own employee, current `pending`, next `cancelled`, leave fields unchanged. Mutators skipped that guard. INSERT also let a mutator create an already-approved own row.

Direct PostgREST UPDATE with an HR / Manager / Admin JWT could therefore self-approve or self-reject even after the Phase 4.6 file.

---

## 3. Exact changes made

Security-only. No UI redesign. No new product modules. Phase 4.6 SQL files were not rewritten.

| Area | Change |
| --- | --- |
| Baseline | [docs/qa/phase5_1/PHASE5_1_BASELINE.md](docs/qa/phase5_1/PHASE5_1_BASELINE.md) written before SQL/helper edits |
| Probe / review | [docs/qa/phase5_1/PHASE5_1_MIGRATION_REVIEW.md](docs/qa/phase5_1/PHASE5_1_MIGRATION_REVIEW.md), anon probe script and output |
| HR SQL | New forward-only [supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql](supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql) |
| Rule mirror | [src/lib/hr-leave-rls-rules.ts](src/lib/hr-leave-rls-rules.ts) now denies owner approve/reject even when `canMutateHr` is true |
| Static tests | [src/lib/phase51-security-regression.test.ts](src/lib/phase51-security-regression.test.ts) |
| Owner docs | [docs/database/README.md](docs/database/README.md), [docs/database/PHASE5_1-HR-LEAVE-OWNER-APPLY.md](docs/database/PHASE5_1-HR-LEAVE-OWNER-APPLY.md) |

Unchanged on purpose:

- [src/lib/hr-rules.ts](src/lib/hr-rules.ts)
- [src/routes/admin/hr.tsx](src/routes/admin/hr.tsx)
- [src/server/portal-finance.ts](src/server/portal-finance.ts) university verify fail-closed path
- The three Phase 4.6 migration files

---

## 4. SQL migration files added or amended

**Added, not applied:**

- `supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql`

**Not amended:**

- `20261224120000_hr_leave_update_restrict.sql`
- `20261224130000_finance_desk_matrix_rls.sql`
- `20261224140000_university_fee_verify_rpc.sql`

The new HR file:

- Recreates `hr_leave_insert` and `hr_leave_update`
- Adds BEFORE INSERT and BEFORE UPDATE guards
- Uses `auth.uid()` through `is_own_hr_employee()`
- Denies own `approved` / `rejected` for every actor, including HR mutators
- Allows own pending cancel and freezes leave fields
- Allows mutators to decide another employee's pending leave
- Denies unauthorized cross-employee updates
- Requires pending inserts with null decision fields
- Does not disable RLS, add DELETE, or grant anon
- Trigger functions use `search_path = public` and are not SECURITY DEFINER

Live effect of this file: **NOT TESTED**.

---

## 5. Migration application status for each environment

Control probe: missing RPC `phase51_definitely_missing_rpc` returned HTTP 404 / `PGRST202`.

| Environment | `20261224120000` HR 4.6 | `20261224130000` Finance 4.6 | `20261224140000` University 4.6 | `20261224150000` HR 5.1 |
| --- | --- | --- | --- | --- |
| Local repo | authored | authored | authored | authored |
| Remote `gjasuvlqfofpvrqvvnyz` | **NOT TESTED** (policies/triggers not visible to anon) | **NOT TESTED** (helper names exist from foundation; matrix body not visible) | RPC name **present** (HTTP 42501, not `PGRST202`). Trigger/policy apply **NOT TESTED** | not applied from this session; live presence **NOT TESTED** |
| Production apply from this phase | not run | not run | not run | not run |

The earlier blanket statement “Phase 4.6 SQL is NOT APPLIED” is no longer accurate for the university RPC name. Full university migration apply remains unconfirmed.

---

## 6. RLS and trigger authorization analysis

### HR

Until `20261224150000` is applied and verified, live self-decision denial is **NOT TESTED**.

Authored intended chain after apply:

1. RLS USING limits UPDATE to mutators, or owners of a pending row.
2. RLS WITH CHECK refuses an own row whose NEW status is `approved` or `rejected`.
3. UPDATE trigger denies self-approve/self-reject even when `can_mutate_hr()` is true.
4. Owner path may only cancel pending leave and may not rewrite leave fields.
5. Non-owner path requires `can_mutate_hr()` and a pending row.
6. INSERT trigger requires pending + null decision fields.

App decide still uses the user JWT client. After apply, a mutator PostgREST self-approve should fail at the database even if the UI is bypassed.

Residual source mismatch, not closed in this phase: app decide uses matrix `hr_attendance >= 3`; SQL mutate remains role-hardcoded. That is stricter in the app, not a self-approve hole.

### Finance desk

Source review of `20261224130000`:

- SELECT if admin or `banking_finance >= 1`
- INSERT/UPDATE if `>= 2`
- Front Desk default `0` denied
- `office_ops` View can SELECT and cannot mutate
- No authenticated-wide policy; no DELETE grant

Read and mutate are distinct. Create / post / reverse are not distinct at RLS. Live matrix alignment: **NOT TESTED**.

### University fees

Source review of `20261224140000`:

- Terminal status requires RPC flag and `can_verify_signup_fee()`
- RPC authorizes, locks the row, checks expected status, and writes audit
- App verify has no JWT UPDATE fallback

Live terminal UPDATE denial: **NOT TESTED**. RPC name presence is not trigger proof.

---

## 7. Real JWT test results

Full matrix: [docs/qa/phase5_1/jwt-security-matrix.md](docs/qa/phase5_1/jwt-security-matrix.md).

All required HR JWT cases are **BLOCKED**. No staging user JWT was available. No token values were recorded. Service-role was not used.

| Case | Status |
| --- | --- |
| Employee update own pending leave | BLOCKED |
| Employee self-approve | BLOCKED |
| Employee self-reject | BLOCKED |
| HR mutator self-approve | BLOCKED |
| HR mutator self-reject | BLOCKED |
| HR mutator approve another employee | BLOCKED |
| HR mutator reject another employee | BLOCKED |
| Unauthorized cross-employee update | BLOCKED |
| Owner cancel own pending leave | BLOCKED |
| Admin / Manager self-approve | BLOCKED |

---

## 8. Finance and university fee security results

| Case | Status |
| --- | --- |
| Front Desk finance desk SELECT | BLOCKED |
| Front Desk finance-only mutations | BLOCKED |
| Accounts authorized desk operations | BLOCKED |
| Unauthorized post / reverse | BLOCKED |
| Audit failure during reversal | BLOCKED live. App source throws on reversing-row or audit insert failure. |
| Authorized university verify RPC | BLOCKED |
| Unauthorized university RPC | BLOCKED |
| Direct PostgREST terminal status change | BLOCKED |
| Invalid / duplicate university transition | BLOCKED |
| Concurrent claim / verify | BLOCKED |
| Missing RPC fail-closed | BLOCKED live. Source maps missing RPC to 503 and has no JWT UPDATE fallback. Anon probe found the RPC name present, so missing-RPC may no longer be the live path. |

Finance source matrix review is complete. Live finance RLS: **NOT TESTED**.

---

## 9. Regression test results

See [docs/qa/phase5_1/static-gates.txt](docs/qa/phase5_1/static-gates.txt).

| Gate | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npm run lint` | exit 0 |
| `npm test` | 125 files, 684/684, exit 0 |
| Targeted HR / finance / university / Phase 4.6–5.1 tests | pass |

These are regression results, not live security PASS.

Phase 5 app fixes still present in source:

- HR Approve/Reject hidden on own pending leave
- Front Desk university create/claim/export denied in server functions
- University verify fail-closed; no `fallbackRow`
- Finance reverse throws if reversing insert or audit insert fails
- Admin dashboard/reports do not link to `/staff/*`
- Digital Manager `/staff/leads` remains allowed when marketing View is granted

Live UI re-verification of those screens: **NOT TESTED** in this phase.

---

## 10. Remaining risks and blockers

1. Real staging JWT negatives are **BLOCKED**. This alone prevents SECURITY-CLOSED.
2. `20261224150000` is authored and unapplied from this session. Live HR self-approve denial is **NOT TESTED**.
3. University RPC name is present remotely, but trigger/policy apply is **NOT TESTED**. Direct terminal UPDATE may still be open if only the function was created.
4. Finance `20261224130000` apply is **NOT TESTED**. Until confirmed, live desk helpers may still be the hardcoded foundation roles.
5. Finance post/reverse remain the same RLS UPDATE privilege. Reverse is not one database transaction.
6. `can_mutate_hr()` remains callable by anon on this project and returns `false`. That is not a self-approve proof, but EXECUTE for `public`/`anon` should be reviewed by the owner.
7. App HR decide matrix and SQL `can_mutate_hr()` roles are not identical.
8. Production Nitro / Playwright gates from Phase 5 were out of scope and remain unresolved.

No unexplained source bypass was left unaddressed in the authored HR SQL. Live confirmation is missing.

---

## 11. Exact staging execution instructions

Do not apply from this session. Owner steps:

1. Confirm Dashboard project ref `gjasuvlqfofpvrqvvnyz`.
2. Run the read-only preflight in [docs/database/PHASE5_1-HR-LEAVE-OWNER-APPLY.md](docs/database/PHASE5_1-HR-LEAVE-OWNER-APPLY.md).
3. On disposable staging, apply only missing objects, in this order:
   1. `20261224120000_hr_leave_update_restrict.sql` if the Phase 4.6 leave policies/trigger are absent
   2. `20261224130000_finance_desk_matrix_rls.sql` if helper bodies are still the foundation roles
   3. `20261224140000_university_fee_verify_rpc.sql` if the RPC or terminal trigger is absent; if the RPC already exists, inspect `pg_get_functiondef` first
   4. `20261224150000_hr_leave_deny_self_decision.sql`
4. Reload PostgREST schema if needed.
5. Provide disposable staging credentials for employee, HR, Manager, Admin, Front Desk, Accounts, and counsellor.
6. Run the JWT/PostgREST matrix in [docs/qa/phase5_1/jwt-security-matrix.md](docs/qa/phase5_1/jwt-security-matrix.md) against disposable rows. Record HTTP status and whether the row changed. Do not use service-role. Do not paste full tokens.
7. Do not apply production SQL until staging negatives pass.

Rollback of the HR 5.1 file is a later forward migration restoring previous policy/trigger text. Do not disable RLS.

---

## 12. Final security readiness decision

**SECURITY CLOSURE: NO-GO**

Required closure conditions:

| Condition | Status |
| --- | --- |
| HR self-approval denied at database level for every relevant actor | NOT TESTED live. SQL authored only. |
| Legitimate owner cancellation still works | NOT TESTED live |
| Finance RLS matches the existing role matrix | NOT TESTED live |
| University fee terminal-state changes protected | NOT TESTED live |
| Real staging JWT negative tests pass | BLOCKED |
| No unexplained authorization bypass remains | NOT TESTED live |
| Regression tests pass | Source/static PASS |
| Migration status documented accurately | Documented; live apply still incomplete |

The HR source bypass is closed in authored SQL and in the pure rule mirror. That is not live database evidence.

Git after this phase: `main` at `69f6ced`, dirty tree preserved, 0 staged. No commit, push, merge, or deploy.
