-- =============================================================================
-- Phase 4.6 — University fee verify/waive/reject RPC + UPDATE restrict.
-- Forward-only. DO NOT apply without owner approval.
-- Local file is not proof of remote apply.
--
-- SECURITY DEFINER review:
--   search_path = public
--   auth.uid() required
--   authorize with can_verify_signup_fee() before any write
--   revoke public/anon; grant authenticated only
--   trigger still fires for the definer; RPC sets a transaction-local flag
--
-- Requires: 20261012030000_milestone2_university_finance.sql
--           can_verify_signup_fee() from milestone 1
--           write_audit_event()
-- =============================================================================

drop policy if exists university_fee_select on public.university_fee_obligations;
create policy university_fee_select on public.university_fee_obligations
  for select to authenticated
  using (
    public.can_access_student(student_id)
    or public.can_verify_signup_fee()
  );

drop policy if exists students_select_university_fee_verifier on public.students;
create policy students_select_university_fee_verifier on public.students
  for select to authenticated
  using (
    public.can_verify_signup_fee()
    and exists (
      select 1
      from public.university_fee_obligations o
      where o.student_id = students.id
        and o.status in (
          'due'::public.university_fee_status,
          'claimed'::public.university_fee_status,
          'rejected'::public.university_fee_status,
          'verified'::public.university_fee_status,
          'waived'::public.university_fee_status
        )
    )
  );

comment on policy students_select_university_fee_verifier on public.students is
  'University-fee verifiers may SELECT students who have a university fee obligation (queue name scope). Not unrestricted students SELECT.';

-- Claim / metadata UPDATE stays available for staff. Terminal decisions go
-- through the RPC after this migration is applied.
drop policy if exists university_fee_update on public.university_fee_obligations;
create policy university_fee_update on public.university_fee_obligations
  for update to authenticated
  using (
    public.can_verify_signup_fee()
    or (
      public.can_access_student(student_id)
      and public.can_staff_mutate_student(student_id)
      and status in ('due', 'claimed', 'rejected')
    )
  )
  with check (
    public.can_verify_signup_fee()
    or (
      public.can_access_student(student_id)
      and status in ('due', 'claimed', 'rejected')
    )
  );

create or replace function public.enforce_university_fee_update_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op <> 'UPDATE' then
    return new;
  end if;

  if old.student_id is distinct from new.student_id then
    raise exception 'university_fee_obligations.student_id cannot be reassigned';
  end if;

  if new.status in ('verified', 'waived', 'rejected')
     and new.status is distinct from old.status then
    if current_setting('globalroots.university_fee_verify', true) is distinct from 'rpc' then
      raise exception 'university fee decisions must use verify_university_fee_obligation';
    end if;
    if not public.can_verify_signup_fee() then
      raise exception 'not authorized to verify university fees';
    end if;
  end if;

  if not public.can_verify_signup_fee() then
    if new.verified_by is distinct from old.verified_by
       or new.verified_at is distinct from old.verified_at then
      -- Re-claim after reject must be able to clear prior decision metadata.
      if not (
        new.status = 'claimed'
        and old.status in ('due', 'claimed', 'rejected')
        and new.verified_by is null
        and new.verified_at is null
      ) then
        raise exception 'only fee verifiers may set university fee verification fields';
      end if;
    end if;
    if new.status is distinct from old.status
       and new.status not in ('due', 'claimed', 'rejected') then
      raise exception 'only fee verifiers may set terminal university fee statuses';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists university_fee_enforce_update_guard on public.university_fee_obligations;
create trigger university_fee_enforce_update_guard
  before update on public.university_fee_obligations
  for each row execute function public.enforce_university_fee_update_guard();

revoke all on function public.enforce_university_fee_update_guard() from public;
revoke all on function public.enforce_university_fee_update_guard() from anon;

create or replace function public.verify_university_fee_obligation(
  p_obligation_id uuid,
  p_action text,
  p_notes text default null,
  p_expected_status public.university_fee_status default null
)
returns table (
  obligation_id uuid,
  student_id uuid,
  status public.university_fee_status,
  kind public.university_fee_kind,
  verified_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.university_fee_obligations%rowtype;
  v_next public.university_fee_status;
  v_notes text;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if p_action not in ('verify', 'waive', 'reject') then
    raise exception 'invalid action';
  end if;

  if not public.can_verify_signup_fee() then
    raise exception 'not authorized to verify university fees';
  end if;

  v_notes := nullif(trim(coalesce(p_notes, '')), '');
  if p_action in ('waive', 'reject') and (v_notes is null or char_length(v_notes) < 3) then
    raise exception 'a decision note of at least 3 characters is required';
  end if;

  select *
    into v_row
  from public.university_fee_obligations o
  where o.id = p_obligation_id
  for update;

  if not found then
    raise exception 'university fee obligation not found';
  end if;

  if p_expected_status is not null and v_row.status is distinct from p_expected_status then
    raise exception 'university fee status is stale';
  end if;

  if v_row.status in ('verified', 'waived') then
    raise exception 'university fee is already finalized';
  end if;

  if p_action in ('verify', 'reject') and v_row.status is distinct from 'claimed' then
    raise exception 'university fee must be claimed before %', p_action;
  end if;

  if p_action = 'waive' and v_row.status not in ('due', 'claimed', 'rejected') then
    raise exception 'university fee cannot be waived from status %', v_row.status;
  end if;

  v_next := case p_action
    when 'verify' then 'verified'::public.university_fee_status
    when 'waive' then 'waived'::public.university_fee_status
    else 'rejected'::public.university_fee_status
  end;

  perform set_config('globalroots.university_fee_verify', 'rpc', true);

  update public.university_fee_obligations o
  set
    status = v_next,
    verified_by = auth.uid(),
    verified_at = now(),
    evidence_notes = coalesce(v_notes, o.evidence_notes)
  where o.id = v_row.id
    and o.status = v_row.status
  returning * into v_row;

  if not found then
    raise exception 'university fee status is stale';
  end if;

  perform public.write_audit_event(
    'university_fee.' || p_action,
    'university_fee_obligations',
    v_row.id,
    v_row.student_id,
    jsonb_build_object('status', v_row.status, 'kind', v_row.kind)
  );

  return query
  select v_row.id, v_row.student_id, v_row.status, v_row.kind, v_row.verified_at;
end;
$$;

revoke all on function public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status) from public;
revoke all on function public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status) from anon;
grant execute on function public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status) to authenticated;

comment on function public.verify_university_fee_obligation(uuid, text, text, public.university_fee_status) is
  'Accounts/Manager/Admin university fee verify/waive/reject with expected-status concurrency and audit. Authored for owner apply; not live until applied.';
