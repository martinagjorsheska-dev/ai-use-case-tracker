-- 0003_keepalive.sql
-- A tiny function the scheduled GitHub Action (.github/workflows/keep-alive.yml) calls
-- every few days, so the free Supabase project never pauses for inactivity.
--
-- Safe to expose to logged-out visitors (anon):
--   * it returns the constant text 'ok' and reads no table
--   * SECURITY INVOKER: it runs with the caller's rights, so it can't reach any data
--     the caller couldn't already (anon still can't read any table, see 0002)
--   * empty search_path, so nothing can be slipped in through another schema
-- Called over the API as: POST /rest/v1/rpc/keepalive

create or replace function public.keepalive()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select 'ok'::text
$$;

revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
