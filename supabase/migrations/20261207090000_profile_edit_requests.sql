-- Migration: profile details become immutable for members after first save.
--
-- Members no longer edit their profile directly. Instead they submit a
-- correction request (profile_edit_requests); a membership admin approves or
-- rejects it from /admin, and approval applies the change server-side.
--
-- Enforcement (the locked UI alone would be cosmetic, because the browser
-- writes profiles directly under the "members manage own profile" policy):
--   * A BEFORE UPDATE trigger on profiles rejects any UPDATE that changes a
--     protected column when the caller is a plain authenticated member.
--     service_role (all /api/* routes) bypasses it, and so does a privileged
--     admin acting through their own JWT. INSERT (first profile fill) is
--     untouched.
--   * profile_edit_requests rows: members may create and read only their own;
--     privileged admins manage all rows (approve/reject happens via the API,
--     which also applies the change and writes the audit log).

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.profile_edit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  field text not null check (field in (
    'first_name', 'last_name', 'usn', 'department',
    'year_of_study', 'phone', 'ieee_member_id'
  )),
  current_value text,
  requested_value text not null check (length(btrim(requested_value)) > 0),
  reason text not null check (length(btrim(reason)) > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text,
  decided_by uuid references auth.users(id) on delete set null,
  decided_by_email text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profile_edit_requests_user_idx
  on public.profile_edit_requests (user_id, created_at desc);
create index if not exists profile_edit_requests_status_idx
  on public.profile_edit_requests (status, created_at desc);

create unique index if not exists profile_edit_requests_one_pending_per_field
  on public.profile_edit_requests (user_id, field)
  where status = 'pending';

alter table public.profile_edit_requests enable row level security;

drop policy if exists "members create own edit requests" on public.profile_edit_requests;
create policy "members create own edit requests" on public.profile_edit_requests
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "members read own edit requests" on public.profile_edit_requests;
create policy "members read own edit requests" on public.profile_edit_requests
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "admins manage edit requests" on public.profile_edit_requests;
create policy "admins manage edit requests" on public.profile_edit_requests
  for all to authenticated
  using (public.is_privileged_admin()) with check (public.is_privileged_admin());

-- ---------------------------------------------------------------------------
-- No self-edit trigger on profiles
-- ---------------------------------------------------------------------------

create or replace function public.block_member_profile_self_edit() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- service_role (the /api/* routes) and privileged admins are allowed.
  if (select auth.role()) = 'service_role' then
    return new;
  end if;
  if public.is_privileged_admin() then
    return new;
  end if;

  if new.first_name is distinct from old.first_name
     or new.last_name is distinct from old.last_name
     or new.usn is distinct from old.usn
     or new.department is distinct from old.department
     or new.year_of_study is distinct from old.year_of_study
     or new.phone is distinct from old.phone
     or new.ieee_member_id is distinct from old.ieee_member_id
     or new.program is distinct from old.program
     or new.email is distinct from old.email then
    raise exception 'Profile details can only be changed through an admin-approved correction request.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.block_member_profile_self_edit() from public, anon, authenticated;

drop trigger if exists profiles_block_self_edit on public.profiles;
create trigger profiles_block_self_edit
  before update on public.profiles
  for each row execute function public.block_member_profile_self_edit();

-- ---------------------------------------------------------------------------
-- Atomic decision RPC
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
       and length(regexp_replace(v_value, '[^0-9]', 'g')) <> 10 then
      raise exception 'invalid phone number';
    elsif v_request.field = 'ieee_member_id'
       and (v_value !~ '^[0-9]+$' or length(v_value) not between 6 and 12) then
      raise exception 'invalid IEEE member ID';
    end if;

    if v_request.field = 'usn' then
      v_value := upper(v_value);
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
