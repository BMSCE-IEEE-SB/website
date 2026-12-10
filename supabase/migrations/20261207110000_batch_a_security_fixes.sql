-- Migration: Batch A fixes from the 2026-12 security/bug audit.
--
-- 1. decide_profile_edit_request: the phone check used
--    regexp_replace(v_value, '[^0-9]', 'g') — 'g' landed in the REPLACEMENT
--    slot, so only the first non-digit was stripped and formatted numbers
--    like '(987) 654-3210' failed approval. Now strips all non-digits, with
--    the global flag in the right slot. Also validates year_of_study (1-4)
--    and department (must be a known code from the profile form lists) —
--    previously both passed through unchecked. CREATE OR REPLACE of the
--    function from 20261207090000 with only the validation block changed.
--
-- 2. guard_profile_insert(): BEFORE INSERT trigger on profiles so the
--    first-fill rules are enforced by the database, not just the UI:
--    drive must be open, email must match the auth account, phone must be
--    10 digits, USN must match the college pattern, year 1-4, program
--    UG/PG, department a known code. service_role (API routes, demo-free
--    admin tooling) is exempt. UPDATEs are already covered by
--    block_member_profile_self_edit.
--
-- 3. Duplicate UTR protection: partial unique index on
--    lower(utr_reference) for live (pending/verified) orders, plus an
--    explicit check in resubmit_rejected_order (which updates in place and
--    so never trips the index against other users' rows until commit —
--    the index still catches it, but the RPC now raises a clear error).
--
-- FILE ONLY — apply in Supabase when shipping, together with
-- 20261207090000 and 20261207100000.

-- ---------------------------------------------------------------------------
-- 1. Corrected decide_profile_edit_request
-- ---------------------------------------------------------------------------

