-- Add an explicit, reversible publication boundary for institutional information.
-- Only verified administrator-approved fields are copied to the public snapshot.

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
    'updatedAt', updated_at,
    'publishedAt', published_at
  )
  into v_result
  from private.institutional_settings
  where id = 1;

  return v_result;
end;
$$;

create or replace function private.publish_admin_institutional_settings_impl(p_confirmed boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_draft jsonb;
  v_missing text[];
  v_published jsonb;
  v_published_at timestamptz;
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
    raise exception 'Institutional content can only be published from the production origin'
      using errcode = '42501';
  end if;

  if p_confirmed is distinct from true then
    raise exception 'Explicit publication confirmation is required'
      using errcode = '22023';
  end if;

  select draft_content
  into v_draft
  from private.institutional_settings
  where id = 1
  for update;

  if not found then
    raise exception 'Institutional draft is unavailable'
      using errcode = 'P0002';
  end if;

  select pg_catalog.array_agg(required.key order by required.key)
  into v_missing
  from pg_catalog.unnest(array[
    'siteName',
    'siteTagline',
    'aboutDescription',
    'publisherType',
    'publisherName',
    'publisherAddress',
    'publicationDirectorName',
    'publicationDirectorRole',
    'hostingProviderName',
    'hostingProviderAddress',
    'publicContactEmail',
    'intellectualPropertyHolder',
    'thirdPartyCredits',
    'privacyController',
    'privacyContactEmail',
    'processingPurposes',
    'dataCategories',
    'retentionPeriods',
    'rightsExerciseChannel',
    'thirdPartyProcessors',
    'cookiesAndTrackers'
  ]::text[]) as required(key)
  where nullif(pg_catalog.btrim(v_draft ->> required.key), '') is null;

  if v_missing is not null then
    raise exception 'Required institutional fields are missing: %',
      pg_catalog.array_to_string(v_missing, ', ')
      using errcode = '22023';
  end if;

  if (nullif(pg_catalog.btrim(v_draft ->> 'dpoName'), '') is null)
     <> (nullif(pg_catalog.btrim(v_draft ->> 'dpoEmail'), '') is null) then
    raise exception 'DPO name and email must both be completed or both remain empty'
      using errcode = '22023';
  end if;

  v_published := pg_catalog.jsonb_build_object(
    'siteName', v_draft -> 'siteName',
    'siteTagline', v_draft -> 'siteTagline',
    'aboutDescription', v_draft -> 'aboutDescription',
    'publisherType', v_draft -> 'publisherType',
    'publisherName', v_draft -> 'publisherName',
    'publisherAddress', v_draft -> 'publisherAddress',
    'publicationDirectorName', v_draft -> 'publicationDirectorName',
    'publicationDirectorRole', v_draft -> 'publicationDirectorRole',
    'hostingProviderName', v_draft -> 'hostingProviderName',
    'hostingProviderAddress', v_draft -> 'hostingProviderAddress',
    'hostingProviderPhone', v_draft -> 'hostingProviderPhone',
    'hostingProviderEmail', v_draft -> 'hostingProviderEmail',
    'publicContactEmail', v_draft -> 'publicContactEmail',
    'intellectualPropertyHolder', v_draft -> 'intellectualPropertyHolder',
    'thirdPartyCredits', v_draft -> 'thirdPartyCredits',
    'privacyController', v_draft -> 'privacyController',
    'privacyContactEmail', v_draft -> 'privacyContactEmail',
    'dpoName', v_draft -> 'dpoName',
    'dpoEmail', v_draft -> 'dpoEmail',
    'processingPurposes', v_draft -> 'processingPurposes',
    'dataCategories', v_draft -> 'dataCategories',
    'retentionPeriods', v_draft -> 'retentionPeriods',
    'rightsExerciseChannel', v_draft -> 'rightsExerciseChannel',
    'thirdPartyProcessors', v_draft -> 'thirdPartyProcessors',
    'cookiesAndTrackers', v_draft -> 'cookiesAndTrackers'
  );

  update private.institutional_settings
  set published_content = v_published,
      published_at = pg_catalog.now()
  where id = 1
  returning published_at into v_published_at;

  return pg_catalog.jsonb_build_object('publishedAt', v_published_at);
end;
$$;

create or replace function private.unpublish_admin_institutional_settings_impl(p_confirmed boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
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
    raise exception 'Institutional content can only be unpublished from the production origin'
      using errcode = '42501';
  end if;

  if p_confirmed is distinct from true then
    raise exception 'Explicit unpublication confirmation is required'
      using errcode = '22023';
  end if;

  update private.institutional_settings
  set published_content = null,
      published_at = null
  where id = 1;

  if not found then
    raise exception 'Institutional settings are unavailable'
      using errcode = 'P0002';
  end if;

  return pg_catalog.jsonb_build_object('publishedAt', null);
end;
$$;

revoke all on function private.publish_admin_institutional_settings_impl(boolean) from public, anon, authenticated;
revoke all on function private.unpublish_admin_institutional_settings_impl(boolean) from public, anon, authenticated;
grant execute on function private.publish_admin_institutional_settings_impl(boolean) to authenticated;
grant execute on function private.unpublish_admin_institutional_settings_impl(boolean) to authenticated;

create or replace function public.publish_admin_institutional_settings(p_confirmed boolean)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.publish_admin_institutional_settings_impl(p_confirmed);
$$;

create or replace function public.unpublish_admin_institutional_settings(p_confirmed boolean)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.unpublish_admin_institutional_settings_impl(p_confirmed);
$$;

revoke all on function public.publish_admin_institutional_settings(boolean) from public, anon, authenticated;
revoke all on function public.unpublish_admin_institutional_settings(boolean) from public, anon, authenticated;
grant execute on function public.publish_admin_institutional_settings(boolean) to authenticated;
grant execute on function public.unpublish_admin_institutional_settings(boolean) to authenticated;

comment on function public.publish_admin_institutional_settings(boolean) is
  'Publishes the explicitly confirmed institutional draft after completeness checks, for an administrator on the production origin.';
comment on function public.unpublish_admin_institutional_settings(boolean) is
  'Removes the public institutional snapshot after explicit administrator confirmation on the production origin.';
