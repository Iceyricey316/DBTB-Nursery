-- Raise the deploy hook request timeout from pg_net's default 5000 ms to 15000 ms.
-- The 2026-12-07 test: Vercel started the deployment, but net._http_response
-- logged "Timeout of 5000 ms reached" because Vercel answered after 5 s.
-- Only change from 20261115000400: timeout_milliseconds in net.http_post.
-- create or replace keeps the function's owner, grants and the three triggers.

create or replace function private.request_site_rebuild()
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
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000
  );
  return null;
end;
$$;

-- Same as 20261115000400 (create or replace keeps grants; restated for safety).
revoke execute on function private.request_site_rebuild() from public, anon, authenticated;
