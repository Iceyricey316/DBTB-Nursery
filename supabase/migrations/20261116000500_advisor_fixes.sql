-- Fixes from the Supabase advisors (supabase db advisors --linked).
-- Findings left alone on purpose are explained at the bottom.

-- 1. extension_in_public (0014): pg_net was installed in public.
--    pg_net isn't relocatable, so reinstall it in the extensions schema. Its
--    functions live in the net schema either way, and request_site_rebuild()
--    resolves net.http_post at run time, so nothing else needs to change.
drop extension if exists pg_net;
create extension if not exists pg_net with schema extensions;

-- 2. unindexed_foreign_keys (0001): order_request_items.plant_id.
create index order_request_items_plant_id_idx on public.order_request_items (plant_id);

-- 3. multiple_permissive_policies (0006): signed-in users had two SELECT
--    policies on announcements. Merge them into one per role; same access.
drop policy announcements_public_read on public.announcements;
drop policy announcements_admin_select on public.announcements;

create policy announcements_anon_read on public.announcements
  for select to anon
  using (
    active
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

create policy announcements_authenticated_read on public.announcements
  for select to authenticated
  using (
    (
      active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now())
    )
    or (select public.is_admin())
  );

-- Left as-is, by design:
-- - security_definer_view on public.plant_catalog: it's how unreviewed facts
--   stay hidden (change #7). anon has no grant on public.plants; the view
--   filters to published rows and masks needs_review fields itself.
-- - anon/authenticated can execute submit_order_request() and subscribe():
--   these are the public form endpoints. They validate input and rate-limit.
-- - authenticated can execute is_admin(): the RLS policies call it as the
--   signed-in user, and it only reports on the caller.
-- - rls_enabled_no_policy on private.form_rate_limits: deny-all is the
--   intent; only the security definer form functions touch it, and the
--   private schema isn't exposed through the API.
