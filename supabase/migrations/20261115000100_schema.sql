-- Down by the Bay Nursery: core schema.
-- RLS policies live in the next migration; every table here gets RLS enabled there.

create schema if not exists extensions;
create extension if not exists citext with schema extensions;

-- Internal helpers that must never be exposed through the Data API.
create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.plant_type as enum (
  'wildflower_annual', 'perennial', 'grass_sedge', 'shrub', 'tree', 'vine', 'bulb'
);
create type public.water_need as enum ('low', 'moderate', 'high');
create type public.container_type as enum ('deepot', 'conetainer', 'other');
create type public.order_status as enum ('new', 'ready', 'picked_up', 'cancelled');
-- Unused until Stripe is added; every v1 order stays 'none'.
create type public.payment_status as enum ('none', 'pending', 'paid', 'refunded');

-- ---------------------------------------------------------------------------
-- Roles: admin access is granted by row here, never by "is logged in".
-- Rows are added by hand in the SQL editor after inviting the user.
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Plants
-- ---------------------------------------------------------------------------
create table public.plants (
  id                   uuid primary key default gen_random_uuid(),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  common_name          text not null check (length(btrim(common_name)) between 1 and 120),
  scientific_name      text check (length(scientific_name) <= 160),
  plant_type           public.plant_type,
  sun                  text[] check (sun <@ array['full', 'part', 'shade']::text[]),
  water                public.water_need,
  price_cents          integer check (price_cents between 0 and 100000),
  container            public.container_type,
  stock_count          integer check (stock_count >= 0),
  in_stock             boolean not null default true,
  featured             boolean not null default false,
  published            boolean not null default true,
  photo_path           text,
  photo_alt            text check (length(photo_alt) <= 200),
  description          text check (length(description) <= 2000),
  attracts_pollinators boolean,
  attracts_birds       boolean,
  wildlife_notes       text check (length(wildlife_notes) <= 500),
  -- true until the owner confirms scientific name, type, sun, water and wildlife.
  -- While true, the public catalog view hides those fields.
  needs_review         boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index plants_published_name_idx on public.plants (published, common_name);

-- Public read model. Runs with the view owner's rights so anon never needs
-- access to the plants table itself; it filters to published rows and masks
-- unreviewed facts so they can't be read through the API either.
create view public.plant_catalog
with (security_invoker = false) as
select
  p.id,
  p.slug,
  p.common_name,
  case when p.needs_review then null else p.scientific_name end      as scientific_name,
  case when p.needs_review then null else p.plant_type end           as plant_type,
  case when p.needs_review then null else p.sun end                  as sun,
  case when p.needs_review then null else p.water end                as water,
  case when p.needs_review then null else p.attracts_pollinators end as attracts_pollinators,
  case when p.needs_review then null else p.attracts_birds end       as attracts_birds,
  case when p.needs_review then null else p.wildlife_notes end       as wildlife_notes,
  p.price_cents,
  p.container,
  p.stock_count,
  p.in_stock,
  p.featured,
  p.photo_path,
  p.photo_alt,
  p.description,
  p.updated_at
from public.plants p
where p.published;

-- ---------------------------------------------------------------------------
-- Announcement banner and closures
-- ---------------------------------------------------------------------------
create table public.announcements (
  id         uuid primary key default gen_random_uuid(),
  message    text not null check (length(btrim(message)) between 1 and 280),
  link_url   text check (link_url ~ '^(https://|/)'),
  link_label text check (length(link_label) <= 60),
  active     boolean not null default false,
  starts_at  timestamptz,
  ends_at    timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

-- Days the nursery is closed even though it's normally open (e.g. event days).
create table public.closures (
  closed_on date primary key,
  reason    text check (length(reason) <= 140)
);

-- ---------------------------------------------------------------------------
-- Subscribers
-- ---------------------------------------------------------------------------
create table public.subscribers (
  id              uuid primary key default gen_random_uuid(),
  email           extensions.citext not null unique
                    check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name            text check (length(name) <= 100),
  interests       text[] not null default '{newsletter}'
                    check (interests <@ array['newsletter', 'inventory']::text[]),
  source          text check (length(source) <= 50),
  created_at      timestamptz not null default now(),
  unsubscribed_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Pickup order requests (no payment in v1; Stripe columns reserved)
-- ---------------------------------------------------------------------------
create table public.order_requests (
  id                         uuid primary key default gen_random_uuid(),
  public_ref                 text not null unique,
  customer_name              text not null check (length(btrim(customer_name)) between 1 and 100),
  email                      extensions.citext not null
                               check (length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone                      text not null check (length(phone) <= 30),
  pickup_date                date not null check (extract(isodow from pickup_date) in (4, 6)),
  notes                      text check (length(notes) <= 1000),
  status                     public.order_status not null default 'new',
  admin_notes                text check (length(admin_notes) <= 2000),
  -- Sum of priced items only. Null when no item has a price.
  subtotal_cents             integer check (subtotal_cents >= 0),
  -- When true the UI labels the total "estimated" and unpriced lines
  -- read "price confirmed at pickup".
  has_unpriced_items         boolean not null default false,
  payment_status             public.payment_status not null default 'none',
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id   text unique,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

create index order_requests_status_idx on public.order_requests (status, pickup_date);

create table public.order_request_items (
  id                        uuid primary key default gen_random_uuid(),
  order_id                  uuid not null references public.order_requests (id) on delete cascade,
  -- set null keeps order history if a plant is later deleted
  plant_id                  uuid references public.plants (id) on delete set null,
  plant_name_snapshot       text not null,
  unit_price_cents_snapshot integer check (unit_price_cents_snapshot >= 0),
  quantity                  integer not null check (quantity between 1 and 200),
  unique (order_id, plant_id)
);

-- ---------------------------------------------------------------------------
-- Rate limiting state for public forms (never exposed)
-- ---------------------------------------------------------------------------
create table private.form_rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, window_start)
);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger plants_set_updated_at before update on public.plants
  for each row execute function private.set_updated_at();
create trigger announcements_set_updated_at before update on public.announcements
  for each row execute function private.set_updated_at();
create trigger order_requests_set_updated_at before update on public.order_requests
  for each row execute function private.set_updated_at();
