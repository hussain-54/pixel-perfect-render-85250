-- =============================================================================
-- Phase 4.6 — Align finance_desk RLS with banking_finance permission matrix.
-- Forward-only. DO NOT apply without owner approval.
-- Local file is not proof of remote apply.
--
-- View:  is_admin() OR banking_finance >= 1
-- Mutate: is_admin() OR banking_finance >= 2
-- Missing matrix row fails closed except is_admin().
-- If business_module_permissions is absent, keep the previous hardcoded roles
-- so an unapplied matrix cannot silently widen access.
--
-- Seed impact: office_ops banking_finance = 1 gains SELECT (matches app View)
-- and still cannot INSERT/UPDATE. No DELETE grant. No anon grant.
-- Requires: 20261108160000_finance_desk_foundation.sql
-- Matrix SELECT for helpers uses SECURITY DEFINER (table writes stay admin-only).
-- =============================================================================

create or replace function public.can_view_finance_desk()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_level smallint;
  v_role public.business_role;
begin
  if public.is_admin() then
    return true;
  end if;

  v_role := public.current_business_role();

  if to_regclass('public.business_module_permissions') is null then
    return coalesce(
      v_role in ('accounts_banking_finance', 'manager', 'admin'),
      false
    );
  end if;

  select bmp.permission_level
    into v_level
  from public.business_module_permissions bmp
  where bmp.business_role = v_role
    and bmp.module = 'banking_finance';

  return coalesce(v_level, 0) >= 1;
end;
$$;

create or replace function public.can_mutate_finance_desk()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_level smallint;
  v_role public.business_role;
begin
  if public.is_admin() then
    return true;
  end if;

  v_role := public.current_business_role();

  if to_regclass('public.business_module_permissions') is null then
    return coalesce(
      v_role in ('accounts_banking_finance', 'manager', 'admin'),
      false
    );
  end if;

  select bmp.permission_level
    into v_level
  from public.business_module_permissions bmp
  where bmp.business_role = v_role
    and bmp.module = 'banking_finance';

  return coalesce(v_level, 0) >= 2;
end;
$$;

revoke all on function public.can_view_finance_desk() from public;
revoke all on function public.can_view_finance_desk() from anon;
revoke all on function public.can_mutate_finance_desk() from public;
revoke all on function public.can_mutate_finance_desk() from anon;
grant execute on function public.can_view_finance_desk() to authenticated;
grant execute on function public.can_mutate_finance_desk() to authenticated;

comment on function public.can_view_finance_desk() is
  'Finance desk SELECT: admin or banking_finance View (1+). Falls back to accounts/manager/admin if the matrix table is absent.';
comment on function public.can_mutate_finance_desk() is
  'Finance desk INSERT/UPDATE: admin or banking_finance Edit (2+). Falls back to accounts/manager/admin if the matrix table is absent.';
