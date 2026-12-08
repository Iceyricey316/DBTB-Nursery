-- One-time check that private.request_ip() can't be spoofed on our project.
-- NOT a migration. Run in the SQL editor, test, then run the DROP at the bottom.
--
-- RESULT (2026-11-16, project qzclcvjdtgcgediimael): PASS.
--   - Forged X-Forwarded-For values are prepended ("6.6.6.6,<real ip>"), so the
--     first entry is client-controlled; request_ip() never uses it.
--   - A client-sent CF-Connecting-IP is rejected by Cloudflare (error 1000).
--   - resolved_ip was the real client IP in every case. Probe dropped afterwards.
--
-- 1. Create the probe:
create function public.ip_header_probe()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'cf_connecting_ip', current_setting('request.headers', true)::json ->> 'cf-connecting-ip',
    'x_forwarded_for',  current_setting('request.headers', true)::json ->> 'x-forwarded-for',
    'resolved_ip',      private.request_ip()
  );
$$;
grant execute on function public.ip_header_probe() to anon;

-- 2. From a terminal, call it with forged headers:
--
--   curl -s "$VITE_SUPABASE_URL/rest/v1/rpc/ip_header_probe" \
--     -H "apikey: $VITE_SUPABASE_PUBLISHABLE_KEY" -H "Content-Type: application/json" \
--     -H "CF-Connecting-IP: 6.6.6.6" -H "X-Forwarded-For: 6.6.6.6" -d '{}'
--
--    Pass: resolved_ip is your real public IP (compare with `curl -s ifconfig.me`),
--          not 6.6.6.6.
--    Fail: resolved_ip is 6.6.6.6. Then the IP limit must not rely on headers;
--          keep the per-email limits and add Cloudflare Turnstile instead.
--
-- 3. Remove the probe:
-- drop function public.ip_header_probe();
