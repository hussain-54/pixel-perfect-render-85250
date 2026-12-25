-- =============================================================================
-- Phase 5.1.2 — Staging read-only preflight
-- =============================================================================
-- Mode: SELECT / catalog inspection only.
-- No INSERT, UPDATE, DELETE, DDL, GRANT, REVOKE, NOTIFY, or RPC invocation.
-- Do not run this file until the owner has positively identified the target as
-- disposable staging. A project ref alone is not proof of staging.
--
-- Local .env currently points at host gjasuvlqfofpvrqvvnyz.supabase.co.
-- Historical docs also use that ref. That does NOT prove the database is
-- disposable staging. If the Dashboard project cannot be confirmed as
-- disposable staging, STOP. Do not continue.
--
-- How to run:
--   1) Confirm the Dashboard URL / project picker is the disposable staging
--      project the owner intends to test. Record the ref. If unsure, STOP.
--   2) SQL Editor → run ONE SECTION at a time (P0 → P10).
--   3) If a section errors, record the exact error and continue with later
--      sections. A missing catalog is not proof that no schema was applied.
--   4) Share redacted results only: names, booleans, expressions. No emails,
--      tokens, keys, student identifiers, or row payloads.
--
-- Function-name presence is not migration-apply proof. Inspect definitions.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- P0) Database identity and environment indicators
-- Expected: owner records current_database(), current_user, and inet_server_addr
-- if visible. Compare the Dashboard project ref to the confirmed staging ref.
-- Failure: wrong or unconfirmed project → STOP.
-- -----------------------------------------------------------------------------
select
  current_database() as database_name,
  current_user as session_user,
  session_user as session_user_name,
  inet_server_addr()::text as server_addr,
  inet_server_port() as server_port,
  version() as postgres_version,
  current_setting('server_version', true) as server_version,
  current_setting('request.jwt.claim.role', true) as jwt_role_if_any;

-- Manual checkbox (not SQL):
-- [ ] Dashboard project is positively identified as disposable staging
-- [ ] Dashboard project is NOT production
-- [ ] Recorded project ref: ___________________________


-- -----------------------------------------------------------------------------
-- P1) Migration history, if the history table exists
-- Run P1a first. Run P1b only if has_schema_migrations_table is true.
-- 42P01 / missing table → history unavailable; status Unknown. Continue P2+.
-- -----------------------------------------------------------------------------
select
  exists (
    select 1 from information_schema.schemata where schema_name = 'supabase_migrations'
  ) as has_supabase_migrations_schema,
  to_regclass('supabase_migrations.schema_migrations') is not null
    as has_schema_migrations_table;

-- P1b) Run only if P1a reports has_schema_migrations_table = true:
-- select version, name
-- from supabase_migrations.schema_migrations
-- where version like '20261224%'
--    or name ilike '%hr_leave%'
--    or name ilike '%finance_desk%'
--    or name ilike '%university_fee%'
-- order by version;

select table_schema, table_name
from information_schema.tables
where table_type = 'BASE TABLE'
  and (
    table_schema ilike '%migration%'
    or table_name ilike '%migration%'
    or table_name ilike '%schema_migrations%'
  )
order by table_schema, table_name;


-- -----------------------------------------------------------------------------
-- P2) Relevant tables and columns
-- Expected: all has_* true before leave / finance / university JWT tests.
-- -----------------------------------------------------------------------------
select
  to_regclass('public.hr_employees') is not null as has_hr_employees,
  to_regclass('public.hr_leave_requests') is not null as has_hr_leave_requests,
  to_regclass('public.finance_desk_entries') is not null as has_finance_desk_entries,
  to_regclass('public.finance_desk_audits') is not null as has_finance_desk_audits,
  to_regclass('public.university_fee_obligations') is not null as has_university_fee_obligations,
  to_regclass('public.business_module_permissions') is not null as has_business_module_permissions,
  to_regclass('public.audit_events') is not null as has_audit_events,
  to_regclass('public.profiles') is not null as has_profiles,
  to_regclass('public.students') is not null as has_students;

select table_name, column_name, data_type, udt_name, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'hr_leave_requests',
    'hr_employees',
    'finance_desk_entries',
    'finance_desk_audits',
    'university_fee_obligations',
    'business_module_permissions'
  )
