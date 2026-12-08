-- Public write paths: subscribe() and submit_order_request().
-- Both are security definer so anon needs no table privileges.
-- Errors are raised with errcode P0001 and the offending field in HINT so the
-- client can show the message next to that field.

-- ---------------------------------------------------------------------------
-- Client IP
-- ---------------------------------------------------------------------------
-- PostgREST exposes request headers in the request.headers setting.
-- X-Forwarded-For's FIRST entry is whatever the client sent, so it is never used.
-- We use cf-connecting-ip (set by Cloudflare at Supabase's edge, which replaces
-- any client-supplied value) and fall back to the LAST X-Forwarded-For entry,
-- which is the one appended by the edge proxy.
-- Verify against the live project with supabase/snippets/ip-header-probe.sql.
create function private.request_ip()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_headers json;
  v_ip      text;
  v_parts   text[];
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    return null;
  end;
  if v_headers is null then
    return null;
  end if;

  v_ip := nullif(btrim(v_headers ->> 'cf-connecting-ip'), '');
  if v_ip is null and v_headers ->> 'x-forwarded-for' is not null then
    v_parts := string_to_array(v_headers ->> 'x-forwarded-for', ',');
    v_ip := nullif(btrim(v_parts[array_length(v_parts, 1)]), '');
  end if;
  return left(v_ip, 64);
end;
$$;

-- ---------------------------------------------------------------------------
-- Fixed-window rate limiter. Returns true when the call is allowed.
-- ---------------------------------------------------------------------------
create function private.hit_rate_limit(p_bucket text, p_limit integer, p_window interval)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_secs  double precision := extract(epoch from p_window);
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / v_secs) * v_secs);
  v_hits  integer;
begin
  insert into private.form_rate_limits as r (bucket, window_start, hits)
  values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Opportunistic cleanup keeps the table tiny without a cron job.
  if random() < 0.05 then
    delete from private.form_rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_hits <= p_limit;
end;
$$;

