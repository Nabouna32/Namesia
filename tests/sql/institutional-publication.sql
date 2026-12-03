-- Transactional integration contract for institutional publication.
-- All writes are rolled back; no real publication is retained.

begin;

select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from private.admin_users order by created_at limit 1),
  true
);
select set_config(
  'request.jwt.claims',
  pg_catalog.jsonb_build_object(
    'sub', (select user_id::text from private.admin_users order by created_at limit 1),
    'role', 'authenticated'
  )::text,
  true
);
select set_config(
  'request.headers',
  pg_catalog.jsonb_build_object('origin', 'https://namesia.nabouna.workers.dev')::text,
  true
);

set local role authenticated;

do $$
declare
  v_public jsonb;
  v_public_key_count integer;
begin
  if auth.uid() is null then
    raise exception 'Expected an authenticated admin JWT';
  end if;

  if not pg_catalog.has_function_privilege(
    'authenticated',
    'public.publish_admin_institutional_settings(boolean)',
    'EXECUTE'
  ) then
    raise exception 'Authenticated administrators must be able to call the guarded publication RPC';
  end if;

  if pg_catalog.has_function_privilege(
    'anon',
    'public.publish_admin_institutional_settings(boolean)',
    'EXECUTE'
  ) then
    raise exception 'Anonymous users must not execute the publication RPC';
  end if;

  begin
    perform public.publish_admin_institutional_settings(false);
    raise exception 'Publication without explicit confirmation must be rejected';
  exception
    when sqlstate '22023' then null;
  end;

  perform public.save_admin_institutional_settings(
    pg_catalog.jsonb_build_object('siteName', 'Namesia test')
  );

  begin
    perform public.publish_admin_institutional_settings(true);
    raise exception 'Incomplete institutional content must not be published';
  exception
    when sqlstate '22023' then null;
  end;

  perform public.save_admin_institutional_settings(
    pg_catalog.jsonb_build_object(
      'siteName', 'Namesia test',
      'siteTagline', 'Présentation de test',
      'aboutDescription', 'Description de test',
      'publisherType', 'Personne physique',
      'publisherName', 'Éditeur de test',
      'publisherAddress', 'Adresse de test',
      'publicationDirectorName', 'Direction de test',
      'publicationDirectorRole', 'Responsable de publication',
      'hostingProviderName', 'Hébergeur de test',
      'hostingProviderAddress', 'Adresse hébergeur de test',
      'publicContactEmail', 'contact@example.org',
      'intellectualPropertyHolder', 'Titulaire de test',
      'thirdPartyCredits', 'Crédits de test',
      'privacyController', 'Responsable de test',
      'privacyContactEmail', 'privacy@example.org',
      'processingPurposes', 'Finalités de test',
      'dataCategories', 'Catégories de test',
      'retentionPeriods', 'Durées de test',
      'rightsExerciseChannel', 'Canal de test',
      'thirdPartyProcessors', 'Sous-traitants de test',
      'cookiesAndTrackers', 'Informations de test'
    )
  );

  perform public.publish_admin_institutional_settings(true);
  v_public := public.get_public_institutional_content();

  if v_public -> 'content' ->> 'siteName' <> 'Namesia test' then
    raise exception 'Publication must expose the approved snapshot';
  end if;

  if v_public ->> 'publishedAt' is null then
    raise exception 'Publication must expose its timestamp';
  end if;

  select pg_catalog.count(*)
  into v_public_key_count
  from pg_catalog.jsonb_object_keys(v_public -> 'content');

  if v_public_key_count <> 25 then
    raise exception 'The public snapshot must contain exactly the 25 whitelisted fields';
  end if;

  if (v_public -> 'content') ? 'draft_content' then
    raise exception 'The public snapshot must not expose private storage fields';
  end if;

  perform public.save_admin_institutional_settings(
    pg_catalog.jsonb_build_object('siteName', 'Brouillon modifié')
  );

  v_public := public.get_public_institutional_content();
  if v_public -> 'content' ->> 'siteName' <> 'Namesia test' then
    raise exception 'Draft changes must not alter the published snapshot';
  end if;

  perform public.unpublish_admin_institutional_settings(true);
  v_public := public.get_public_institutional_content();
  if v_public is not null then
    raise exception 'Unpublication must remove the public snapshot';
  end if;

  perform public.save_admin_institutional_settings(
    pg_catalog.jsonb_build_object(
      'siteName', 'Namesia test',
      'siteTagline', 'Présentation de test',
      'aboutDescription', 'Description de test',
      'publisherType', 'Personne physique',
      'publisherName', 'Éditeur de test',
      'publisherAddress', 'Adresse de test',
      'publicationDirectorName', 'Direction de test',
      'publicationDirectorRole', 'Responsable de publication',
      'hostingProviderName', 'Hébergeur de test',
      'hostingProviderAddress', 'Adresse hébergeur de test',
      'publicContactEmail', 'contact@example.org',
      'intellectualPropertyHolder', 'Titulaire de test',
      'thirdPartyCredits', 'Crédits de test',
      'privacyController', 'Responsable de test',
      'privacyContactEmail', 'privacy@example.org',
      'processingPurposes', 'Finalités de test',
      'dataCategories', 'Catégories de test',
      'retentionPeriods', 'Durées de test',
      'rightsExerciseChannel', 'Canal de test',
      'thirdPartyProcessors', 'Sous-traitants de test',
      'cookiesAndTrackers', 'Informations de test',
      'dpoName', 'DPO de test'
    )
  );

  begin
    perform public.publish_admin_institutional_settings(true);
    raise exception 'A DPO name without an email must be rejected';
  exception
    when sqlstate '22023' then null;
  end;

  perform pg_catalog.set_config(
    'request.headers',
    pg_catalog.jsonb_build_object('origin', 'https://preview.example.com')::text,
    true
  );

  begin
    perform public.publish_admin_institutional_settings(true);
    raise exception 'Preview origins must not publish institutional content';
  exception
    when sqlstate '42501' then null;
  end;

  perform pg_catalog.set_config(
    'request.jwt.claim.sub',
    '00000000-0000-0000-0000-000000000000',
    true
  );
  perform pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object(
      'sub', '00000000-0000-0000-0000-000000000000',
      'role', 'authenticated'
    )::text,
    true
  );
  perform pg_catalog.set_config(
    'request.headers',
    pg_catalog.jsonb_build_object('origin', 'https://namesia.nabouna.workers.dev')::text,
    true
  );

  begin
    perform public.publish_admin_institutional_settings(true);
    raise exception 'Non-admin users must not publish institutional content';
  exception
    when sqlstate '42501' then null;
  end;
end;
$$;

rollback;
