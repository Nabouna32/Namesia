create or replace function private.is_namesia_production_origin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select
    current_setting('request.headers', true)::jsonb ->> 'origin' = s.production_origin
  from public.namesia_settings s
  where s.id = 1;
$$;

revoke all on function private.is_namesia_production_origin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_namesia_production_origin() to authenticated;

alter policy "Administrateurs : création de prénoms"
on public.names
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

alter policy "Administrateurs : modification des prénoms"
on public.names
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
)
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

alter policy "Administrateurs : création de versions"
on public.name_profiles
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

alter policy "Administrateurs : modification des versions"
on public.name_profiles
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
)
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

alter policy "admin_insert_profile_associations"
on public.name_profile_associations
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);
