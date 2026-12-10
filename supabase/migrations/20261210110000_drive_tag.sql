-- Migration: add configurable drive_tag (e.g. md-1, md-2) to membership_config,
-- snapshot it onto checkout_intents and orders, and backfill existing orders.

alter table public.membership_config
  add column if not exists drive_tag text not null default 'md-2';

alter table public.checkout_intents
  add column if not exists drive_tag text;

alter table public.orders
  add column if not exists drive_tag text;

create index if not exists orders_drive_tag_idx
  on public.orders (drive_tag, created_at desc);

-- Backfill existing waves: Sep/Oct 2026 -> md-1, Dec 2026+ -> md-2.
update public.orders
set drive_tag = case
  when created_at < timestamptz '2026-12-01 00:00:00+00' then 'md-1'
  else 'md-2'
end
where drive_tag is null;

update public.checkout_intents
set drive_tag = case
  when created_at < timestamptz '2026-12-01 00:00:00+00' then 'md-1'
  else 'md-2'
end
where drive_tag is null;

create or replace function public.create_checkout_intent(
  p_user_id uuid,
  p_chapter_ids uuid[],
  p_program text default 'UG'::text,
  p_is_addon boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_config public.membership_config%rowtype;
  v_intent public.checkout_intents%rowtype;
  v_chapters jsonb;
  v_chapter_total numeric;
  v_program text;
  v_base numeric;
  v_total numeric;
  v_ref text;
  v_tag text;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', current_setting('role'))
       not in ('service_role', '"service_role"') then
    raise exception 'forbidden';
  end if;

  v_program := coalesce(nullif(p_program, ''), 'UG');
  if v_program not in ('UG', 'PG') then raise exception 'Unknown program'; end if;

  select * into strict v_config from public.membership_config where id = 1 for share;
  if not coalesce(v_config.is_drive_open, false) then raise exception 'Membership drive is closed'; end if;
  if cardinality(coalesce(p_chapter_ids, '{}'::uuid[])) > 6 then raise exception 'Too many chapters'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code,
      'price', case when v_program = 'PG' then c.pg_price else c.price end) order by c.display_order), '[]'::jsonb),
         coalesce(sum(case when v_program = 'PG' then c.pg_price else c.price end), 0)
    into v_chapters, v_chapter_total
    from public.chapters c
   where c.id = any(coalesce(p_chapter_ids, '{}'::uuid[])) and c.is_active is true;

  if jsonb_array_length(v_chapters) <> cardinality(coalesce(p_chapter_ids, '{}'::uuid[])) then
    raise exception 'One or more selected chapters are unavailable';
  end if;

  if coalesce(p_is_addon, false) then
    if not exists (
      select 1 from public.orders o
      where o.user_id = p_user_id
        and o.drive_year = v_config.drive_year
        and o.status in ('pending', 'verified')
    ) then
      raise exception 'Complete a base membership application first';
    end if;

    if cardinality(coalesce(p_chapter_ids, '{}'::uuid[])) = 0 or v_chapter_total <= 0 then
      raise exception 'Select at least one paid chapter to add';
    end if;

    if exists (
      select 1
      from public.order_items oi
      join public.orders o on o.id = oi.order_id
      where o.user_id = p_user_id
        and o.drive_year = v_config.drive_year
        and o.status in ('pending', 'verified')
        and oi.chapter_id = any(coalesce(p_chapter_ids, '{}'::uuid[]))
    ) then
      raise exception 'One or more selected chapters are already part of your membership';
    end if;

    v_base := 0;
    v_total := v_chapter_total;
  else
    v_base := case when v_program = 'PG' then v_config.pg_base_fee else v_config.base_fee end;
    v_total := v_base + v_chapter_total;
  end if;

  v_tag := nullif(btrim(coalesce(v_config.drive_tag, '')), '');
  v_ref := 'BMSCE-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.checkout_intents (user_id, order_reference, drive_year, drive_tag, base_fee, total_amount, chapter_snapshot, program, expires_at)
  values (p_user_id, v_ref, v_config.drive_year, v_tag, v_base, v_total, v_chapters, v_program, now() + interval '24 hours')
  returning * into v_intent;

  return jsonb_build_object(
    'id', v_intent.id,
    'order_reference', v_ref,
    'drive_year', v_intent.drive_year,
    'drive_tag', v_intent.drive_tag,
    'program', v_intent.program,
    'base_fee', v_intent.base_fee,
    'total_amount', v_intent.total_amount,
    'chapters', v_intent.chapter_snapshot,
    'payee_vpa', v_config.payee_vpa,
    'payee_name', v_config.payee_name,
    'expires_at', v_intent.expires_at
  );
end;
$$;

revoke all on function public.create_checkout_intent(uuid, uuid[], text, boolean) from public, anon, authenticated;
grant execute on function public.create_checkout_intent(uuid, uuid[], text, boolean) to service_role;

create or replace function public.submit_checkout_intent(
  p_user_id uuid,
  p_intent_id uuid,
  p_proof_path text,
  p_utr text,
  p_tshirt_size text,
  p_payment_method text default 'UPI'::text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_intent public.checkout_intents%rowtype;
  v_order_id uuid;
  v_method text;
  v_tshirt text;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role', current_setting('role'))
       not in ('service_role', '"service_role"') then
    raise exception 'forbidden';
  end if;

  v_method := coalesce(nullif(p_payment_method, ''), 'UPI');
  if v_method not in ('UPI', 'CASH') then raise exception 'Unknown payment method'; end if;
  if p_utr is not null and p_utr <> '' and p_utr !~ '^\d{12}$' then raise exception 'Invalid UPI reference'; end if;
  if v_method = 'UPI' and p_proof_path !~ ('^' || p_user_id::text || '/[A-Z0-9-]+\.(png|jpg|webp)$') then raise exception 'Invalid proof path'; end if;

  select * into v_intent from public.checkout_intents where id = p_intent_id and user_id = p_user_id for update;
  if not found or v_intent.expires_at <= now() then raise exception 'Checkout quote expired'; end if;
  if v_intent.submitted_order_id is not null then return v_intent.submitted_order_id; end if;

  v_tshirt := nullif(btrim(coalesce(p_tshirt_size, '')), '');
  if v_intent.base_fee > 0 then
    if v_tshirt is null or v_tshirt not in ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL') then
      raise exception 'Invalid T-shirt size';
    end if;
  elsif v_tshirt is not null and v_tshirt not in ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL') then
    raise exception 'Invalid T-shirt size';
  end if;

  insert into public.orders (user_id, base_fee, total_amount, status, payment_screenshot_url, utr_reference, order_reference, drive_year, drive_tag, tshirt_size, program, payment_method)
  values (p_user_id, v_intent.base_fee, v_intent.total_amount, 'pending', p_proof_path, p_utr, v_intent.order_reference, v_intent.drive_year, v_intent.drive_tag, v_tshirt, coalesce(v_intent.program, 'UG'), v_method)
  returning id into v_order_id;

  insert into public.order_items (order_id, chapter_id, price_at_purchase)
  select v_order_id, (item->>'id')::uuid, (item->>'price')::numeric from jsonb_array_elements(v_intent.chapter_snapshot) item;

  update public.checkout_intents set submitted_order_id = v_order_id where id = v_intent.id;
  return v_order_id;
end;
$$;

revoke all on function public.submit_checkout_intent(uuid, uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_checkout_intent(uuid, uuid, text, text, text, text) to service_role;