order by table_name, ordinal_position;

select t.typname as enum_name, e.enumlabel
from pg_type t
join pg_enum e on e.enumtypid = t.oid
join pg_namespace n on n.oid = t.typnamespace
where n.nspname = 'public'
  and t.typname in ('hr_leave_status', 'hr_leave_type', 'university_fee_status')
order by t.typname, e.enumsortorder;


-- -----------------------------------------------------------------------------
-- P3) RLS enabled / forced
-- Expected: relrowsecurity = true on all four protected tables.
-- relforcerowsecurity may be false on Supabase; record the actual value.
-- -----------------------------------------------------------------------------
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'hr_leave_requests',
    'finance_desk_entries',
    'finance_desk_audits',
    'university_fee_obligations',
    'business_module_permissions'
  )
order by c.relname;


-- -----------------------------------------------------------------------------
-- P4) Policies and USING / WITH CHECK expressions
-- Inspect names and expressions. Do not infer apply from table presence.
-- After 20261224150000, hr_leave_update WITH CHECK must refuse own
-- approved/rejected rows. After 20261224120000 only, mutator WITH CHECK is
-- unrestricted and self-approve remains possible.
-- -----------------------------------------------------------------------------
select
  c.relname as table_name,
  p.polname as policy_name,
  p.polcmd as command,
  p.polpermissive as permissive,
  pg_get_expr(p.polqual, p.polrelid) as using_expr,
  pg_get_expr(p.polwithcheck, p.polrelid) as with_check_expr,
  array(
    select rolname from pg_roles where oid = any (p.polroles)
  ) as roles
from pg_policy p
join pg_class c on c.oid = p.polrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'hr_leave_requests',
    'finance_desk_entries',
    'finance_desk_audits',
    'university_fee_obligations',
    'students'
  )
order by c.relname, p.polname;


-- -----------------------------------------------------------------------------
-- P5) Triggers and trigger function definitions
-- Expected after 20261224150000:
--   hr_leave_enforce_insert_guard present
--   hr_leave_enforce_update_guard present
--   update function must NOT contain an early return solely for can_mutate_hr()
--   update function must deny own approved/rejected
-- Expected after 20261224140000:
--   university_fee_enforce_update_guard present
--   function requires globalroots.university_fee_verify = rpc for terminal status
-- -----------------------------------------------------------------------------
select
  c.relname as table_name,
  t.tgname as trigger_name,
  t.tgenabled as enabled,
  pg_get_triggerdef(t.oid, true) as trigger_def,
  p.proname as function_name
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p on p.oid = t.tgfoid
where n.nspname = 'public'
  and c.relname in (
    'hr_leave_requests',
    'finance_desk_entries',
    'university_fee_obligations'
  )
  and not t.tgisinternal
order by c.relname, t.tgname;

select
  p.proname,
  pg_get_functiondef(p.oid) as function_def
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'enforce_hr_leave_update_guard',
    'enforce_hr_leave_insert_guard',
    'enforce_university_fee_update_guard'
  )
order by p.proname;


-- -----------------------------------------------------------------------------
-- P6) Function definitions, SECURITY DEFINER, search_path, and grants
-- Expected:
--   helpers used by RLS are SECURITY DEFINER with search_path=public
--   5.1 leave trigger functions are INVOKER with search_path=public
--   verify_university_fee_obligation is SECURITY DEFINER, search_path=public
--   anon/PUBLIC should not EXECUTE sensitive helpers or the verify RPC
-- Record actual grants. Do not assume authored REVOKE statements are live.
-- -----------------------------------------------------------------------------
select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as security_definer,
  p.proconfig as config,
  p.provolatile as volatility
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'is_admin',
    'current_business_role',
    'can_access_hr',
    'can_mutate_hr',
    'is_own_hr_employee',
    'can_view_finance_desk',
    'can_mutate_finance_desk',
    'can_verify_signup_fee',
    'can_access_student',
    'can_staff_mutate_student',
    'write_audit_event',
    'verify_university_fee_obligation',
    'enforce_hr_leave_update_guard',
    'enforce_hr_leave_insert_guard',
    'enforce_university_fee_update_guard'
  )
