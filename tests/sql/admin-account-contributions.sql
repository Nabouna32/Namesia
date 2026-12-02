-- Vérification transactionnelle de la vue des contributions par compte.
-- À exécuter comme postgres dans le SQL Editor Supabase ; tout est annulé.

begin;

create temp table admin_contribution_probe_users (
  account_label text primary key,
  user_id uuid not null unique
) on commit drop;

create temp table admin_contribution_probe_results (
  result_label text primary key,
  result_value text not null
) on commit drop;

grant select on table pg_temp.admin_contribution_probe_users to authenticated;
grant insert on table pg_temp.admin_contribution_probe_results to authenticated;

insert into pg_temp.admin_contribution_probe_users
values
  ('admin', gen_random_uuid()),
  ('target', gen_random_uuid()),
  ('member', gen_random_uuid()),
  ('missing', gen_random_uuid());

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data
)
select
  user_id,
  'authenticated',
  'authenticated',
  'namesia-admin-contrib-' || account_label || '-' || user_id::text || '@invalid.example',
  '',
  now(),
  now(),
  now(),
  '{}'::jsonb,
  '{}'::jsonb
from pg_temp.admin_contribution_probe_users
where account_label <> 'missing';

insert into private.admin_users (user_id)
select user_id
from pg_temp.admin_contribution_probe_users
where account_label = 'admin';

insert into public.name_comments (name_id, user_id, body, status)
select
  '10000000-0000-4000-8000-000000000001'::uuid,
  user_id,
  'Commentaire de contrôle administrateur.',
  'pending'
from pg_temp.admin_contribution_probe_users
where account_label = 'target';

insert into public.name_ratings (name_id, user_id, rating)
select
  '10000000-0000-4000-8000-000000000001'::uuid,
  user_id,
  4
from pg_temp.admin_contribution_probe_users
where account_label = 'target';

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.admin_contribution_probe_users where account_label = 'admin'),
  true
);

insert into pg_temp.admin_contribution_probe_results
select 'admin-account-exists', (data->>'accountExists')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'target'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'missing-account-exists', (data->>'accountExists')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'missing'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'missing-account-comment-count', (data->>'totalComments')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'missing'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'missing-account-rating-count', (data->>'totalRatings')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'missing'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'missing-account-empty-arrays',
  case when jsonb_array_length(data->'comments') = 0 and jsonb_array_length(data->'ratings') = 0 then 'true' else 'false' end
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'missing'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'admin-comment-count', (data->>'totalComments')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'target'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'admin-rating-count', (data->>'totalRatings')
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'target'),
    25,
    0
  ) as data
) result;

insert into pg_temp.admin_contribution_probe_results
select 'admin-response-has-no-user-id',
  case when data::text like '%user_id%' then 'false' else 'true' end
from (
  select public.get_namesia_admin_account_contributions(
    (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'target'),
    25,
    0
  ) as data
) result;

select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.admin_contribution_probe_users where account_label = 'member'),
  true
);

do $admin_denied$
declare
  was_denied boolean := false;
begin
  begin
    perform public.get_namesia_admin_account_contributions(
      (select user_id from pg_temp.admin_contribution_probe_users where account_label = 'target'),
      25,
      0
    );
  exception when sqlstate '42501' then
    was_denied := true;
  end;

  if not was_denied then
    raise exception 'Un membre non administrateur a pu consulter les contributions.';
  end if;
end;
$admin_denied$;

reset role;

insert into pg_temp.admin_contribution_probe_results
values ('nonadmin-denied', 'true');

insert into pg_temp.admin_contribution_probe_results
select 'anon-cannot-execute',
  case
    when has_function_privilege('anon', 'public.get_namesia_admin_account_contributions(uuid,integer,integer)', 'execute')
      then 'false'
    else 'true'
  end;

do $assert_admin_contributions$
begin
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='admin-account-exists') <> 'true' then
    raise exception 'Le compte cible existant n''est pas reconnu.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='missing-account-exists') <> 'false' then
    raise exception 'Un compte supprimé est signalé comme existant.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='missing-account-comment-count') <> '0' then
    raise exception 'Un compte absent retourne des commentaires.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='missing-account-rating-count') <> '0' then
    raise exception 'Un compte absent retourne des notes.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='missing-account-empty-arrays') <> 'true' then
    raise exception 'Un compte absent retourne des contributions.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='admin-comment-count') <> '1' then
    raise exception 'Le commentaire du compte cible est absent de la vue administrateur.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='admin-rating-count') <> '1' then
    raise exception 'La note du compte cible est absente de la vue administrateur.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='admin-response-has-no-user-id') <> 'true' then
    raise exception 'La réponse expose un identifiant Auth.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='nonadmin-denied') <> 'true' then
    raise exception 'Le membre non administrateur n''a pas été refusé.';
  end if;
  if (select result_value from pg_temp.admin_contribution_probe_results where result_label='anon-cannot-execute') <> 'true' then
    raise exception 'La RPC est exécutable par anon.';
  end if;
end;
$assert_admin_contributions$;

select * from pg_temp.admin_contribution_probe_results order by result_label;

rollback;
