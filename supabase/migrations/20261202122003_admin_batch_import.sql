create or replace function public.import_name_profiles_batch(p_fiches jsonb)
returns table(profile_id uuid, version integer, slug text, display_name text)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_fiche jsonb;
  v_identity jsonb;
  v_seen_slugs text[] := array[]::text[];
  v_slug text;
  v_display_name text;
  v_gender text;
  v_schema_version text;
begin
  if not exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  ) then
    raise exception 'Accès administrateur requis.'
      using errcode = '42501';
  end if;

  if pg_catalog.jsonb_typeof(p_fiches) is distinct from 'array' then
    raise exception 'Le lot doit être un tableau JSON.'
      using errcode = '22023';
  end if;

  if pg_catalog.jsonb_array_length(p_fiches) not between 1 and 20 then
    raise exception 'Un lot doit contenir entre 1 et 20 fiches.'
      using errcode = '22023';
  end if;

  for v_fiche in
    select item.value
    from pg_catalog.jsonb_array_elements(p_fiches) as item(value)
  loop
    if pg_catalog.jsonb_typeof(v_fiche) is distinct from 'object'
      or not (v_fiche ?& array['schema_version', 'identity', 'content'])
      or (v_fiche - 'schema_version' - 'identity' - 'content') <> '{}'::jsonb
    then
      raise exception 'Une fiche du lot ne respecte pas le contrat JSON Namesia.'
        using errcode = '22023';
    end if;

    v_identity := v_fiche -> 'identity';
    if pg_catalog.jsonb_typeof(v_identity) is distinct from 'object'
      or not (v_identity ?& array['slug', 'display_name', 'gender'])
      or (v_identity - 'slug' - 'display_name' - 'gender') <> '{}'::jsonb
    then
      raise exception 'L’identité d’une fiche du lot est invalide.'
        using errcode = '22023';
    end if;

    v_slug := v_identity ->> 'slug';
    v_display_name := v_identity ->> 'display_name';
    v_gender := v_identity ->> 'gender';
    v_schema_version := v_fiche ->> 'schema_version';

    if v_slug = any(v_seen_slugs) then
      raise exception 'Le lot contient plusieurs fiches pour le même slug.'
        using errcode = '22023';
    end if;

    v_seen_slugs := pg_catalog.array_append(v_seen_slugs, v_slug);

    return query
      select imported.profile_id, imported.version, v_slug, v_display_name
      from public.import_name_profile(
        v_slug,
        v_display_name,
        v_gender,
        v_fiche -> 'content',
        v_schema_version
      ) as imported;
  end loop;
end;
$function$;

revoke all on function public.import_name_profiles_batch(jsonb) from public, anon;
grant execute on function public.import_name_profiles_batch(jsonb) to authenticated;

comment on function public.import_name_profiles_batch(jsonb) is
  'Importe atomiquement de 1 à 20 fiches Namesia en brouillon. Réservé aux administrateurs et sans publication automatique.';

notify pgrst, 'reload schema';