order by p.proname, args;

select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as args,
  pg_get_functiondef(p.oid) as function_def
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'can_mutate_hr',
    'is_own_hr_employee',
    'can_view_finance_desk',
    'can_mutate_finance_desk',
    'can_verify_signup_fee',
    'verify_university_fee_obligation',
    'write_audit_event'
  )
order by p.proname, args;

select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as args,
  has_function_privilege('public', p.oid, 'EXECUTE') as public_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'can_mutate_hr',
    'is_own_hr_employee',
    'can_access_hr',
    'can_view_finance_desk',
    'can_mutate_finance_desk',
    'can_verify_signup_fee',
    'verify_university_fee_obligation',
    'write_audit_event',
    'enforce_hr_leave_update_guard',
    'enforce_hr_leave_insert_guard',
    'enforce_university_fee_update_guard'
  )
order by p.proname, args;


-- -----------------------------------------------------------------------------
-- P7) Finance permission helpers and matrix seed
-- Expected after 20261224130000:
--   helper bodies mention banking_finance and permission_level
--   view uses >= 1; mutate uses >= 2
-- If bodies still mention only accounts_banking_finance/manager/admin,
-- the Phase 4.6 helper rewrite is not live.
-- Matrix rows below are catalog/config, not PII.
-- -----------------------------------------------------------------------------
select
  p.proname,
  pg_get_functiondef(p.oid) as function_def
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('can_view_finance_desk', 'can_mutate_finance_desk')
order by p.proname;

-- Run the next query only if P2 reported has_business_module_permissions = true.
select business_role, module, permission_level
from public.business_module_permissions
where module = 'banking_finance'
order by business_role;

select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('finance_desk_entries', 'finance_desk_audits')
order by table_name, grantee, privilege_type;


-- -----------------------------------------------------------------------------
-- P8) University fee verification RPC and terminal-state trigger
-- Function-name presence is not enough. Inspect:
--   RPC definition, auth.uid() check, can_verify_signup_fee(), FOR UPDATE,
--   expected-status predicate, set_config flag, write_audit_event
--   trigger definition and whether terminal UPDATE requires the RPC flag
-- -----------------------------------------------------------------------------
select
  to_regprocedure(
    'public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status)'
  ) is not null as has_verify_university_fee_rpc,
  to_regprocedure('public.enforce_university_fee_update_guard()') is not null
    as has_university_fee_update_guard;

select
  p.proname,
  pg_get_functiondef(p.oid) as function_def
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'verify_university_fee_obligation',
    'enforce_university_fee_update_guard',
    'can_verify_signup_fee'
  )
order by p.proname;

select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'university_fee_obligations'
order by grantee, privilege_type;


-- -----------------------------------------------------------------------------
-- P9) HR leave grants
-- Expected: authenticated has SELECT/INSERT/UPDATE. No DELETE grant in authored
-- Milestone 3 SQL. Record live grants for public/anon/authenticated/service_role.
-- -----------------------------------------------------------------------------
select
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('hr_leave_requests', 'hr_employees')
order by table_name, grantee, privilege_type;


-- -----------------------------------------------------------------------------
-- P10) Apply fingerprints (definition text, not migration history)
-- These booleans help the owner classify live state. They are not JWT tests.
-- -----------------------------------------------------------------------------
select
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'enforce_hr_leave_update_guard'
      and pg_get_functiondef(p.oid) ilike '%if public.can_mutate_hr() then%'
  ) as leave_update_guard_has_mutator_early_return,
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'enforce_hr_leave_update_guard'
      and pg_get_functiondef(p.oid) ilike '%you cannot approve or reject your own leave request%'
  ) as leave_update_guard_denies_self_decision,
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'enforce_hr_leave_insert_guard'
  ) as has_leave_insert_guard,
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'can_view_finance_desk'
      and pg_get_functiondef(p.oid) ilike '%banking_finance%'
  ) as finance_view_helper_reads_matrix,
  exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'enforce_university_fee_update_guard'
      and pg_get_functiondef(p.oid) ilike '%verify_university_fee_obligation%'
  ) as university_trigger_requires_rpc,
  to_regprocedure(
    'public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status)'
  ) is not null as university_rpc_name_present;
