-- =============================================================================
-- Phase 5.1 — Deny HR leave self-approval and self-rejection for every actor.
-- Forward-only. DO NOT apply without owner approval.
-- Local file is not proof of remote apply. Do not claim live until owner apply
-- and JWT/PostgREST negative tests pass.
--
-- Requires: 20261012041000_milestone3_hr_leave_corrections.sql
-- Safe whether or not 20261224120000_hr_leave_update_restrict.sql was applied.
-- Does not rewrite that earlier file.
--
-- Identity: auth.uid() via is_own_hr_employee(). Client role names are ignored.
-- Trigger functions are SECURITY INVOKER; helpers remain the existing
-- SECURITY DEFINER readers of profiles / hr_employees.
-- Recursion: helpers do not read hr_leave_requests.
-- =============================================================================

drop policy if exists hr_leave_insert on public.hr_leave_requests;
create policy hr_leave_insert on public.hr_leave_requests
  for insert to authenticated
  with check (
    (
      public.can_mutate_hr()
      or public.is_own_hr_employee(employee_id)
    )
    and status = 'pending'
    and decided_by is null
    and decided_at is null
  );

drop policy if exists hr_leave_update on public.hr_leave_requests;
create policy hr_leave_update on public.hr_leave_requests
  for update to authenticated
  using (
    public.can_mutate_hr()
    or (public.is_own_hr_employee(employee_id) and status = 'pending')
  )
  with check (
    (
      public.can_mutate_hr()
      and not (
        public.is_own_hr_employee(employee_id)
        and status in ('approved', 'rejected')
      )
    )
    or (
      public.is_own_hr_employee(employee_id)
      and status in ('pending', 'cancelled')
    )
  );

create or replace function public.enforce_hr_leave_insert_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op <> 'INSERT' then
    return new;
  end if;

  if not (
    public.can_mutate_hr()
    or public.is_own_hr_employee(new.employee_id)
  ) then
    raise exception 'not allowed to submit this leave request';
  end if;

  if new.status is distinct from 'pending'
     or new.decided_by is not null
     or new.decided_at is not null then
    raise exception 'leave requests must be submitted as pending';
  end if;

  if public.is_own_hr_employee(new.employee_id)
     and new.status in ('approved', 'rejected') then
    raise exception 'you cannot approve or reject your own leave request';
  end if;

  return new;
end;
$$;

create or replace function public.enforce_hr_leave_update_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_own boolean;
  v_mutate boolean;
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  v_own := public.is_own_hr_employee(old.employee_id);
  v_mutate := public.can_mutate_hr();

  if new.employee_id is distinct from old.employee_id then
    raise exception 'leave employee cannot be reassigned';
  end if;

  if v_own and new.status in ('approved', 'rejected') then
    raise exception 'you cannot approve or reject your own leave request';
  end if;

  if v_own then
    if old.status is distinct from 'pending' then
      raise exception 'only pending leave can be cancelled by the employee';
    end if;

    if new.status is distinct from 'cancelled' then
      raise exception 'employees may only cancel their own pending leave';
    end if;

    if new.leave_type is distinct from old.leave_type
       or new.start_date is distinct from old.start_date
       or new.end_date is distinct from old.end_date
       or new.reason is distinct from old.reason then
      raise exception 'employees cannot change leave fields when cancelling';
    end if;

    return new;
  end if;

  if not v_mutate then
    raise exception 'not allowed to update this leave request';
  end if;

  if old.status is distinct from 'pending' then
    raise exception 'only pending leave requests can be decided';
  end if;

  if new.status not in ('approved', 'rejected', 'cancelled') then
    raise exception 'invalid leave decision';
  end if;

  if new.leave_type is distinct from old.leave_type
     or new.start_date is distinct from old.start_date
     or new.end_date is distinct from old.end_date
     or new.reason is distinct from old.reason then
    raise exception 'leave fields cannot change during a decision';
  end if;

  return new;
end;
$$;

drop trigger if exists hr_leave_enforce_insert_guard on public.hr_leave_requests;
create trigger hr_leave_enforce_insert_guard
  before insert on public.hr_leave_requests
  for each row execute function public.enforce_hr_leave_insert_guard();

drop trigger if exists hr_leave_enforce_update_guard on public.hr_leave_requests;
create trigger hr_leave_enforce_update_guard
  before update on public.hr_leave_requests
  for each row execute function public.enforce_hr_leave_update_guard();

revoke all on function public.enforce_hr_leave_insert_guard() from public;
revoke all on function public.enforce_hr_leave_insert_guard() from anon;
revoke all on function public.enforce_hr_leave_update_guard() from public;
revoke all on function public.enforce_hr_leave_update_guard() from anon;

comment on policy hr_leave_insert on public.hr_leave_requests is
  'Leave insert is pending-only. Own decided leave cannot be inserted, including by HR mutators.';
comment on policy hr_leave_update on public.hr_leave_requests is
  'HR mutators may decide another employee''s leave. Nobody may set their own leave to approved or rejected.';
comment on function public.enforce_hr_leave_insert_guard() is
  'INSERT must be pending with null decision fields. Own approved/rejected insert is denied.';
comment on function public.enforce_hr_leave_update_guard() is
  'Own leave may only be cancelled while pending. Self-approve and self-reject are denied for every actor, including HR mutators.';
