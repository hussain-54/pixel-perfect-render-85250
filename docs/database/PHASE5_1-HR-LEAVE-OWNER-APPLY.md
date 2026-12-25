# Phase 5.1 — HR leave self-decision owner apply

**Project ref:** `gjasuvlqfofpvrqvvnyz`  
**Do not apply from an agent session.** Confirm the Dashboard project picker before any SQL.  
**Do not apply to production until staging JWT negatives pass.**

Local files are not live RLS. A 2026-12-24 anon probe found `verify_university_fee_obligation` present (HTTP 42501, not PGRST202). That does **not** prove the university UPDATE trigger or the other Phase 4.6 files are applied.

## Preflight (read-only)

Run in SQL Editor on the confirmed project:

```sql
select to_regclass('public.hr_leave_requests') is not null as has_leave;
select to_regprocedure('public.can_mutate_hr()') is not null as has_can_mutate_hr;
select to_regprocedure('public.is_own_hr_employee(uuid)') is not null as has_own_employee;
select polname, pg_get_expr(polqual, polrelid) as using_expr, pg_get_expr(polwithcheck, polrelid) as check_expr
from pg_policy
where polrelid = 'public.hr_leave_requests'::regclass
order by polname;
select tgname, pg_get_functiondef(tgfoid) as def
from pg_trigger
where tgrelid = 'public.hr_leave_requests'::regclass
  and not tgisinternal
order by tgname;
select proname, prosecdef, proconfig
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in (
    'can_mutate_hr',
    'is_own_hr_employee',
    'enforce_hr_leave_update_guard',
    'enforce_hr_leave_insert_guard',
    'can_view_finance_desk',
    'can_mutate_finance_desk',
    'verify_university_fee_obligation',
    'enforce_university_fee_update_guard'
  )
order by proname;
```

Record whether `enforce_hr_leave_update_guard` still contains `if public.can_mutate_hr() then return new`.

## Staging apply order

Apply only after review, and only on disposable staging first:

1. `supabase/migrations/20261224120000_hr_leave_update_restrict.sql` **only if** the Phase 4.6 leave trigger/policies are absent.
2. `supabase/migrations/20261224130000_finance_desk_matrix_rls.sql` **only if** the helper bodies still use the hardcoded foundation roles.
3. `supabase/migrations/20261224140000_university_fee_verify_rpc.sql` **only if** the verify RPC or terminal-status trigger is absent. If the RPC already exists, inspect `pg_get_functiondef` before re-running.
4. `supabase/migrations/20261224150000_hr_leave_deny_self_decision.sql` — required for Phase 5.1 self-decision closure.

Do not rewrite already-applied migration files. If a Phase 4.6 object is already live, skip that file and continue.

If PostgREST still shows the old function after apply:

```sql
notify pgrst, 'reload schema';
```

## Post-apply read-only verify

```sql
select pg_get_functiondef('public.enforce_hr_leave_update_guard()'::regprocedure);
-- must deny own approved/rejected for every actor
-- must not return early solely because can_mutate_hr() is true

select polname, pg_get_expr(polwithcheck, polrelid)
from pg_policy
where polrelid = 'public.hr_leave_requests'::regclass
  and polname in ('hr_leave_insert', 'hr_leave_update');
```

## JWT / PostgREST negatives (staging only)

Use real role JWTs. Never use the service-role key. Never paste full tokens into reports.

Required HR cases:

- Employee cancel own pending leave → allow
- Employee approve own leave → deny; row unchanged
- Employee reject own leave → deny; row unchanged
- HR mutator approve own leave → deny
- HR mutator reject own leave → deny
- HR mutator approve another employee's pending leave → allow
- HR mutator reject another employee's pending leave → allow
- Unauthorized employee update another employee's leave → deny
- HR mutator cancel own pending leave → allow

A hidden UI button is not evidence.

## Rollback implication

This migration replaces leave INSERT/UPDATE policies and the update trigger function. Rollback is a new forward migration that restores the previous policy/trigger text. Do not `DROP` the leave table. Do not disable RLS.