create function private.raise_field_error(p_message text, p_field text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception using errcode = 'P0001', message = p_message, hint = p_field;
end;
$$;

create function private.normalize_email(p_email text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform private.raise_field_error('Please enter a valid email address.', 'email');
  end if;
  return v_email;
end;
$$;

-- ---------------------------------------------------------------------------
-- subscribe(): newsletter / inventory-update signup.
-- Always returns the same result whether or not the email already exists.
-- ---------------------------------------------------------------------------
create function public.subscribe(
  p_email      text,
  p_name       text default null,
  p_interests  text[] default array['newsletter'],
  p_source     text default 'website',
  p_website    text default null,  -- honeypot: real people never fill this in
  p_elapsed_ms integer default null -- ms between form render and submit
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_ip    text := private.request_ip();
begin
  -- Speed bumps for naive bots: pretend it worked, store nothing.
  if coalesce(p_website, '') <> '' or (p_elapsed_ms is not null and p_elapsed_ms < 3000) then
    return;
  end if;

  v_email := private.normalize_email(p_email);

  if p_interests is null or cardinality(p_interests) = 0
     or not (p_interests <@ array['newsletter', 'inventory']) then
    perform private.raise_field_error('Please choose at least one kind of update.', 'interests');
  end if;

  if (v_ip is not null and not private.hit_rate_limit('subscribe:ip:' || v_ip, 5, interval '1 hour'))
     or not private.hit_rate_limit('subscribe:email:' || v_email, 3, interval '1 hour') then
    perform private.raise_field_error('Too many sign-up attempts. Please try again in an hour.', 'form');
  end if;

  insert into public.subscribers (email, name, interests, source)
  values (v_email, nullif(left(btrim(p_name), 100), ''), p_interests, left(p_source, 50))
  on conflict (email) do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- submit_order_request(): pickup order request.
-- p_items: [{"plant_id": "<uuid>", "quantity": 3}, ...]
-- Prices come from the plants table, never from the client. Stock is not
-- decremented: these are requests, not paid orders.
-- ---------------------------------------------------------------------------
create function public.submit_order_request(
  p_name        text,
  p_email       text,
  p_phone       text,
  p_pickup_date date,
  p_items       jsonb,
  p_notes       text default null,
  p_website     text default null,
  p_elapsed_ms  integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today      date := (now() at time zone 'America/Los_Angeles')::date;
  v_email      text;
  v_name       text := btrim(coalesce(p_name, ''));
  v_phone      text := btrim(coalesce(p_phone, ''));
  v_ip         text := private.request_ip();
  v_closure    record;
  v_item       record;
  v_plant      record;
  v_ids        uuid[] := '{}';
  v_names      text[] := '{}';
  v_prices     integer[] := '{}';
  v_qtys       integer[] := '{}';
  v_subtotal   integer := 0;
  v_any_priced boolean := false;
  v_unpriced   boolean := false;
  v_order_id   uuid;
  v_ref        text;
begin
  -- Honeypot / timer: return a believable reference without storing anything.
  if coalesce(p_website, '') <> '' or (p_elapsed_ms is not null and p_elapsed_ms < 3000) then
    return jsonb_build_object('ref', 'DBTB-' || upper(substr(md5(random()::text), 1, 6)));
  end if;

  -- Customer details
  if length(v_name) not between 1 and 100 then
    perform private.raise_field_error('Please enter your name.', 'name');
  end if;
  v_email := private.normalize_email(p_email);
  if length(regexp_replace(v_phone, '\D', '', 'g')) not between 10 and 15 or length(v_phone) > 30 then
    perform private.raise_field_error('Please enter a phone number with area code.', 'phone');
  end if;
  if length(p_notes) > 1000 then
    perform private.raise_field_error('Notes can be up to 1,000 characters.', 'notes');
  end if;

  -- Pickup date: Thursday or Saturday, not past, within 6 weeks, not a closure
  if p_pickup_date is null or extract(isodow from p_pickup_date) not in (4, 6) then
    perform private.raise_field_error('Pickup is available on Thursdays and Saturdays only.', 'pickup_date');
  end if;
  if p_pickup_date < v_today then
    perform private.raise_field_error('That pickup date has already passed. Please choose another.', 'pickup_date');
  end if;
  if p_pickup_date > v_today + 42 then
    perform private.raise_field_error('Please choose a pickup date within the next 6 weeks.', 'pickup_date');
  end if;
  select * into v_closure from public.closures where closed_on = p_pickup_date;
  if found then
    perform private.raise_field_error(
      'The nursery is closed that day' || coalesce(' (' || v_closure.reason || ')', '')
        || '. Please choose another date.',
      'pickup_date');
  end if;

  -- Items
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    perform private.raise_field_error('Your pickup list is empty.', 'items');
  end if;
  if jsonb_array_length(p_items) > 50 then
    perform private.raise_field_error('Please request 50 different plants or fewer per order.', 'items');
  end if;

  begin
    for v_item in
      select x.plant_id, sum(x.quantity)::integer as quantity
      from jsonb_to_recordset(p_items) as x(plant_id uuid, quantity integer)
      group by x.plant_id
    loop
      if v_item.plant_id is null or v_item.quantity is null or v_item.quantity not between 1 and 200 then
        perform private.raise_field_error('Each plant quantity must be between 1 and 200.', 'items');
      end if;

      select p.id, p.common_name, p.price_cents, p.published, p.in_stock
        into v_plant
        from public.plants p
        where p.id = v_item.plant_id;

      if not found or not v_plant.published then
        perform private.raise_field_error(
          'A plant in your list is no longer available. Please remove it and try again.', 'items');
      end if;
      if not v_plant.in_stock then
        perform private.raise_field_error(
          v_plant.common_name || ' is out of stock. Please remove it from your list.', 'items');
      end if;

      v_ids    := v_ids || v_plant.id;
      v_names  := v_names || v_plant.common_name;
      v_prices := v_prices || v_plant.price_cents;
      v_qtys   := v_qtys || v_item.quantity;

      if v_plant.price_cents is null then
        v_unpriced := true;
      else
        v_any_priced := true;
        v_subtotal := v_subtotal + v_plant.price_cents * v_item.quantity;
      end if;
    end loop;
  exception
    when invalid_text_representation or datatype_mismatch or numeric_value_out_of_range then
      perform private.raise_field_error('Your pickup list could not be read. Please refresh and try again.', 'items');
  end;

  -- Rate limits run after validation so typos don't use up attempts.
  if (v_ip is not null and not private.hit_rate_limit('order:ip:' || v_ip, 5, interval '1 hour'))
     or not private.hit_rate_limit('order:email:' || v_email, 3, interval '1 day') then
    perform private.raise_field_error(
      'We''ve received several requests from you recently. Please call or email us to change an order.',
      'form');
  end if;

  -- Short human-friendly reference, no ambiguous characters (0/O, 1/I/L)
  loop
    select 'DBTB-' || string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::integer, 1), '')
      into v_ref
      from generate_series(1, 6);
    exit when not exists (select 1 from public.order_requests where public_ref = v_ref);
  end loop;

  insert into public.order_requests (
    public_ref, customer_name, email, phone, pickup_date, notes,
    subtotal_cents, has_unpriced_items
  ) values (
    v_ref, v_name, v_email, v_phone, p_pickup_date, nullif(btrim(p_notes), ''),
    case when v_any_priced then v_subtotal end, v_unpriced
  )
  returning id into v_order_id;

  insert into public.order_request_items (order_id, plant_id, plant_name_snapshot, unit_price_cents_snapshot, quantity)
  select v_order_id, i.id, i.name, i.price, i.qty
  from unnest(v_ids, v_names, v_prices, v_qtys) as i(id, name, price, qty);

  return jsonb_build_object(
    'ref', v_ref,
    'pickup_date', p_pickup_date,
    'subtotal_cents', case when v_any_priced then v_subtotal end,
    'has_unpriced_items', v_unpriced
  );
end;
$$;

-- Lock down execution: only the two public entry points are callable.
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.subscribe(text, text, text[], text, text, integer) from public;
revoke execute on function public.submit_order_request(text, text, text, date, jsonb, text, text, integer) from public;
grant execute on function public.subscribe(text, text, text[], text, text, integer) to anon, authenticated;
grant execute on function public.submit_order_request(text, text, text, date, jsonb, text, text, integer) to anon, authenticated;
