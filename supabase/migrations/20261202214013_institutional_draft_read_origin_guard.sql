-- Keep the institutional draft unavailable from public Preview deployments.
-- The API route forwards its own origin to this RPC; direct RPC callers are
-- subject to the same SQL-level production-origin check.

create or replace function private.get_admin_institutional_settings_impl()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_result jsonb;
begin
  if v_user_id is null or not exists (
    select 1
    from private.admin_users
    where user_id = v_user_id
  ) then
    raise exception 'Administrator access required'
      using errcode = '42501';
  end if;

  if not coalesce(private.is_namesia_production_origin(), false) then
    raise exception 'Institutional drafts can only be read from the production origin'
      using errcode = '42501';
  end if;

  select pg_catalog.jsonb_build_object(
    'content', draft_content,
    'updatedAt', updated_at
  )
  into v_result
  from private.institutional_settings
  where id = 1;

  return coalesce(
    v_result,
    pg_catalog.jsonb_build_object('content', '{}'::jsonb, 'updatedAt', null)
  );
end;
$$;

revoke all on function private.get_admin_institutional_settings_impl() from public, anon, authenticated;
grant execute on function private.get_admin_institutional_settings_impl() to authenticated;
