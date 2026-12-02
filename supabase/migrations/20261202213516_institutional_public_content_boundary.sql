-- Expose only an explicitly published snapshot to public pages.
-- The draft remains private and there is intentionally no publish RPC in this migration.

alter table private.institutional_settings
  add column if not exists published_content jsonb
    check (published_content is null or pg_catalog.jsonb_typeof(published_content) = 'object'),
  add column if not exists published_at timestamptz;

comment on column private.institutional_settings.published_content is
  'Public snapshot only. NULL means institutional pages are not published; never expose draft_content.';
comment on column private.institutional_settings.published_at is
  'Timestamp of a future explicit publication; remains NULL until the owner verifies the information.';

grant usage on schema private to anon;

create or replace function private.get_public_institutional_content_impl()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select published_content
  from private.institutional_settings
  where id = 1;
$$;

revoke all on function private.get_public_institutional_content_impl() from public, anon, authenticated;
grant execute on function private.get_public_institutional_content_impl() to anon, authenticated;

create or replace function public.get_public_institutional_content()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.get_public_institutional_content_impl();
$$;

revoke all on function public.get_public_institutional_content() from public, anon, authenticated;
grant execute on function public.get_public_institutional_content() to anon, authenticated;

comment on function public.get_public_institutional_content() is
  'Returns only the explicitly published institutional snapshot. Never returns the private draft.';
