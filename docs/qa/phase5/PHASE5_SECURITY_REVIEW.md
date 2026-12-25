# Phase 5 Security Review

**Date:** 2026-12-24  
**Method:** Source review of auth, server gates, Phase 4.6 migrations, and Finance/HR mutation paths.  
**Live JWT / PostgREST negative tests:** **NOT TESTED**  
**Remote migration apply:** **NOT APPLIED**  
**Production SQL:** not run

A local migration file is not live RLS.

---

## Authentication and authorization

Source review, not a live session test:

- Live data-plane calls require a Bearer JWT validated with `supabase.auth.getUser`.
- App role and `business_role` come from `profiles` / `app_metadata`, not `user_metadata` or the request body.
- Cookie-only sessions without Bearer are rejected on the live path.
- Demo auth remains disabled in production.
- `requireModulePermission` bypasses only for `admin` / `super_admin`. Production matrix load fails closed if unavailable.
- Staff portal is consultant-only. Admin portal is admin/super_admin-only. Students cannot enter staff or admin.

IDOR live attempts (change another user's id in a request): **NOT TESTED**.

---

## Phase 4.6 migrations

| File | Expected behaviour | Apply | Live verify |
| --- | --- | --- | --- |
| `20261224120000_hr_leave_update_restrict.sql` | Owner insert only `pending`; owner may cancel pending leave; non-mutators cannot approve/reject | **NOT APPLIED** | **NOT TESTED** |
| `20261224130000_finance_desk_matrix_rls.sql` | Desk SELECT if `banking_finance >= 1`; mutate if `>= 2`; counsellor/student/HR defaults denied; missing matrix fails closed except admin | **NOT APPLIED** | **NOT TESTED** |
| `20261224140000_university_fee_verify_rpc.sql` | Terminal university decisions via `verify_university_fee_obligation`; table UPDATE cannot set verified/waived/rejected without the RPC flag | **NOT APPLIED** | **NOT TESTED** |

### Residual SQL notes (source only)

- After `20261224120000`, `enforce_hr_leave_update_guard` still returns early when `can_mutate_hr()` is true. An HR mutator JWT could still PostgREST-approve their own leave. App-layer self-approve denial is still required. A later owner SQL tighten would be needed to close the PostgREST path for mutators. No new migration was authored in this review.
- After `20261224130000`, `office_ops` seed View gains desk SELECT and still cannot mutate. That matches the current app View rule.
- After `20261224140000`, university claim remains a non-terminal table UPDATE. Verify fallback JWT UPDATE should then be blocked by the trigger. Until apply, M2 UPDATE remains the live control.

---

## Confirmed app-layer defects

1. University verify fail-opens to JWT UPDATE when the RPC looks missing.
2. `isMissingUniversityFeeVerifyRpc` matches bare `does not exist`.
3. `canDecideLeaveRequest` allows an owner with decide rights to approve/reject their own leave.
4. Front Desk is not denied on university create/claim.
5. University claim UPDATE has no expected-status predicate and can re-claim a `claimed` row.

Signup verify already fails closed with 503 if its RPC is missing. That path is the model for university verify.

---

## Negative tests

| Attempt | Result |
| --- | --- |
| Access another user's records by id | **NOT TESTED** live |
| Modify records without permission | **NOT TESTED** live |
| Approve personal leave via app rule | Source defect confirmed; live JWT **NOT TESTED** |
| Change finance desk state without permission | **NOT TESTED** live |
| Bypass university status restrictions | Source fail-open confirmed; live **NOT TESTED** |
| Call sensitive server functions unauthenticated | **NOT TESTED** live |
| Access protected endpoints without authentication | **NOT TESTED** live; Playwright unauth specs exist but were not re-run in this review step |

No security check is reported as passed from source review alone.

---

## Required owner apply order

Do not apply from this phase. After review, owner apply:

1. `20261224120000_hr_leave_update_restrict.sql`
2. `20261224130000_finance_desk_matrix_rls.sql`
3. `20261224140000_university_fee_verify_rpc.sql`

Then run JWT/PostgREST negatives: employee cannot self-approve; counsellor cannot read finance desk; university terminal status cannot be set by table UPDATE.
