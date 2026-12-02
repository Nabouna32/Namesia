-- Integration contract for the private institutional draft.
-- Run against the active Supabase project. All writes are rolled back.

begin;

create temporary table institutional_settings_snapshot (
  draft_content jsonb not null
) on commit drop;

insert into pg_temp.institutional_settings_snapshot (draft_content)
select draft_content
from private.institutional_settings
where id = 1;

grant select on table pg_temp.institutional_settings_snapshot to authenticated;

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
  v_result jsonb;
  v_initial_content jsonb;
  v_public jsonb;
begin
  if auth.uid() is null then
    raise exception 'Expected an authenticated admin JWT';
  end if;

  if pg_catalog.has_table_privilege('authenticated', 'private.institutional_settings', 'SELECT')
     or pg_catalog.has_table_privilege('authenticated', 'private.institutional_settings', 'INSERT')
     or pg_catalog.has_table_privilege('authenticated', 'private.institutional_settings', 'UPDATE')
     or pg_catalog.has_table_privilege('authenticated', 'private.institutional_settings', 'DELETE') then
    raise exception 'Authenticated users must not access the private table directly';
  end if;

  if pg_catalog.has_table_privilege('anon', 'private.institutional_settings', 'SELECT') then
    raise exception 'Anonymous users must not read the private table';
  end if;

  if pg_catalog.has_function_privilege('anon', 'public.get_admin_institutional_settings()', 'EXECUTE')
     or pg_catalog.has_function_privilege('anon', 'public.save_admin_institutional_settings(jsonb)', 'EXECUTE') then
    raise exception 'Anonymous users must not execute the admin RPCs';
  end if;

  if not pg_catalog.has_function_privilege('authenticated', 'public.get_admin_institutional_settings()', 'EXECUTE') then
    raise exception 'Authenticated users must be able to reach the guarded admin read RPC';
  end if;

  select draft_content
  into v_initial_content
  from pg_temp.institutional_settings_snapshot;

  if not found then
    raise exception 'The singleton institutional draft row must exist';
  end if;

  v_result := public.get_admin_institutional_settings();
  if v_result->'content' is distinct from v_initial_content then
    raise exception 'The admin read RPC must return the current draft unchanged';
  end if;

  v_result := public.save_admin_institutional_settings(
    pg_catalog.jsonb_build_object(
      'siteName', '  Test Namesia  ',
      'publicContactEmail', 'contact@example.org',
      'dpoName', null
    )
  );

  if v_result->'content'->>'siteName' <> 'Test Namesia' then
    raise exception 'Draft values must be trimmed before storage';
  end if;

  if v_result->'content'->>'publicContactEmail' <> 'contact@example.org' then
    raise exception 'Valid public contact email must be stored';
  end if;

  if v_result->'content'->>'dpoName' is not null then
    raise exception 'Optional empty fields must remain null in storage';
  end if;

  if v_result->>'updatedAt' is null then
    raise exception 'Saving a draft must update its timestamp';
  end if;

  if not pg_catalog.has_function_privilege('anon', 'public.get_public_institutional_content()', 'EXECUTE') then
    raise exception 'Anonymous users must be able to read the published snapshot endpoint';
  end if;

  v_public := public.get_public_institutional_content();
  if v_public is not null then
    raise exception 'Public reads must never expose an unpublished private draft';
  end if;

  begin
    perform public.save_admin_institutional_settings(
      pg_catalog.jsonb_build_object('unexpectedField', 'not allowed')
    );
    raise exception 'Unknown fields must be rejected';
  exception
    when sqlstate '22023' then null;
  end;

  begin
    perform public.save_admin_institutional_settings(
      pg_catalog.jsonb_build_object('publicContactEmail', 'not-an-email')
    );
    raise exception 'Invalid email addresses must be rejected';
  exception
    when sqlstate '22023' then null;
  end;

  begin
    perform public.save_admin_institutional_settings(
      pg_catalog.jsonb_build_object('siteName', pg_catalog.repeat('x', 121))
    );
    raise exception 'Overlong fields must be rejected';
  exception
    when sqlstate '22023' then null;
  end;

  perform pg_catalog.set_config(
    'request.headers',
    pg_catalog.jsonb_build_object('origin', 'https://preview.example.com')::text,
    true
  );

  begin
    perform public.get_admin_institutional_settings();
    raise exception 'Preview origins must not read institutional drafts';
  exception
    when sqlstate '42501' then null;
  end;

  begin
    perform public.save_admin_institutional_settings(
      pg_catalog.jsonb_build_object('siteName', 'Preview must not save')
    );
    raise exception 'Preview origins must not save institutional drafts';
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
    perform public.get_admin_institutional_settings();
    raise exception 'Non-admin users must not read institutional drafts';
  exception
    when sqlstate '42501' then null;
  end;

  begin
    perform public.save_admin_institutional_settings(
      pg_catalog.jsonb_build_object('siteName', 'Non-admin must not save')
    );
    raise exception 'Non-admin users must not save institutional drafts';
  exception
    when sqlstate '42501' then null;
  end;
end;
$$;

rollback;
