create or replace function private.get_namesia_admin_catalogue_export()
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
    'formatVersion', '1.0',
    'exportedAt', pg_catalog.now(),
    'names', coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'slug', n.slug,
          'display_name', n.display_name,
          'gender', n.gender,
          'profiles', coalesce((
            select pg_catalog.jsonb_agg(
              pg_catalog.jsonb_strip_nulls(
                pg_catalog.jsonb_build_object(
                  'version', p.version,
                  'schema_version', p.schema_version,
                  'status', p.status,
                  'created_at', p.created_at,
                  'published_at', p.published_at,
                  'content', pg_catalog.jsonb_strip_nulls(
                    pg_catalog.jsonb_build_object(
                      'introduction', p.introduction,
                      'origin', p.origin_text,
                      'history', p.history_text,
                      'usage', p.usage_text,
                      'symbolic_associations', (
                        select coalesce(
                          pg_catalog.jsonb_agg(
                            pg_catalog.jsonb_build_object(
                              'category', a.category,
                              'value', a.value,
                              'context_note', a.context_note
                            )
                            order by a.position
                          ),
                          '[]'::jsonb
                        )
                        from public.name_profile_associations a
                        where a.profile_id = p.id
                      )
                    )
                  )
                )
              )
              order by p.version desc
            )
            from public.name_profiles p
            where p.name_id = n.id
          ), '[]'::jsonb)
        )
        order by n.slug
      )
      from public.names n
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function private.get_namesia_admin_catalogue_export() from public, anon, authenticated;
grant execute on function private.get_namesia_admin_catalogue_export() to authenticated;

create or replace function public.get_namesia_admin_catalogue_export()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_catalogue_export();
$function$;

revoke all on function public.get_namesia_admin_catalogue_export() from public, anon;
grant execute on function public.get_namesia_admin_catalogue_export() to authenticated;

comment on function public.get_namesia_admin_catalogue_export() is
  'Exporte le catalogue complet, toutes ses versions et associations, sans donnée de compte ni métadonnée privée de génération. Réservé aux administrateurs.';