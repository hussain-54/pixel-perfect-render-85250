# Phase 5.1.2 Staging Readiness Report

**Date:** 2026-12-24  
**Scope:** Prepare owner-operated staging verification. No SQL apply. No JWT tests.  
**Not done:** commit, push, merge, deploy, migration apply, production access, service-role tests.

This phase is preparation only. It does not close database security.

**STAGING SECURITY VERIFICATION: BLOCKED**

Statuses used below: **PASS**, **FAIL**, **NOT TESTED**, **BLOCKED**.

---

## 1. Repository baseline

| Item | Evidence |
| --- | --- |
| Branch | `main` tracking `origin/main` at `69f6ced` |
| Dirty tree at start | 194 modified, 52 untracked, 0 staged, 246 short-status lines |
| Destructive git | Not run. No reset, stash, clean, commit, or push |
| Application code | Unchanged in this phase |
| New artifacts | `docs/qa/phase5_1_2/*` only |

Existing Phase 4.6 / 5 / 5.1 files were preserved, including the four reviewed migrations.

---

## 2. Migration review findings

Source review only. A function name on a remote host is not apply proof.

### Execution order

Required order on a confirmed staging database:

1. Dependencies already live: Milestone 1–3, finance desk foundation, `business_module_permissions`, `write_audit_event`
2. `20261224120000_hr_leave_update_restrict.sql` if Phase 4.6 leave objects are absent
3. `20261224130000_finance_desk_matrix_rls.sql` if helper bodies are still hardcoded
4. `20261224140000_university_fee_verify_rpc.sql` if the RPC **or** terminal trigger is absent
5. `20261224150000_hr_leave_deny_self_decision.sql` last

Do **not** apply `20261224120000` after `20261224150000`. The 4.6 file recreates `enforce_hr_leave_update_guard` with the mutator early return and would reopen HR self-approve.

### `20261224120000_hr_leave_update_restrict.sql`

| Topic | Finding |
| --- | --- |
| Dependencies | Milestone 3 `can_mutate_hr()`, `is_own_hr_employee()`, `hr_leave_requests` |
| Employee self-approve / self-reject | Blocked for non-mutators if applied |
| HR mutator self-approve / self-reject | Still allowed. Trigger returns early when `can_mutate_hr()` is true |
| Owner cancel | Allowed for non-mutators; fields frozen |
| HR decide another employee | Allowed, with no pending-only trigger for mutators |
| INSERT already-approved leave | Mutator INSERT is unrestricted |
| SECURITY DEFINER | Trigger function is DEFINER, `search_path = public` |
| Grants | Trigger EXECUTE revoked from `public` and `anon`. No table GRANT changes |

This file is necessary historical hardening and is insufficient for Phase 5.1.

### `20261224150000_hr_leave_deny_self_decision.sql`

| Topic | Finding |
| --- | --- |
| Dependencies | Milestone 3 helpers. Safe whether or not `20261224120000` was applied |
| Self-approve / self-reject | Denied for every actor, including HR, Manager, and Admin, via WITH CHECK and trigger |
| Owner cancel | Own pending → `cancelled` allowed; leave fields frozen |
| HR decide another employee | Allowed only from `pending` to `approved` / `rejected` / `cancelled` |
| INSERT | All inserts must be `pending` with null decision fields |
| Identity | `auth.uid()` via `is_own_hr_employee()`. Client role names ignored |
| SECURITY DEFINER | Trigger functions are INVOKER with `search_path = public`. Helpers remain existing DEFINER readers |
| Grants | Trigger EXECUTE revoked from `public` and `anon`. No DELETE grant added |

Source review: the authored 5.1 SQL matches the required HR matrix. Live enforcement: **NOT TESTED**.

Residual: `can_mutate_hr()` remains role-hardcoded, while the app decide gate uses matrix `hr_attendance >= 3`. That is not a self-approve hole.

### `20261224130000_finance_desk_matrix_rls.sql`

| Topic | Finding |
| --- | --- |
| Dependencies | Foundation policies already call `can_view_finance_desk()` / `can_mutate_finance_desk()` |
| What changes | Helper bodies only. Policies are not recreated |
| Read vs mutate | View `banking_finance >= 1`; mutate `>= 2`. Missing matrix row fails closed except `is_admin()` |
| Front Desk | Default matrix `0` denied |
| `office_ops` | Default View `1` can SELECT and cannot mutate |
| Post / reverse | Both are UPDATEs under `can_mutate_finance_desk()`. RLS does not distinguish create, post, or reverse |
| Audit | Foundation grants audit INSERT to mutate-capable users. No trigger requires an audit row for post or reverse |
| App reverse | Throws if reversing insert or audit insert fails. Those writes are not one DB transaction |
| App post | Inserts `entry.post` audit and does not throw if that audit insert fails |
| SECURITY DEFINER | Helpers DEFINER, `search_path = public` |
| Grants | EXECUTE revoked from `public`/`anon`, granted to `authenticated`. No `service_role` grant in this file |

Direct PostgREST mutate remains possible for any JWT that passes `can_mutate_finance_desk()`, including posted-row edits.

### `20261224140000_university_fee_verify_rpc.sql`

