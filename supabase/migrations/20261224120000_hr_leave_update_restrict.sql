-- =============================================================================
-- Phase 4.6 — Restrict HR leave UPDATE / INSERT so employees cannot self-approve.
-- Forward-only. DO NOT apply without owner approval.
-- Local file is not proof of remote apply. Do not claim live until owner apply
-- and JWT/PostgREST negative tests pass.
--
-- Requires: 20261012041000_milestone3_hr_leave_corrections.sql
-- Recursion: helpers read profiles / hr_employees, not hr_leave_requests.
-- =============================================================================

drop policy if exists hr_leave_insert on public.hr_leave_requests;
create policy hr_leave_insert on public.hr_leave_requests
  for insert to authenticated
  with check (
    public.can_mutate_hr()
    or (
      public.is_own_hr_employee(employee_id)
      and status = 'pending'
      and decided_by is null
      and decided_at is null
    )
  );

drop policy if exists hr_leave_update on public.hr_leave_requests;
create policy hr_leave_update on public.hr_leave_requests
  for update to authenticated
  using (
    public.can_mutate_hr()
    or (public.is_own_hr_employee(employee_id) and status = 'pending')
  )
  with check (
    public.can_mutate_hr()
    or (
      public.is_own_hr_employee(employee_id)
      and status in ('pending', 'cancelled')
    )
  );

-- Defense in depth: RLS WITH CHECK cannot compare OLD vs NEW columns.
-- Employees may cancel their own pending row and may not rewrite leave fields
-- or set approved / rejected.
create or replace function public.enforce_hr_leave_update_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if public.can_mutate_hr() then
    return new;
  end if;

  if not public.is_own_hr_employee(old.employee_id) then
    raise exception 'not allowed to update this leave request';
  end if;

  if old.status is distinct from 'pending' then
    raise exception 'only pending leave can be cancelled by the employee';
  end if;

  if new.status is distinct from 'cancelled' then
    raise exception 'employees may only cancel their own pending leave';
  end if;

  if new.employee_id is distinct from old.employee_id
     or new.leave_type is distinct from old.leave_type
     or new.start_date is distinct from old.start_date
     or new.end_date is distinct from old.end_date
     or new.reason is distinct from old.reason then
    raise exception 'employees cannot change leave fields when cancelling';
  end if;

  return new;
end;
$$;

drop trigger if exists hr_leave_enforce_update_guard on public.hr_leave_requests;
create trigger hr_leave_enforce_update_guard
  before update on public.hr_leave_requests
  for each row execute function public.enforce_hr_leave_update_guard();

revoke all on function public.enforce_hr_leave_update_guard() from public;
revoke all on function public.enforce_hr_leave_update_guard() from anon;

comment on policy hr_leave_update on public.hr_leave_requests is
  'HR mutators may decide leave. Employees may update only their own pending row, and WITH CHECK allows pending or cancelled — not self-approve.';
comment on function public.enforce_hr_leave_update_guard() is
  'Non-mutators may only cancel their own pending leave. Field edits and approve/reject are denied.';
