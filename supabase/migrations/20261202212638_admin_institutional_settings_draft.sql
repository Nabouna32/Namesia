-- Store institutional information as an administrator-only draft.
-- Public legal pages must not read this table until the owner has verified and
-- explicitly approved the information for publication.

create table if not exists private.institutional_settings (
  id smallint primary key default 1 check (id = 1),
  draft_content jsonb not null default '{}'::jsonb
    check (pg_catalog.jsonb_typeof(draft_content) = 'object'),
  updated_at timestamptz not null default pg_catalog.now()
);

alter table private.institutional_settings enable row level security;
revoke all on table private.institutional_settings from public, anon, authenticated;
grant usage on schema private to authenticated;

insert into private.institutional_settings (id, draft_content)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

comment on table private.institutional_settings is
  'Private draft of institutional information. It is not public content and has no direct client table privileges.';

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

create or replace function private.save_admin_institutional_settings_impl(p_content jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_normalized jsonb := '{}'::jsonb;
  v_key text;
  v_value jsonb;
  v_text text;
  v_max_length integer;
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
    raise exception 'Institutional settings can only be changed from the production origin'
      using errcode = '42501';
  end if;

  if pg_catalog.jsonb_typeof(p_content) is distinct from 'object' then
    raise exception 'Institutional settings must be a JSON object'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_object_keys(p_content) as item(key)
    where item.key <> all (array[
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
      'hostingProviderPhone',
      'hostingProviderEmail',
      'publicContactEmail',
      'intellectualPropertyHolder',
      'thirdPartyCredits',
      'privacyController',
      'privacyContactEmail',
      'dpoName',
      'dpoEmail',
      'processingPurposes',
      'dataCategories',
      'retentionPeriods',
      'rightsExerciseChannel',
      'thirdPartyProcessors',
      'cookiesAndTrackers'
    ]::text[])
  ) then
    raise exception 'Institutional settings contain an unknown field'
      using errcode = '22023';
  end if;

  for v_key, v_value in
    select key, value
    from pg_catalog.jsonb_each(p_content)
  loop
    if pg_catalog.jsonb_typeof(v_value) not in ('string', 'null') then
      raise exception 'Institutional setting values must be strings or null'
        using errcode = '22023';
    end if;

    if pg_catalog.jsonb_typeof(v_value) = 'null' then
      v_text := null;
    else
      v_text := nullif(pg_catalog.btrim(v_value #>> '{}'), '');
    end if;

    v_max_length := case v_key
      when 'siteName' then 120
      when 'siteTagline' then 200
      when 'aboutDescription' then 5000
      when 'publisherType' then 80
      when 'publisherName' then 200
      when 'publisherAddress' then 1000
      when 'publicationDirectorName' then 200
      when 'publicationDirectorRole' then 120
      when 'hostingProviderName' then 200
      when 'hostingProviderAddress' then 1000
      when 'hostingProviderPhone' then 80
      when 'hostingProviderEmail' then 254
      when 'publicContactEmail' then 254
      when 'intellectualPropertyHolder' then 300
      when 'thirdPartyCredits' then 5000
      when 'privacyController' then 300
      when 'privacyContactEmail' then 254
      when 'dpoName' then 200
      when 'dpoEmail' then 254
      when 'processingPurposes' then 5000
      when 'dataCategories' then 5000
      when 'retentionPeriods' then 5000
      when 'rightsExerciseChannel' then 1000
      when 'thirdPartyProcessors' then 5000
      when 'cookiesAndTrackers' then 5000
      else null
    end;

    if v_text is not null and pg_catalog.char_length(v_text) > v_max_length then
      raise exception 'Institutional setting exceeds its maximum length: %', v_key
        using errcode = '22023';
    end if;

    if v_key in ('hostingProviderEmail', 'publicContactEmail', 'privacyContactEmail', 'dpoEmail')
      and v_text is not null
      and v_text !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    then
      raise exception 'Institutional setting contains an invalid email address: %', v_key
        using errcode = '22023';
    end if;

    v_normalized := v_normalized || pg_catalog.jsonb_build_object(v_key, v_text);
  end loop;

  insert into private.institutional_settings (id, draft_content, updated_at)
  values (1, v_normalized, pg_catalog.now())
  on conflict (id) do update
    set draft_content = excluded.draft_content,
        updated_at = excluded.updated_at;

  select pg_catalog.jsonb_build_object(
    'content', draft_content,
    'updatedAt', updated_at
  )
  into v_result
  from private.institutional_settings
  where id = 1;

  return v_result;
end;
$$;

revoke all on function private.get_admin_institutional_settings_impl() from public, anon, authenticated;
revoke all on function private.save_admin_institutional_settings_impl(jsonb) from public, anon, authenticated;
grant execute on function private.get_admin_institutional_settings_impl() to authenticated;
grant execute on function private.save_admin_institutional_settings_impl(jsonb) to authenticated;

create or replace function public.get_admin_institutional_settings()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.get_admin_institutional_settings_impl();
$$;

create or replace function public.save_admin_institutional_settings(p_content jsonb)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.save_admin_institutional_settings_impl(p_content);
$$;

revoke all on function public.get_admin_institutional_settings() from public, anon, authenticated;
revoke all on function public.save_admin_institutional_settings(jsonb) from public, anon, authenticated;
grant execute on function public.get_admin_institutional_settings() to authenticated;
grant execute on function public.save_admin_institutional_settings(jsonb) to authenticated;

comment on function public.get_admin_institutional_settings() is
  'Returns the private institutional information draft to an authenticated administrator.';
comment on function public.save_admin_institutional_settings(jsonb) is
  'Saves a private institutional information draft for an administrator on the production origin only.';
