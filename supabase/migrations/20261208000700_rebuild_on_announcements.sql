-- Rebuild the site when announcements or closures change (Phase 2, D4).
-- The banner and closure dates are built into every page so nothing jumps
-- when the page loads; the browser also re-checks them, which covers
-- announcements whose start/end time passes between builds.
--
-- Separate trigger function from private.request_site_rebuild(): that one
-- compares plant columns, and these tables have no live-only fields, so any
-- change rebuilds. Same Vault secret and the same 15 s timeout (migration 600).

create function private.request_site_rebuild_on_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
begin
  select decrypted_secret into v_url
  from vault.decrypted_secrets
  where name = 'vercel_deploy_hook_url'
  limit 1;

  if v_url is null then
    raise warning 'vercel_deploy_hook_url is not set in Vault; skipping site rebuild';
    return null;
  end if;

  -- Async: queued now, sent after commit, never blocks the admin's save.
  perform net.http_post(
    url := v_url,
    body := '{}'::jsonb,
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000
  );
  return null;
end;
$$;

revoke execute on function private.request_site_rebuild_on_change() from public, anon, authenticated;

-- One rebuild per statement, so a bulk edit doesn't queue many deploys.
create trigger announcements_rebuild
  after insert or update or delete on public.announcements
  for each statement execute function private.request_site_rebuild_on_change();

create trigger closures_rebuild
  after insert or update or delete on public.closures
  for each statement execute function private.request_site_rebuild_on_change();