create or replace function public.decide_profile_edit_request(
  p_request_id uuid,
  p_action text,
  p_note text,
  p_actor_id uuid,
  p_actor_email text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.profile_edit_requests%rowtype;
  v_value text;
  v_status text;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', current_setting('role'))
       not in ('service_role', '"service_role"') then
    raise exception 'forbidden';
  end if;

  if p_action not in ('approve', 'reject') then
    raise exception 'invalid action';
  end if;

  select *
  into v_request
  from public.profile_edit_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'correction request not found';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'correction request has already been decided';
  end if;
  if p_action = 'reject' and coalesce(btrim(p_note), '') = '' then
    raise exception 'invalid rejection note';
  end if;

  v_value := btrim(v_request.requested_value);

  if p_action = 'approve' then
    if v_request.field not in (
      'first_name', 'last_name', 'usn', 'department',
      'year_of_study', 'phone', 'ieee_member_id'
    ) then
      raise exception 'invalid correction field';
    end if;
    if v_value = '' then
      raise exception 'invalid requested value';
    end if;

    if v_request.field = 'usn'
       and v_value !~ '^[0-9][A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{3}$' then
      raise exception 'invalid USN';
    elsif v_request.field = 'phone'
       and length(regexp_replace(v_value, '[^0-9]', '', 'g')) <> 10 then
      raise exception 'invalid phone number';
    elsif v_request.field = 'ieee_member_id'
       and (v_value !~ '^[0-9]+$' or length(v_value) not between 6 and 12) then
      raise exception 'invalid IEEE member ID';
    elsif v_request.field = 'year_of_study'
       and v_value not in ('1', '2', '3', '4') then
      raise exception 'invalid year of study';
    elsif v_request.field = 'department'
       and v_value not in (
         'AERO','BT','CHEM','CIVIL','MCA','CSE','CSE-DS','CSE-IOT','CSE-BS',
         'EEE','ECE','IEM','ISE','EIE','MECH','MED','ETE','AIML','AIDS','OTHER',
         'PG-CA','PG-MS','PG-CN','PG-TEM','PG-VLSI','PG-CT','PG-ENV','PG-MD',
         'PG-PE','PG-EC','PG-DC','PG-CSE'
       ) then
      raise exception 'invalid department';
    end if;

    if v_request.field = 'usn' then
      v_value := upper(v_value);
    elsif v_request.field = 'phone' then
      -- store digits only, so the profile holds exactly the validated value
      v_value := regexp_replace(v_value, '[^0-9]', '', 'g');
    end if;
  end if;

  v_status := case when p_action = 'approve' then 'approved' else 'rejected' end;

  if p_action = 'approve' then
    update public.profiles
    set
      first_name = case when v_request.field = 'first_name' then v_value else first_name end,
      last_name = case when v_request.field = 'last_name' then v_value else last_name end,
      usn = case when v_request.field = 'usn' then v_value else usn end,
      department = case when v_request.field = 'department' then v_value else department end,
      year_of_study = case when v_request.field = 'year_of_study' then v_value else year_of_study end,
      phone = case when v_request.field = 'phone' then v_value else phone end,
      ieee_member_id = case when v_request.field = 'ieee_member_id' then v_value else ieee_member_id end
    where id = v_request.user_id;
  end if;

  update public.profile_edit_requests
  set
    status = v_status,
    admin_note = nullif(btrim(p_note), ''),
    decided_by = p_actor_id,
    decided_by_email = p_actor_email,
    decided_at = now(),
    updated_at = now()
  where id = p_request_id
    and status = 'pending';

  if not found then
    raise exception 'correction request has already been decided';
  end if;

  insert into public.admin_audit_log (
    actor_id, actor_email, action, entity_type, entity_id, details
  ) values (
    p_actor_id,
    p_actor_email,
    'profile_edit.' || v_status,
    'profile_edit_request',
    p_request_id::text,
    jsonb_build_object(
      'user_id', v_request.user_id,
      'field', v_request.field,
      'requested_value', v_value
    )
  );

  return jsonb_build_object('ok', true, 'status', v_status);
end;
$$;

revoke all on function public.decide_profile_edit_request(uuid, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.decide_profile_edit_request(uuid, text, text, uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 2. First-profile INSERT guard
-- ---------------------------------------------------------------------------

create or replace function public.guard_profile_insert() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- service_role (API routes / admin tooling) is trusted; direct member
  -- writes through PostgREST are checked here.
  if (select auth.role()) = 'service_role' then
    return new;
  end if;

  if not exists (
    select 1 from public.membership_config
    where id = 1 and is_drive_open is true
  ) then
    raise exception 'Membership drive is closed.'
      using errcode = '42501';
  end if;

  if new.email is distinct from (
    select email from auth.users where id = new.id
  ) then
    raise exception 'Profile email must match your account email.'
      using errcode = '42501';
  end if;

  if coalesce(new.program, 'UG') not in ('UG', 'PG') then
    raise exception 'Invalid program.'
      using errcode = '42501';
  end if;

  if new.usn is not null and btrim(new.usn) <> ''
     and btrim(new.usn) !~ '^[0-9][A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{3}$' then
    raise exception 'Invalid USN.'
      using errcode = '42501';
  end if;

  if new.phone is not null and btrim(new.phone) <> ''
     and length(regexp_replace(new.phone, '[^0-9]', '', 'g')) <> 10 then
    raise exception 'Invalid phone number.'
      using errcode = '42501';
  end if;

  if new.year_of_study is not null and btrim(new.year_of_study) <> ''
     and new.year_of_study not in ('1', '2', '3', '4') then
    raise exception 'Invalid year of study.'
      using errcode = '42501';
  end if;

  if new.department is not null and btrim(new.department) <> ''
     and new.department not in (
       'AERO','BT','CHEM','CIVIL','MCA','CSE','CSE-DS','CSE-IOT','CSE-BS',
       'EEE','ECE','IEM','ISE','EIE','MECH','MED','ETE','AIML','AIDS','OTHER',
       'PG-CA','PG-MS','PG-CN','PG-TEM','PG-VLSI','PG-CT','PG-ENV','PG-MD',
       'PG-PE','PG-EC','PG-DC','PG-CSE'
     ) then
    raise exception 'Invalid department.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.guard_profile_insert() from public, anon, authenticated;

drop trigger if exists profiles_guard_insert on public.profiles;
create trigger profiles_guard_insert
  before insert on public.profiles
  for each row execute function public.guard_profile_insert();

-- ---------------------------------------------------------------------------
-- 3. Duplicate UTR protection
-- ---------------------------------------------------------------------------

create unique index if not exists orders_utr_unique_live
  on public.orders (lower(utr_reference))
  where utr_reference is not null
    and btrim(utr_reference) <> ''
    and status in ('pending', 'verified');

create or replace function public.resubmit_rejected_order(p_user_id uuid, p_order_id uuid, p_proof_path text, p_utr text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', current_setting('role')) not in ('service_role', '"service_role"') then raise exception 'forbidden'; end if;
  if p_utr is not null and p_utr !~ '^\d{12}$' then raise exception 'Invalid UPI reference'; end if;
  if p_proof_path !~ ('^' || p_user_id::text || '/[A-Z0-9-]+-R[A-F0-9]{10}\.(png|jpg|webp)$') then raise exception 'Invalid proof path'; end if;
  if exists (
    select 1 from public.orders
    where lower(utr_reference) = lower(p_utr)
      and id <> p_order_id
      and status in ('pending', 'verified')
  ) then
    raise exception 'This UPI reference has already been used for another application.';
  end if;
  update public.orders set status = 'pending', payment_screenshot_url = p_proof_path,
    utr_reference = p_utr, rejection_reason = null, verified_at = null, verified_by = null
  where id = p_order_id and user_id = p_user_id and status = 'rejected';
  if not found then raise exception 'Application is not eligible for resubmission'; end if;
  insert into public.admin_audit_log (actor_id, actor_email, action, entity_type, entity_id, details)
  select p_user_id, u.email, 'order.proof_resubmitted', 'order', p_order_id::text, '{}'::jsonb
  from auth.users u where u.id = p_user_id;
end;
$$;
revoke all on function public.resubmit_rejected_order(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.resubmit_rejected_order(uuid, uuid, text, text) to service_role;
