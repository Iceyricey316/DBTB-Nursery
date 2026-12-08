-- Row Level Security and grants.
-- Public (anon) can read: plant_catalog view, active announcements, closures.
-- Public can write only through submit_order_request() and subscribe()
-- (next migration). Admin = a row in user_roles, checked by is_admin().

alter table public.user_roles          enable row level security;
alter table public.plants              enable row level security;
alter table public.announcements       enable row level security;
alter table public.closures            enable row level security;
alter table public.subscribers         enable row level security;
alter table public.order_requests      enable row level security;
alter table public.order_request_items enable row level security;
alter table private.form_rate_limits   enable row level security;

-- ---------------------------------------------------------------------------
-- Role check
-- ---------------------------------------------------------------------------
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role in ('owner', 'staff')
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Grants: start from nothing, then add back exactly what each role needs.
-- Supabase's default privileges grant ALL to anon/authenticated, so revoke.
-- ---------------------------------------------------------------------------
revoke all on public.user_roles, public.plants, public.plant_catalog, public.announcements,
  public.closures, public.subscribers, public.order_requests, public.order_request_items
  from anon, authenticated;
revoke all on schema private from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;

grant select on public.plant_catalog to anon, authenticated;
grant select on public.announcements, public.closures to anon;

grant select on public.user_roles to authenticated;
grant select, insert, update, delete on public.plants, public.announcements, public.closures
  to authenticated;
grant select, update, delete on public.subscribers to authenticated;
grant select on public.order_requests, public.order_request_items to authenticated;
-- Admins change order status and notes only; customer details stay as submitted.
grant update (status, admin_notes) on public.order_requests to authenticated;

-- ---------------------------------------------------------------------------
-- Policies
-- ---------------------------------------------------------------------------

-- user_roles: a signed-in user can see only their own role (used by the admin guard).
create policy user_roles_select_own on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

-- plants: admin only. The public reads through plant_catalog.
create policy plants_admin_select on public.plants
  for select to authenticated using ((select public.is_admin()));
create policy plants_admin_insert on public.plants
  for insert to authenticated with check ((select public.is_admin()));
create policy plants_admin_update on public.plants
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy plants_admin_delete on public.plants
  for delete to authenticated using ((select public.is_admin()));

-- announcements: anyone sees the active one(s) in their date window.
create policy announcements_public_read on public.announcements
  for select to anon, authenticated
  using (
    active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );
create policy announcements_admin_select on public.announcements
  for select to authenticated using ((select public.is_admin()));
create policy announcements_admin_insert on public.announcements
  for insert to authenticated with check ((select public.is_admin()));
create policy announcements_admin_update on public.announcements
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy announcements_admin_delete on public.announcements
  for delete to authenticated using ((select public.is_admin()));

-- closures: public read, admin write.
create policy closures_public_read on public.closures
  for select to anon, authenticated using (true);
create policy closures_admin_insert on public.closures
  for insert to authenticated with check ((select public.is_admin()));
create policy closures_admin_update on public.closures
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy closures_admin_delete on public.closures
  for delete to authenticated using ((select public.is_admin()));

-- subscribers: admin only (public inserts go through subscribe()).
create policy subscribers_admin_select on public.subscribers
  for select to authenticated using ((select public.is_admin()));
create policy subscribers_admin_update on public.subscribers
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy subscribers_admin_delete on public.subscribers
  for delete to authenticated using ((select public.is_admin()));

-- order requests: admin read + status update (public inserts go through submit_order_request()).
create policy order_requests_admin_select on public.order_requests
  for select to authenticated using ((select public.is_admin()));
create policy order_requests_admin_update on public.order_requests
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy order_request_items_admin_select on public.order_request_items
  for select to authenticated using ((select public.is_admin()));

-- private.form_rate_limits: RLS on with no policies; only security definer functions touch it.
