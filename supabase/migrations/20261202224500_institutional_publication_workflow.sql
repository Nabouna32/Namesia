-- Publish institutional information only after an explicit production-admin action.
-- The public snapshot is a whitelist; the private draft is never exposed.

alter table private.institutional_settings
  add column if not exists published_by uuid references auth.users(id) on delete set null;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'institutional_settings_publication_timestamp_check'
      and conrelid = 'private.institutional_settings'::regclass
  ) then
    alter table private.institutional_settings
      add constraint institutional_settings_publication_timestamp_check
      check ((published_content is null) = (published_at is null));
  end if;
end;
$$;

comment on column private.institutional_settings.published_by is
  'Private administrator identity that explicitly published the current public snapshot.';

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
    'publishedAt', published_at,
    'isPublished', published_content is not null,
    'hasUnpublishedChanges',
      published_content is not null and draft_content is distinct from published_content
  )
  into v_result
  from private.institutional_settings
  where id = 1;

  return coalesce(
    v_result,
    pg_catalog.jsonb_build_object(
      'content', '{}'::jsonb,
      'updatedAt', null,
      'publishedAt', null,
      'isPublished', false,
      'hasUnpublishedChanges', false
    )
  );
end;
$$;

create or replace function private.publish_admin_institutional_settings_impl(p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_draft jsonb;
  v_public jsonb;
  v_missing text[];
  v_dpo_name text;
  v_dpo_email text;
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

  if p_confirmation is distinct from 'PUBLIER' then
    raise exception 'Explicit publication confirmation is required'
      using errcode = '22023';
  end if;

  select draft_content
  into v_draft
  from private.institutional_settings
  where id = 1
  for update;

  if not found or pg_catalog.jsonb_typeof(v_draft) is distinct from 'object' then
    raise exception 'Institutional draft is unavailable'
      using errcode = '22023';
  end if;

  select coalesce(pg_catalog.array_agg(required.field_key), array[]::text[])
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
    'privacyController',
    'privacyContactEmail',
    'processingPurposes',
    'dataCategories',
    'retentionPeriods',
    'rightsExerciseChannel',
    'thirdPartyProcessors',
    'cookiesAndTrackers'
  ]::text[]) as required(field_key)
  where nullif(pg_catalog.btrim(v_draft ->> required.field_key), '') is null;

  if nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderPhone'), '') is null
    and nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderEmail'), '') is null
  then
    v_missing := pg_catalog.array_append(v_missing, 'hostingProviderPhone or hostingProviderEmail');
  end if;

  v_dpo_name := nullif(pg_catalog.btrim(v_draft ->> 'dpoName'), '');
  v_dpo_email := nullif(pg_catalog.btrim(v_draft ->> 'dpoEmail'), '');
  if (v_dpo_name is null) is distinct from (v_dpo_email is null) then
    raise exception 'DPO name and email must either both be provided or both be empty'
      using errcode = '22023';
  end if;

  if pg_catalog.cardinality(v_missing) > 0 then
    raise exception 'Institutional draft is incomplete: %', pg_catalog.array_to_string(v_missing, ', ')
      using errcode = '22023';
  end if;

  v_public := pg_catalog.jsonb_strip_nulls(pg_catalog.jsonb_build_object(
    'siteName', nullif(pg_catalog.btrim(v_draft ->> 'siteName'), ''),
    'siteTagline', nullif(pg_catalog.btrim(v_draft ->> 'siteTagline'), ''),
    'aboutDescription', nullif(pg_catalog.btrim(v_draft ->> 'aboutDescription'), ''),
    'publisherType', nullif(pg_catalog.btrim(v_draft ->> 'publisherType'), ''),
    'publisherName', nullif(pg_catalog.btrim(v_draft ->> 'publisherName'), ''),
    'publisherAddress', nullif(pg_catalog.btrim(v_draft ->> 'publisherAddress'), ''),
    'publicationDirectorName', nullif(pg_catalog.btrim(v_draft ->> 'publicationDirectorName'), ''),
    'publicationDirectorRole', nullif(pg_catalog.btrim(v_draft ->> 'publicationDirectorRole'), ''),
    'hostingProviderName', nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderName'), ''),
    'hostingProviderAddress', nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderAddress'), ''),
    'hostingProviderPhone', nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderPhone'), ''),
    'hostingProviderEmail', nullif(pg_catalog.btrim(v_draft ->> 'hostingProviderEmail'), ''),
    'publicContactEmail', nullif(pg_catalog.btrim(v_draft ->> 'publicContactEmail'), ''),
    'intellectualPropertyHolder', nullif(pg_catalog.btrim(v_draft ->> 'intellectualPropertyHolder'), ''),
    'thirdPartyCredits', nullif(pg_catalog.btrim(v_draft ->> 'thirdPartyCredits'), ''),
    'privacyController', nullif(pg_catalog.btrim(v_draft ->> 'privacyController'), ''),
    'privacyContactEmail', nullif(pg_catalog.btrim(v_draft ->> 'privacyContactEmail'), ''),
    'dpoName', v_dpo_name,
    'dpoEmail', v_dpo_email,
    'processingPurposes', nullif(pg_catalog.btrim(v_draft ->> 'processingPurposes'), ''),
    'dataCategories', nullif(pg_catalog.btrim(v_draft ->> 'dataCategories'), ''),
    'retentionPeriods', nullif(pg_catalog.btrim(v_draft ->> 'retentionPeriods'), ''),
    'rightsExerciseChannel', nullif(pg_catalog.btrim(v_draft ->> 'rightsExerciseChannel'), ''),
    'thirdPartyProcessors', nullif(pg_catalog.btrim(v_draft ->> 'thirdPartyProcessors'), ''),
    'cookiesAndTrackers', nullif(pg_catalog.btrim(v_draft ->> 'cookiesAndTrackers'), '')
  ));

  update private.institutional_settings
  set published_content = v_public,
      published_at = pg_catalog.now(),
      published_by = v_user_id
  where id = 1
  returning published_at into v_published_at;

  return pg_catalog.jsonb_build_object(
    'publishedAt', v_published_at,
    'isPublished', true,
    'hasUnpublishedChanges', false
  );
