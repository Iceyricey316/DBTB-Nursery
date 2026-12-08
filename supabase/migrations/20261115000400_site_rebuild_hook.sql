-- Rebuild the static site when plants change, so new plants get pages and
-- deleted or unpublished plants lose theirs.
--
-- This is the same mechanism as a Supabase Database Webhook (a trigger that
-- POSTs with pg_net), but the Vercel deploy hook URL is read from Supabase
-- Vault at run time instead of being written into the trigger definition.
-- It never appears in client code or in this repo. Set it once with:
--
--   select vault.create_secret('<vercel deploy hook url>', 'vercel_deploy_hook_url');
--
-- UPDATEs that only touch price_cents, stock_count or in_stock skip the
-- rebuild: the site fetches those live, so the static pages don't change.

create extension if not exists pg_net;

create function private.request_site_rebuild()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url     text;
  v_changed boolean;
begin
  if tg_op = 'UPDATE' then
    select exists (
      select 1
      from new_rows n
      join old_rows o on o.id = n.id
      where (n.slug, n.common_name, n.scientific_name, n.plant_type, n.sun, n.water,
             n.container, n.featured, n.published, n.photo_path, n.photo_alt,
             n.description, n.attracts_pollinators, n.attracts_birds,
             n.wildlife_notes, n.needs_review)
        is distinct from
            (o.slug, o.common_name, o.scientific_name, o.plant_type, o.sun, o.water,
             o.container, o.featured, o.published, o.photo_path, o.photo_alt,
             o.description, o.attracts_pollinators, o.attracts_birds,
             o.wildlife_notes, o.needs_review)
    ) into v_changed;

    if not v_changed then
      return null;
    end if;
  end if;

  select decrypted_secret into v_url
  from vault.decrypted_secrets
  where name = 'vercel_deploy_hook_url'
  limit 1;

  if v_url is null then
    raise warning 'vercel_deploy_hook_url is not set in Vault; skipping site rebuild';
    return null;
  end if;

  -- pg_net is async: the request is queued and sent after commit,
  -- so a slow or failing Vercel never blocks the admin's save.
  perform net.http_post(
    url := v_url,
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return null;
end;
$$;

revoke execute on function private.request_site_rebuild() from public, anon, authenticated;

-- Statement-level, so a bulk edit of 100 plants triggers one rebuild, not 100.
-- (Postgres allows transition tables only on single-event triggers, hence three.)
create trigger plants_rebuild_after_insert
  after insert on public.plants
  for each statement execute function private.request_site_rebuild();

create trigger plants_rebuild_after_update
  after update on public.plants
  referencing old table as old_rows new table as new_rows
  for each statement execute function private.request_site_rebuild();

create trigger plants_rebuild_after_delete
  after delete on public.plants
  for each statement execute function private.request_site_rebuild();
