-- Vérification d'isolation RLS et de suppression complète des données personnelles (24 résultats).
-- À exécuter comme postgres dans le SQL Editor Supabase.
-- Les deux comptes sont synthétiques ; toute la transaction est annulée à la fin.

begin;

create temp table rls_probe_users (
  account_label text primary key,
  user_id uuid not null unique
) on commit drop;

create temp table rls_probe_results (
  account_label text not null,
  resource_label text not null,
  visible_rows bigint not null
) on commit drop;

insert into pg_temp.rls_probe_users (account_label, user_id)
values
  ('A', gen_random_uuid()),
  ('B', gen_random_uuid());

grant select on table pg_temp.rls_probe_users to authenticated;
grant insert on table pg_temp.rls_probe_results to authenticated;

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data
)
select
  user_id,
  'authenticated',
  'authenticated',
  'namesia-rls-test-' || account_label || '-' || user_id::text || '@invalid.example',
  '',
  now(),
  now(),
  now(),
  '{}'::jsonb,
  '{}'::jsonb
from pg_temp.rls_probe_users;

insert into public.user_preferences (user_id, history_enabled)
select user_id, true
from pg_temp.rls_probe_users
on conflict (user_id) do update
set history_enabled = excluded.history_enabled;

insert into public.user_favorites (user_id, name_id)
select user_id, '10000000-0000-4000-8000-000000000001'::uuid
from pg_temp.rls_probe_users
on conflict do nothing;

-- Compte A : il ne doit voir et supprimer que ses propres lignes.
set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.rls_probe_users where account_label = 'A'),
  true
);

insert into pg_temp.rls_probe_results
select 'A', 'favorites-own', count(*)
from public.user_favorites
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

insert into pg_temp.rls_probe_results
select 'A', 'favorites-other', count(*)
from public.user_favorites
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'A', 'preferences-own', count(*)
from public.user_preferences
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

insert into pg_temp.rls_probe_results
select 'A', 'preferences-other', count(*)
from public.user_preferences
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

select public.record_name_visit('10000000-0000-4000-8000-000000000001'::uuid);

insert into pg_temp.rls_probe_results
select 'A', 'history-own', count(*)
from public.user_name_history
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

insert into pg_temp.rls_probe_results
select 'A', 'history-other', count(*)
from public.user_name_history
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

with deleted as (
  delete from public.user_favorites
  where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B')
  returning 1
)
insert into pg_temp.rls_probe_results
select 'A', 'delete-other-favorite', count(*) from deleted;

with deleted as (
  delete from public.user_name_history
  where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B')
  returning 1
)
insert into pg_temp.rls_probe_results
select 'A', 'delete-other-history', count(*) from deleted;

-- Compte B : mêmes contrôles dans le sens inverse.
select set_config(
  'request.jwt.claim.sub',
  (select user_id::text from pg_temp.rls_probe_users where account_label = 'B'),
  true
);

insert into pg_temp.rls_probe_results
select 'B', 'favorites-own', count(*)
from public.user_favorites
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'favorites-other', count(*)
from public.user_favorites
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

insert into pg_temp.rls_probe_results
select 'B', 'preferences-own', count(*)
from public.user_preferences
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'preferences-other', count(*)
from public.user_preferences
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

select public.record_name_visit('10000000-0000-4000-8000-000000000001'::uuid);

insert into pg_temp.rls_probe_results
select 'B', 'history-own', count(*)
from public.user_name_history
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'history-other', count(*)
from public.user_name_history
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

with deleted as (
  delete from public.user_favorites
  where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A')
  returning 1
)
insert into pg_temp.rls_probe_results
select 'B', 'delete-other-favorite', count(*) from deleted;

with deleted as (
  delete from public.user_name_history
  where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A')
  returning 1
)
insert into pg_temp.rls_probe_results
select 'B', 'delete-other-history', count(*) from deleted;

reset role;

-- Préparer les contributions de B et un commentaire indépendant de A.
insert into public.user_profiles (user_id, handle, is_public)
select user_id, 'cascade-' || left(user_id::text, 8), true
from pg_temp.rls_probe_users
where account_label = 'B';

insert into public.name_comments (name_id, user_id, body, status)
select
  '10000000-0000-4000-8000-000000000001'::uuid,
  user_id,
  case when account_label = 'A'
    then 'Commentaire conservé du compte A.'
    else 'Commentaire supprimé du compte B.'
  end,
  'published'
from pg_temp.rls_probe_users;

insert into public.name_ratings (name_id, user_id, rating)
select
  '10000000-0000-4000-8000-000000000001'::uuid,
  user_id,
  4
from pg_temp.rls_probe_users
where account_label = 'B';

insert into public.name_comment_reports (comment_id, reporter_id, reason, details, status)
select
  c.id,
  b.user_id,
  'spam',
  'Signalement synthétique pour le test de cascade.',
  'pending'
from public.name_comments c
cross join pg_temp.rls_probe_users b
where c.user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A')
  and b.account_label = 'B';

-- La suppression Auth doit effacer toutes les données personnelles du compte B.
delete from auth.users
where id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-favorites', count(*)
from public.user_favorites
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-preferences', count(*)
from public.user_preferences
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-history', count(*)
from public.user_name_history
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-comments', count(*)
from public.name_comments
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-ratings', count(*)
from public.name_ratings
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-reports', count(*)
from public.name_comment_reports
where reporter_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'B', 'delete-account-profile', count(*)
from public.user_profiles
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'B');

insert into pg_temp.rls_probe_results
select 'A', 'comment-survives-other-deletion', count(*)
from public.name_comments
where user_id = (select user_id from pg_temp.rls_probe_users where account_label = 'A');

do $account_rls$
begin
  if (select count(*) from pg_temp.rls_probe_results) <> 24 then
    raise exception 'Le test RLS et de suppression doit produire exactement 24 résultats.';
  end if;

  if exists (
    select 1
    from pg_temp.rls_probe_results
    where resource_label in ('favorites-own', 'preferences-own', 'history-own')
      and visible_rows <> 1
  ) then
    raise exception 'Un compte ne voit pas exactement ses propres données.';
  end if;

  if exists (
    select 1
    from pg_temp.rls_probe_results
    where resource_label in (
      'favorites-other',
      'preferences-other',
      'history-other',
      'delete-other-favorite',
      'delete-other-history',
      'delete-account-favorites',
      'delete-account-preferences',
      'delete-account-history',
      'delete-account-comments',
      'delete-account-ratings',
      'delete-account-reports',
      'delete-account-profile'
    )
      and visible_rows <> 0
  ) then
    raise exception 'Un compte peut lire ou supprimer les données de l’autre compte.';
  end if;

  if (select visible_rows from pg_temp.rls_probe_results where account_label='A' and resource_label='comment-survives-other-deletion') <> 1 then
    raise exception 'La suppression du compte B a supprimé une contribution appartenant au compte A.';
  end if;
end;
$account_rls$;

select account_label, resource_label, visible_rows
from pg_temp.rls_probe_results
order by account_label, resource_label;

rollback;
