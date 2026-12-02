create or replace function private.get_namesia_admin_catalogue_health()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null or not exists (
    select 1
    from private.admin_users a
    where a.user_id = v_user_id
  ) then
    raise exception 'Accès administrateur requis.'
      using errcode = '42501';
  end if;

  return pg_catalog.jsonb_build_object(
    'totalNames', (
      select pg_catalog.count(*)::bigint
      from public.names
    ),
    'publishedProfiles', (
      select pg_catalog.count(*)::bigint
      from public.name_profiles p
      where p.status = 'publie'
        and p.published_at is not null
    ),
    'draftProfiles', (
      select pg_catalog.count(*)::bigint
      from public.name_profiles p
      where p.status = 'brouillon'
    ),
    'archivedProfiles', (
      select pg_catalog.count(*)::bigint
      from public.name_profiles p
      where p.status = 'archive'
    ),
    'namesWithoutPublishedProfile', (
      select pg_catalog.count(*)::bigint
      from public.names n
      where not exists (
        select 1
        from public.name_profiles p
        where p.name_id = n.id
          and p.status = 'publie'
          and p.published_at is not null
      )
    ),
    'namesWithoutAnyProfile', (
      select pg_catalog.count(*)::bigint
      from public.names n
      where not exists (
        select 1
        from public.name_profiles p
        where p.name_id = n.id
      )
    )
  );
end;
$function$;

revoke all on function private.get_namesia_admin_catalogue_health() from public, anon, authenticated;
grant execute on function private.get_namesia_admin_catalogue_health() to authenticated;

create or replace function public.get_namesia_admin_catalogue_health()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_catalogue_health();
$function$;

revoke all on function public.get_namesia_admin_catalogue_health() from public, anon;
grant execute on function public.get_namesia_admin_catalogue_health() to authenticated;

comment on function public.get_namesia_admin_catalogue_health() is
  'Retourne les volumes agrégés du catalogue et de ses versions, réservés aux administrateurs et sans données personnelles.';