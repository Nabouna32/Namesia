-- Vérification des profils communautaires facultatifs et de leurs lectures publiques.
-- À exécuter comme postgres dans le SQL Editor Supabase.
-- Les comptes et commentaires sont synthétiques ; toute la transaction est annulée.

begin;

create temp table profile_probe_users (
  account_label text primary key,
  user_id uuid not null unique
) on commit drop;

create temp table profile_probe_results (
  result_label text primary key,
  result_count bigint not null
) on commit drop;

grant select on table pg_temp.profile_probe_users to authenticated;
grant insert on table pg_temp.profile_probe_results to authenticated, anon;

insert into pg_temp.profile_probe_users (account_label, user_id)
values ('private', gen_random_uuid()), ('public', gen_random_uuid());

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data
)
select
  user_id,
  'authenticated',
  'authenticated',
  'namesia-profile-test-' || account_label || '-' || user_id::text || '@invalid.example',
  '',
  now(),
  now(),
  now(),
  '{}'::jsonb,
  '{}'::jsonb
from pg_temp.profile_probe_users;

select set_config('request.headers', '{"origin":"https://namesia.nabouna.workers.dev"}', true);

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.profile_probe_users where account_label = 'private'),
  true
);
select public.save_my_public_profile('profile-private-test', false);
-- Repeated save exercises the updated_at trigger on the conflict/update path.
select public.save_my_public_profile('profile-private-test', false);

select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.profile_probe_users where account_label = 'public'),
  true
);
select public.save_my_public_profile('profile-public-test', true);

select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.profile_probe_users where account_label = 'private'),
  true
);

insert into pg_temp.profile_probe_results
select 'authenticated-private-owner', count(*)
from public.user_profiles
where handle = 'profile-private-test';

insert into pg_temp.profile_probe_results
select 'authenticated-public-profile-direct', count(*)
from public.user_profiles
where handle = 'profile-public-test';

insert into pg_temp.profile_probe_results
select 'authenticated-public-profile-rpc', count(*)
from public.get_public_profile('profile-public-test');

reset role;

insert into public.name_comments (name_id, user_id, body, status)
select
  '10000000-0000-4000-8000-000000000001'::uuid,
  user_id,
  'Commentaire de test communautaire publié.',
  'published'
from pg_temp.profile_probe_users;

set local role anon;

insert into pg_temp.profile_probe_results
select 'anon-private-profile', count(*)
from public.user_profiles
where handle = 'profile-private-test';

insert into pg_temp.profile_probe_results
select 'anon-public-profile', count(*)
from public.user_profiles
where handle = 'profile-public-test';

insert into pg_temp.profile_probe_results
select 'anon-private-profile-rpc', count(*)
from public.get_public_profile('profile-private-test');

insert into pg_temp.profile_probe_results
select 'anon-public-profile-rpc', count(*)
from public.get_public_profile('profile-public-test');

insert into pg_temp.profile_probe_results
select 'public-name-comments', count(*)
from public.get_public_name_comments('10000000-0000-4000-8000-000000000001'::uuid);

insert into pg_temp.profile_probe_results
select 'public-name-comment-private-author-redacted', count(*)
from public.get_public_name_comments('10000000-0000-4000-8000-000000000001'::uuid)
where author_handle is null;

insert into pg_temp.profile_probe_results
select 'public-name-comment-public-author-linked', count(*)
from public.get_public_name_comments('10000000-0000-4000-8000-000000000001'::uuid)
where author_handle = 'profile-public-test';

insert into pg_temp.profile_probe_results
select 'private-profile-contributions', count(*)
from public.get_public_profile_comments('profile-private-test');

insert into pg_temp.profile_probe_results
select 'public-profile-contributions', count(*)
from public.get_public_profile_comments('profile-public-test');

reset role;

delete from auth.users
where id = (select user_id from pg_temp.profile_probe_users where account_label = 'private');

insert into pg_temp.profile_probe_results
select 'deleted-account-profile-cascade', count(*)
from public.user_profiles
where handle = 'profile-private-test';

insert into pg_temp.profile_probe_results
select 'deleted-account-comment-cascade', count(*)
from public.name_comments
where user_id = (select user_id from pg_temp.profile_probe_users where account_label = 'private');

do $profile_rls_test$
begin
  if (select result_count from pg_temp.profile_probe_results where result_label = 'authenticated-private-owner') <> 1 then
    raise exception 'Le propriétaire ne voit pas son profil privé.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'authenticated-public-profile-direct') <> 0 then
    raise exception 'Un membre lit directement la ligne publique d''un autre compte.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'authenticated-public-profile-rpc') <> 1 then
    raise exception 'La RPC publique ne retourne pas le profil public.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'anon-private-profile') <> 0 then
    raise exception 'Un visiteur anonyme voit un profil privé.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'anon-public-profile') <> 1 then
    raise exception 'Un visiteur anonyme ne voit pas le profil public.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'anon-private-profile-rpc') <> 0 then
    raise exception 'La RPC publique expose un profil privé.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'anon-public-profile-rpc') <> 1 then
    raise exception 'La RPC publique ne retourne pas le profil public.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'public-name-comments') <> 2 then
    raise exception 'Les commentaires publics attendus ne sont pas retournés.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'public-name-comment-private-author-redacted') <> 1 then
    raise exception 'Le pseudonyme du membre privé n''est pas masqué.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'public-name-comment-public-author-linked') <> 1 then
    raise exception 'Le pseudonyme public ne correspond pas au commentaire.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'private-profile-contributions') <> 0 then
    raise exception 'Un profil privé expose des contributions.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'public-profile-contributions') <> 1 then
    raise exception 'Le profil public ne retourne pas son commentaire publié.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'deleted-account-profile-cascade') <> 0 then
    raise exception 'La suppression du compte ne supprime pas le profil.';
  end if;
  if (select result_count from pg_temp.profile_probe_results where result_label = 'deleted-account-comment-cascade') <> 0 then
    raise exception 'La suppression du compte ne supprime pas ses commentaires.';
  end if;
  if has_column_privilege('authenticated', 'public.user_profiles', 'user_id', 'select') then
    raise exception 'La colonne user_id est exposée aux membres.';
  end if;
  if has_table_privilege('authenticated', 'public.user_profiles', 'insert')
    or has_table_privilege('authenticated', 'public.user_profiles', 'update') then
    raise exception 'Une écriture directe du profil est autorisée.';
  end if;
  if has_function_privilege('anon', 'private.set_user_profile_updated_at()', 'execute') then
    raise exception 'La fonction trigger est directement exécutable.';
  end if;
end;
$profile_rls_test$;

select result_label, result_count
from pg_temp.profile_probe_results
order by result_label;

rollback;
