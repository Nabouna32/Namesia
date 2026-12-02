-- Keep the public contract extensible while exposing only the published snapshot.
-- A NULL snapshot remains a NULL RPC result; the private draft is never returned.

create or replace function private.get_public_institutional_content_impl()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select case
    when published_content is null then null
    else pg_catalog.jsonb_build_object(
      'content', published_content,
      'publishedAt', published_at
    )
  end
  from private.institutional_settings
  where id = 1;
$$;

revoke all on function private.get_public_institutional_content_impl() from public, anon, authenticated;
grant execute on function private.get_public_institutional_content_impl() to anon, authenticated;