| Topic | Finding |
| --- | --- |
| Dependencies | Milestone 2 table, `can_verify_signup_fee()`, `write_audit_event()` |
| Terminal UPDATE | Status change to `verified` / `waived` / `rejected` requires GUC `globalroots.university_fee_verify = rpc` and `can_verify_signup_fee()` |
| RPC | DEFINER, `search_path = public`, `auth.uid()` required, role check, `FOR UPDATE`, expected-status lock, audit write |
| Duplicate verify | `verified` / `waived` rejected as already finalized |
| Invalid transition | verify/reject require `claimed`; waive allows `due` / `claimed` / `rejected` |
| Concurrency | Row lock plus expected status |
| Claim | Remains a non-terminal table UPDATE |
| Grants | RPC EXECUTE revoked from `public`/`anon`, granted to `authenticated`. Authorization is inside the function |
| Residual | Verifier WITH CHECK is unrestricted. Trigger is the terminal-state gate. If the RPC exists but the trigger does not, direct terminal UPDATE may still succeed |
| Missing RPC | App maps missing RPC to 503 and has no JWT UPDATE fallback |

Phase 5.1 anon history found the RPC **name** present on `gjasuvlqfofpvrqvvnyz`. That is not trigger proof, and that host is not confirmed disposable staging.

### Grants summary from source

| Object | public | anon | authenticated | service_role in these four files |
| --- | --- | --- | --- | --- |
| HR leave table | unchanged Milestone 3 `authenticated` SELECT/INSERT/UPDATE | not granted in authored SQL | granted | not mentioned |
| Finance desk tables | revoked in foundation | revoked | SELECT/INSERT/UPDATE entries; SELECT/INSERT audits | not mentioned |
| Finance helpers | revoked in 4.6 | revoked | EXECUTE granted | not mentioned |
| University RPC | revoked | revoked | EXECUTE granted | not mentioned |
| 5.1 leave triggers | revoked | revoked | not granted as RPC | not mentioned |

Live grants: **NOT TESTED**. Supabase `service_role` bypasses RLS; it must not be used for these authorization tests.

---

## 3. Read-only preflight SQL

Created: [STAGING_READ_ONLY_PREFLIGHT.sql](./STAGING_READ_ONLY_PREFLIGHT.sql)

It inspects identity, tables/columns, RLS flags, policies, triggers, function definitions, SECURITY DEFINER / `search_path`, grants, finance helpers, university RPC/trigger, and migration history when present.

The file was not executed. Preflight status: **BLOCKED** until the owner confirms disposable staging.

---

## 4. JWT test plan

Created: [STAGING_JWT_TEST_PLAN.md](./STAGING_JWT_TEST_PLAN.md)

It covers the required HR, Finance, and university cases with method, endpoint, body, expected HTTP, expected DB state, and cleanup. No tokens or secrets are included.

JWT execution status: **BLOCKED**. Staging role credentials are missing, and the current host is not positively identified as disposable staging.

---

## 5. Environment identification limitations

| Check | Result |
| --- | --- |
| Local `.env` host | `gjasuvlqfofpvrqvvnyz.supabase.co` |
| Separate staging project ref in repo | none found |
| Historical docs | treat `gjasuvlqfofpvrqvvnyz` as the target project; they do not prove disposable staging |
| Staging JWTs / `.env.e2e` | missing |
| Service role | missing, and must not be used for authz tests |
| Remote SQL this phase | not run |
| Production data | not accessed |

Because disposable staging cannot be positively identified, this phase stopped before any remote verification. Environment gate: **BLOCKED**.

---

## 6. Static regression results

See [static-gates.txt](./static-gates.txt).

| Command | Exit | Counts |
| --- | --- | --- |
| `npx tsc --noEmit` | 0 | — |
| `npm run lint` | 0 | — |
| `npm test` | 0 | 125 files, 684/684 tests |

These are regression results, not live security PASS.

---

## 7. Exact owner actions needed

1. Identify a disposable staging Supabase project that is not production. Record the Dashboard ref. If that cannot be done, stop.
2. Run [STAGING_READ_ONLY_PREFLIGHT.sql](./STAGING_READ_ONLY_PREFLIGHT.sql) one section at a time. Share redacted catalog results only.
3. Apply only missing reviewed migrations, in the order in section 2. Never apply `20261224120000` after `20261224150000`.
4. Re-run preflight fingerprints:
   - leave update guard must deny self-decision and must not early-return on `can_mutate_hr()`
   - finance helpers must read `banking_finance`
   - university trigger must require the RPC flag
5. Create disposable role users and fixtures listed in the JWT plan.
6. Execute [STAGING_JWT_TEST_PLAN.md](./STAGING_JWT_TEST_PLAN.md) with user JWTs only.
7. Record PASS / FAIL / NOT TESTED / BLOCKED per case, with HTTP status and whether the row changed.
8. Do not apply production SQL. Do not use service-role for authorization tests.

---

## 8. Status per item

| Item | Status |
| --- | --- |
| Repository preserved | PASS |
| Four migrations reviewed in source | PASS |
| Read-only preflight SQL authored | PASS |
| Read-only preflight executed on staging | BLOCKED |
| JWT test plan authored | PASS |
| Environment positively identified as disposable staging | BLOCKED |
| Staging SQL applied | NOT TESTED |
| Real JWT HR tests | BLOCKED |
| Real JWT Finance tests | BLOCKED |
| Real JWT university tests | BLOCKED |
| `npx tsc --noEmit` | PASS |
| `npm run lint` | PASS |
| `npm test` | PASS |
| Database security closure | NOT TESTED |

**STAGING SECURITY VERIFICATION: BLOCKED**

Owner confirmation of disposable staging, migration apply, and real JWT evidence are all still required.
