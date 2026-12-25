# Phase 5.1 Migration and Apply Review

**Date:** 2026-12-24  
**Method:** Source review of the three Phase 4.6 migrations plus read-only anon PostgREST probes.  
**Not done:** Dashboard SQL, service-role inspection, migration apply, JWT mutation tests.

Probe output: [anon-probe.txt](./anon-probe.txt). Script: [probe-anon-readonly.mjs](./probe-anon-readonly.mjs).

A local migration file is not live RLS. HTTP 200 or 42501 is not policy proof.

---

## 1. Target environment

| Item | Result |
| --- | --- |
| Host | `gjasuvlqfofpvrqvvnyz.supabase.co` |
| Probe role | anon / publishable key only |
| Service role | missing, not used |
| Staging JWTs | missing |
| OpenAPI `/rest/v1/` | HTTP 401, secret key required |

---

## 2. Read-only anon probes

Control: missing RPC `phase51_definitely_missing_rpc` returned **HTTP 404 / PGRST202**.

| Resource | HTTP | Interpretation |
| --- | --- | --- |
| `hr_leave_requests` | 200 `[]` | Table exists. Empty anon result is not RLS proof. |
| `hr_employees` | 200 `[]` | Table exists. |
| `finance_desk_entries` | 401 `42501` | Relation likely exists; anon lacks SELECT. |
| `finance_desk_audits` | 401 `42501` | Relation likely exists; anon lacks SELECT. |
| `university_fee_obligations` | 200 `[]` | Table exists. |
| `business_module_permissions` | 200 `[]` | Table exists. |
| RPC `can_mutate_hr` | 200 `false` | Function exists and is callable by anon on this project. |
| RPC `is_own_hr_employee` | 200 `false` | Function exists. |
| RPC `can_access_hr` | 200 `false` | Function exists. |
| RPC `can_view_finance_desk` | 401 `42501` | Function name exists; anon lacks EXECUTE. Does **not** prove the Phase 4.6 matrix rewrite. Foundation already created this helper. |
| RPC `can_mutate_finance_desk` | 401 `42501` | Same as above. |
| RPC `verify_university_fee_obligation` | 401 `42501` | Function name exists; anon lacks EXECUTE. Missing functions return PGRST202, so this RPC is present on the remote project. Trigger/policy apply is still unconfirmed. |

### Apply status from this host

| Migration | Repo docs | Live evidence |
| --- | --- | --- |
| `20261224120000_hr_leave_update_restrict.sql` | authored / unapplied | **Unconfirmed.** Anon cannot read policies or triggers. |
| `20261224130000_finance_desk_matrix_rls.sql` | authored / unapplied | **Unconfirmed.** Helper names exist from foundation; matrix body not visible. |
| `20261224140000_university_fee_verify_rpc.sql` | authored / unapplied | **Partially contradicted.** RPC name is present (42501, not PGRST202). Full apply of trigger + policies remains **unconfirmed**. |

Because apply cannot be proven absent, the three Phase 4.6 files are **not rewritten**.

---

## 3. Migration A — HR leave

File: `supabase/migrations/20261224120000_hr_leave_update_restrict.sql`

Source findings:

- Non-mutator self-approve is blocked in WITH CHECK and in the trigger, **if applied**.
- Trigger returns early when `can_mutate_hr()` is true.
- After that apply, HR / Manager / Admin can still PostgREST-approve their own leave.
- INSERT still lets `can_mutate_hr()` insert decided own leave.
- Owner cancel is preserved only on the non-mutator path.

This file is incomplete for Phase 5.1. Closure requires a new forward-only migration.

---

## 4. Migration B — Finance desk RLS

File: `supabase/migrations/20261224130000_finance_desk_matrix_rls.sql`

Source findings:

- Replaces `can_view_finance_desk()` / `can_mutate_finance_desk()` only.
- Existing foundation policies already call those helpers.
- View: admin or `banking_finance >= 1`. Mutate: `>= 2`.
- Front Desk default matrix is `0` and is denied.
- `office_ops` default View `1` can SELECT and cannot mutate.
- Missing matrix fails closed except admin.
- No anon grant. No `authenticated`-wide USING true policy.
- Read vs mutate are distinct. Create / post / reverse are **not** distinct at RLS; all mutate-capable UPDATEs share `can_mutate_finance_desk()`.
- App reverse throws if reversing insert or audit insert fails. Those writes are not one DB transaction.

No Phase 5.1 finance SQL is added. Residual post/reverse distinction stays documented.

---

## 5. Migration C — University fee verification

File: `supabase/migrations/20261224140000_university_fee_verify_rpc.sql`

Source findings:

- Terminal status change requires RPC flag and `can_verify_signup_fee()`.
- RPC checks `auth.uid()`, role helper, expected status, `FOR UPDATE`, and writes audit.
- Duplicate verify of `verified` / `waived` is rejected as already finalized.
- App verify is fail-closed and has no JWT UPDATE fallback.
- Claim remains a non-terminal table UPDATE.
- Live RPC name presence does **not** prove the UPDATE trigger is installed.

No JWT UPDATE fallback will be reintroduced.

---

## 6. Decision

1. Do not amend the three Phase 4.6 files.
2. Author `20261224150000_hr_leave_deny_self_decision.sql`.
3. Do not apply SQL from this session.
4. Owner must inspect live policies/triggers in Dashboard SQL Editor before apply.
5. Live JWT tests remain **BLOCKED** without staging credentials.
