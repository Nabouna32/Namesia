create or replace function private.restore_namesia_admin_catalogue(p_backup jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_name jsonb; v_profile jsonb; v_content jsonb; v_association jsonb;
  v_slug text; v_name_id uuid; v_profile_id uuid; v_gender text; v_status text;
  v_version integer; v_versions integer[]; v_published_count integer; v_position integer;
  v_created_at timestamptz; v_published_at timestamptz;
  v_names_restored integer := 0; v_names_skipped integer := 0;
  v_profiles_restored integer := 0; v_associations_restored integer := 0;
begin
  if v_user_id is null or not exists (select 1 from private.admin_users a where a.user_id = v_user_id) then
    raise exception 'Accès administrateur requis.' using errcode = '42501';
  end if;
  if (select private.is_namesia_production_origin()) is distinct from true then
    raise exception 'La restauration est réservée à l’origine de production.' using errcode = '42501';
  end if;
  if pg_catalog.jsonb_typeof(p_backup) is distinct from 'object'
    or not (p_backup ?& array['formatVersion', 'exportedAt', 'names'])
    or (p_backup - 'formatVersion' - 'exportedAt' - 'names') <> '{}'::jsonb
    or p_backup ->> 'formatVersion' is distinct from '1.0'
    or pg_catalog.jsonb_typeof(p_backup -> 'exportedAt') is distinct from 'string'
    or pg_catalog.jsonb_typeof(p_backup -> 'names') is distinct from 'array' then
    raise exception 'Le fichier ne respecte pas le format de sauvegarde Namesia 1.0.' using errcode = '22023';
  end if;
  perform (p_backup ->> 'exportedAt')::timestamptz;
  if pg_catalog.jsonb_array_length(p_backup -> 'names') > 10000 then
    raise exception 'La sauvegarde dépasse la limite de 10 000 prénoms.' using errcode = '22023';
  end if;
  if exists (
    select 1 from pg_catalog.jsonb_array_elements(p_backup -> 'names') item(value)
    group by item.value ->> 'slug' having pg_catalog.count(*) > 1
  ) then raise exception 'La sauvegarde contient plusieurs fois le même slug.' using errcode = '22023'; end if;

  for v_name in select item.value from pg_catalog.jsonb_array_elements(p_backup -> 'names') item(value) loop
    if pg_catalog.jsonb_typeof(v_name) is distinct from 'object'
      or not (v_name ?& array['slug', 'display_name', 'gender', 'profiles'])
      or (v_name - 'slug' - 'display_name' - 'gender' - 'profiles') <> '{}'::jsonb
      or pg_catalog.jsonb_typeof(v_name -> 'slug') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_name -> 'display_name') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_name -> 'gender') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_name -> 'profiles') is distinct from 'array' then
      raise exception 'Une identité de prénom ne respecte pas le format de sauvegarde.' using errcode = '22023';
    end if;
    v_slug := v_name ->> 'slug'; v_gender := v_name ->> 'gender';
    if v_slug = '' or v_name ->> 'display_name' = '' or v_gender not in ('feminin','masculin','mixte','inconnu') then
      raise exception 'Une identité de prénom contient une valeur invalide.' using errcode = '22023';
    end if;
    if exists (select 1 from public.names n where n.slug = v_slug) then
      v_names_skipped := v_names_skipped + 1; continue;
    end if;
    insert into public.names (slug, display_name, gender) values (v_slug, v_name ->> 'display_name', v_gender) returning id into v_name_id;
    v_versions := array[]::integer[]; v_published_count := 0;

    for v_profile in select item.value from pg_catalog.jsonb_array_elements(v_name -> 'profiles') item(value) loop
      if pg_catalog.jsonb_typeof(v_profile) is distinct from 'object'
        or not (v_profile ?& array['version','schema_version','status','created_at','content'])
        or (v_profile - 'version' - 'schema_version' - 'status' - 'created_at' - 'published_at' - 'content') <> '{}'::jsonb
        or pg_catalog.jsonb_typeof(v_profile -> 'version') is distinct from 'number'
        or pg_catalog.jsonb_typeof(v_profile -> 'schema_version') is distinct from 'string'
        or pg_catalog.jsonb_typeof(v_profile -> 'status') is distinct from 'string'
        or pg_catalog.jsonb_typeof(v_profile -> 'created_at') is distinct from 'string'
        or pg_catalog.jsonb_typeof(v_profile -> 'content') is distinct from 'object' then
        raise exception 'Une version de la sauvegarde ne respecte pas le format attendu.' using errcode = '22023';
      end if;
      if (v_profile ->> 'version')::numeric < 1
        or (v_profile ->> 'version')::numeric > 2147483647
        or trunc((v_profile ->> 'version')::numeric) <> (v_profile ->> 'version')::numeric then
        raise exception 'Le numéro de version doit être un entier positif valide.' using errcode = '22023';
      end if;
      v_version := (v_profile ->> 'version')::integer; v_status := v_profile ->> 'status'; v_content := v_profile -> 'content';
      if v_version < 1 or v_version = any(v_versions) or v_profile ->> 'schema_version' = ''
        or v_status not in ('brouillon','publie','archive') then
        raise exception 'Une version contient un numéro, un schéma ou un statut invalide.' using errcode = '22023';
      end if;
      v_versions := pg_catalog.array_append(v_versions, v_version);
      if pg_catalog.jsonb_typeof(v_content -> 'introduction') is distinct from 'string'
        or pg_catalog.jsonb_typeof(v_content -> 'symbolic_associations') is distinct from 'array'
        or (v_content - 'introduction' - 'origin' - 'history' - 'usage' - 'symbolic_associations') <> '{}'::jsonb then
        raise exception 'Le contenu d’une version ne respecte pas le format de sauvegarde.' using errcode = '22023';
      end if;
      if v_profile ? 'published_at' and pg_catalog.jsonb_typeof(v_profile -> 'published_at') not in ('string','null') then
        raise exception 'La date de publication d’une version est invalide.' using errcode = '22023';
      end if;
      v_created_at := (v_profile ->> 'created_at')::timestamptz;
      v_published_at := case when v_profile ->> 'published_at' is null then null else (v_profile ->> 'published_at')::timestamptz end;
      if v_status = 'publie' then
        v_published_count := v_published_count + 1;
        if v_published_count > 1 or v_published_at is null then
          raise exception 'Une sauvegarde ne peut contenir qu’une version publiée par prénom.' using errcode = '22023';
        end if;
      end if;
      insert into public.name_profiles (name_id,version,schema_version,status,created_at,published_at,introduction,origin_text,history_text,usage_text)
      values (v_name_id,v_version,v_profile ->> 'schema_version',v_status,v_created_at,v_published_at,
        v_content ->> 'introduction',v_content ->> 'origin',v_content ->> 'history',v_content ->> 'usage')
      returning id into v_profile_id;
      v_profiles_restored := v_profiles_restored + 1; v_position := 0;
      if pg_catalog.jsonb_array_length(v_content -> 'symbolic_associations') > 12 then
        raise exception 'Une version dépasse le nombre maximal d’associations.' using errcode = '22023';
      end if;
      for v_association in select item.value from pg_catalog.jsonb_array_elements(v_content -> 'symbolic_associations') item(value) loop
        if pg_catalog.jsonb_typeof(v_association) is distinct from 'object'
          or not (v_association ?& array['category','value','context_note'])
          or (v_association - 'category' - 'value' - 'context_note') <> '{}'::jsonb
          or pg_catalog.jsonb_typeof(v_association -> 'category') is distinct from 'string'
          or pg_catalog.jsonb_typeof(v_association -> 'value') is distinct from 'string'
          or pg_catalog.jsonb_typeof(v_association -> 'context_note') is distinct from 'string' then
          raise exception 'Une association symbolique ne respecte pas le format de sauvegarde.' using errcode = '22023';
        end if;
        insert into public.name_profile_associations (profile_id,"position",category,value,context_note)
        values (v_profile_id,v_position,v_association ->> 'category',v_association ->> 'value',v_association ->> 'context_note');
        v_position := v_position + 1; v_associations_restored := v_associations_restored + 1;
      end loop;
    end loop;
    v_names_restored := v_names_restored + 1;
  end loop;
  return pg_catalog.jsonb_build_object('namesRestored',v_names_restored,'namesSkipped',v_names_skipped,
    'profilesRestored',v_profiles_restored,'associationsRestored',v_associations_restored);
end;
$function$;
revoke all on function private.restore_namesia_admin_catalogue(jsonb) from public,anon,authenticated;
grant execute on function private.restore_namesia_admin_catalogue(jsonb) to authenticated;
create or replace function public.restore_namesia_admin_catalogue(p_backup jsonb)
returns jsonb language sql security invoker set search_path = '' as $function$
  select private.restore_namesia_admin_catalogue(p_backup);
$function$;
revoke all on function public.restore_namesia_admin_catalogue(jsonb) from public,anon;
grant execute on function public.restore_namesia_admin_catalogue(jsonb) to authenticated;
comment on function public.restore_namesia_admin_catalogue(jsonb) is
  'Restaure de manière additive les prénoms absents depuis une sauvegarde Namesia 1.0. Les slugs déjà présents sont ignorés, sans modification ni suppression de données existantes. Les versions, statuts et associations sont conservés ; la transaction est atomique.';
notify pgrst, 'reload schema';