end;
$$;

create or replace function private.unpublish_admin_institutional_settings_impl(p_confirmation text)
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

  if p_confirmation is distinct from 'RETIRER' then
    raise exception 'Explicit unpublication confirmation is required'
      using errcode = '22023';
  end if;

  update private.institutional_settings
  set published_content = null,
      published_at = null,
      published_by = null
  where id = 1;

  if not found then
    raise exception 'Institutional settings row is unavailable'
      using errcode = '22023';
  end if;

  return pg_catalog.jsonb_build_object(
    'publishedAt', null,
    'isPublished', false,
    'hasUnpublishedChanges', false
  );
end;
$$;

revoke all on function private.publish_admin_institutional_settings_impl(text) from public, anon, authenticated;
revoke all on function private.unpublish_admin_institutional_settings_impl(text) from public, anon, authenticated;
grant execute on function private.publish_admin_institutional_settings_impl(text) to authenticated;
grant execute on function private.unpublish_admin_institutional_settings_impl(text) to authenticated;

create or replace function public.publish_admin_institutional_settings(p_confirmation text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.publish_admin_institutional_settings_impl(p_confirmation);
$$;

create or replace function public.unpublish_admin_institutional_settings(p_confirmation text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.unpublish_admin_institutional_settings_impl(p_confirmation);
$$;

revoke all on function public.publish_admin_institutional_settings(text) from public, anon, authenticated;
revoke all on function public.unpublish_admin_institutional_settings(text) from public, anon, authenticated;
grant execute on function public.publish_admin_institutional_settings(text) to authenticated;
grant execute on function public.unpublish_admin_institutional_settings(text) to authenticated;

comment on function public.publish_admin_institutional_settings(text) is
  'Publishes an explicit whitelist of verified institutional draft fields after administrator, production-origin, completeness and confirmation checks.';
comment on function public.unpublish_admin_institutional_settings(text) is
  'Removes the public institutional snapshot after administrator, production-origin and explicit confirmation checks.';
