create table public.name_ratings (
  id uuid primary key default gen_random_uuid(),
  name_id uuid not null references public.names(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint name_ratings_name_user_key unique (name_id, user_id)
);

create table public.name_comments (
  id uuid primary key default gen_random_uuid(),
  name_id uuid not null references public.names(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  moderated_by uuid references auth.users(id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint name_comments_name_user_key unique (name_id, user_id)
);

create table public.name_comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.name_comments(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('spam', 'harassment', 'inappropriate', 'misinformation', 'other')),
  details text check (details is null or char_length(btrim(details)) <= 500),
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint name_comment_reports_comment_reporter_key unique (comment_id, reporter_id)
);

create index name_comments_status_created_at_idx
  on public.name_comments (status, created_at desc);

create index name_comment_reports_status_created_at_idx
  on public.name_comment_reports (status, created_at desc);

alter table public.name_ratings enable row level security;
alter table public.name_comments enable row level security;
alter table public.name_comment_reports enable row level security;

revoke all on table public.name_ratings from anon, authenticated;
revoke all on table public.name_comments from anon, authenticated;
revoke all on table public.name_comment_reports from anon, authenticated;

grant select (id, name_id, rating, created_at, updated_at)
  on public.name_ratings to authenticated;
grant insert (name_id, user_id, rating)
  on public.name_ratings to authenticated;
grant update (rating)
  on public.name_ratings to authenticated;
grant delete on public.name_ratings to authenticated;

grant select (id, name_id, body, status, created_at)
  on public.name_comments to anon;
grant select (id, name_id, body, status, created_at, updated_at)
  on public.name_comments to authenticated;
grant insert (name_id, user_id, body)
  on public.name_comments to authenticated;
grant update (body, status, moderated_by, moderated_at)
  on public.name_comments to authenticated;
grant delete on public.name_comments to authenticated;

grant select (id, comment_id, reason, details, status, created_at, reviewed_at)
  on public.name_comment_reports to authenticated;
grant insert (comment_id, reporter_id, reason, details)
  on public.name_comment_reports to authenticated;
grant update (status, reviewed_by, reviewed_at)
  on public.name_comment_reports to authenticated;
grant delete on public.name_comment_reports to authenticated;

create policy name_ratings_select_own_or_admin
on public.name_ratings
for select
to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
);

create policy name_ratings_insert_own_published
on public.name_ratings
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and rating between 1 and 5
  and (select private.is_namesia_production_origin())
  and exists (
    select 1
    from public.name_profiles p
    where p.name_id = name_ratings.name_id
      and p.status = 'publie'
      and p.published_at is not null
  )
);

create policy name_ratings_update_own
on public.name_ratings
for update
to authenticated
using (
  user_id = (select auth.uid())
  and (select private.is_namesia_production_origin())
)
with check (
  user_id = (select auth.uid())
  and rating between 1 and 5
  and (select private.is_namesia_production_origin())
);

create policy name_ratings_delete_own
on public.name_ratings
for delete
to authenticated
using (
  user_id = (select auth.uid())
  and (select private.is_namesia_production_origin())
);

create policy name_comments_select_published_own_or_admin
on public.name_comments
for select
to anon, authenticated
using (
  (
    status = 'published'
    and exists (
      select 1
      from public.name_profiles p
      where p.name_id = name_comments.name_id
        and p.status = 'publie'
        and p.published_at is not null
    )
  )
  or user_id = (select auth.uid())
  or exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
);

create policy name_comments_insert_own_pending
on public.name_comments
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and moderated_by is null
  and moderated_at is null
  and (select private.is_namesia_production_origin())
  and exists (
    select 1
    from public.name_profiles p
    where p.name_id = name_comments.name_id
      and p.status = 'publie'
      and p.published_at is not null
  )
);

create policy name_comments_update_own_pending
on public.name_comments
for update
to authenticated
using (
  user_id = (select auth.uid())
  and (select private.is_namesia_production_origin())
)
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and moderated_by is null
  and moderated_at is null
  and (select private.is_namesia_production_origin())
);

create policy name_comments_update_admin
on public.name_comments
for update
to authenticated
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
)
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

create policy name_comments_delete_own
on public.name_comments
for delete
to authenticated
using (
  user_id = (select auth.uid())
  and (select private.is_namesia_production_origin())
);

create policy name_comments_delete_admin
on public.name_comments
for delete
to authenticated
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

create policy name_comment_reports_select_own_or_admin
on public.name_comment_reports
for select
to authenticated
using (
  reporter_id = (select auth.uid())
  or exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
);

create policy name_comment_reports_insert_own_published_comment
on public.name_comment_reports
for insert
to authenticated
with check (
  reporter_id = (select auth.uid())
  and status = 'pending'
  and reviewed_by is null
  and reviewed_at is null
  and (select private.is_namesia_production_origin())
  and exists (
    select 1
    from public.name_comments c
    join public.name_profiles p on p.name_id = c.name_id
    where c.id = name_comment_reports.comment_id
      and c.user_id <> (select auth.uid())
      and c.status = 'published'
      and p.status = 'publie'
      and p.published_at is not null
  )
);

create policy name_comment_reports_update_admin
on public.name_comment_reports
for update
to authenticated
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
)
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

create policy name_comment_reports_delete_admin
on public.name_comment_reports
for delete
to authenticated
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
  and (select private.is_namesia_production_origin())
);

create or replace function private.set_name_comment_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.body is distinct from old.body then
    new.status := 'pending';
    new.moderated_by := null;
    new.moderated_at := null;
  end if;

  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

revoke all on function private.set_name_comment_updated_at() from public, anon, authenticated;

create trigger set_name_comment_updated_at
before update on public.name_comments
for each row
execute function private.set_name_comment_updated_at();

create or replace function private.set_name_rating_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

revoke all on function private.set_name_rating_updated_at() from public, anon, authenticated;

create trigger set_name_rating_updated_at
before update on public.name_ratings
for each row
execute function private.set_name_rating_updated_at();

grant usage on schema private to anon, authenticated;

create or replace function private.get_my_name_comment(p_name_id uuid)
returns table (
  id uuid,
  body text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = ''
as $function$
  select c.id, c.body, c.status, c.created_at, c.updated_at
  from public.name_comments c
  where c.name_id = p_name_id
    and c.user_id = (select auth.uid())
  limit 1
$function$;

revoke all on function private.get_my_name_comment(uuid) from public, anon, authenticated;
grant execute on function private.get_my_name_comment(uuid) to authenticated;

create or replace function public.get_my_name_comment(p_name_id uuid)
returns table (
  id uuid,
  body text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security invoker
set search_path = ''
as $function$
  select * from private.get_my_name_comment(p_name_id)
$function$;

revoke all on function public.get_my_name_comment(uuid) from public, anon;
grant execute on function public.get_my_name_comment(uuid) to authenticated;

create or replace function private.get_name_rating_summary(p_name_id uuid)
returns table (
  average_rating numeric,
  rating_count bigint
)
language sql
security definer
set search_path = ''
as $function$
  select
    coalesce(pg_catalog.round(pg_catalog.avg(r.rating)::numeric, 2), 0),
    pg_catalog.count(*)::bigint
  from public.name_ratings r
  where r.name_id = p_name_id
    and exists (
      select 1
      from public.name_profiles p
      where p.name_id = p_name_id
        and p.status = 'publie'
        and p.published_at is not null
    )
$function$;

revoke all on function private.get_name_rating_summary(uuid) from public;
grant execute on function private.get_name_rating_summary(uuid) to anon, authenticated;

create or replace function public.get_name_rating_summary(p_name_id uuid)
returns table (
  average_rating numeric,
  rating_count bigint
)
language sql
security invoker
set search_path = ''
as $function$
  select * from private.get_name_rating_summary(p_name_id)
$function$;

revoke all on function public.get_name_rating_summary(uuid) from public;
grant execute on function public.get_name_rating_summary(uuid) to anon, authenticated;

create or replace function private.get_namesia_admin_analytics()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null or not exists (
    select 1
    from private.admin_users a
    where a.user_id = v_user_id
  ) then
    raise exception 'Accès administrateur requis.'
      using errcode = '42501';
  end if;

  return pg_catalog.jsonb_build_object(
    'publishedNames', (
      select pg_catalog.count(distinct p.name_id)::bigint
      from public.name_profiles p
      where p.status = 'publie'
        and p.published_at is not null
    ),
    'registeredUsers', (
      select pg_catalog.count(*)::bigint
      from auth.users
    ),
    'usersLast30Days', (
      select pg_catalog.count(*)::bigint
      from auth.users u
      where u.created_at >= pg_catalog.now() - interval '30 days'
    ),
    'favoritesTotal', (
      select pg_catalog.count(*)::bigint
      from public.user_favorites
    ),
    'favoritesLast30Days', (
      select pg_catalog.count(*)::bigint
      from public.user_favorites f
      where f.created_at >= pg_catalog.now() - interval '30 days'
    ),
    'historyEnabledAccounts', (
      select pg_catalog.count(*)::bigint
      from public.user_preferences p
      where p.history_enabled = true
    ),
    'historyEntries', (
      select pg_catalog.count(*)::bigint
      from public.user_name_history
    ),
    'ratingsTotal', (
      select pg_catalog.count(*)::bigint
      from public.name_ratings
    ),
    'ratingsLast30Days', (
      select pg_catalog.count(*)::bigint
      from public.name_ratings r
      where r.created_at >= pg_catalog.now() - interval '30 days'
    ),
    'averageRating', (
      select coalesce(pg_catalog.round(pg_catalog.avg(r.rating)::numeric, 2), 0)
      from public.name_ratings r
    ),
    'publishedComments', (
      select pg_catalog.count(*)::bigint
      from public.name_comments c
      where c.status = 'published'
    ),
    'pendingComments', (
      select pg_catalog.count(*)::bigint
      from public.name_comments c
      where c.status = 'pending'
    ),
    'rejectedComments', (
      select pg_catalog.count(*)::bigint
      from public.name_comments c
      where c.status = 'rejected'
    ),
    'commentsLast30Days', (
      select pg_catalog.count(*)::bigint
      from public.name_comments c
      where c.created_at >= pg_catalog.now() - interval '30 days'
    ),
    'pendingReports', (
      select pg_catalog.count(*)::bigint
      from public.name_comment_reports r
      where r.status = 'pending'
    ),
    'topFavoritedNames', coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'name', n.display_name,
          'slug', n.slug,
          'count', f.favorite_count
        )
        order by f.favorite_count desc, n.display_name asc
      )
      from (
        select f.name_id, pg_catalog.count(*)::bigint as favorite_count
        from public.user_favorites f
        group by f.name_id
        order by pg_catalog.count(*) desc
        limit 10
      ) f
      join public.names n on n.id = f.name_id
      where exists (
        select 1
        from public.name_profiles p
        where p.name_id = n.id
          and p.status = 'publie'
          and p.published_at is not null
      )
    ), '[]'::jsonb),
    'topRatedNames', coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'name', n.display_name,
          'slug', n.slug,
          'averageRating', r.average_rating,
          'ratingCount', r.rating_count
        )
        order by r.average_rating desc, r.rating_count desc, n.display_name asc
      )
      from (
        select
          r.name_id,
          pg_catalog.round(pg_catalog.avg(r.rating)::numeric, 2) as average_rating,
          pg_catalog.count(*)::bigint as rating_count
        from public.name_ratings r
        group by r.name_id
        having pg_catalog.count(*) >= 3
        order by pg_catalog.avg(r.rating) desc, pg_catalog.count(*) desc
        limit 10
      ) r
      join public.names n on n.id = r.name_id
      where exists (
        select 1
        from public.name_profiles p
        where p.name_id = n.id
          and p.status = 'publie'
          and p.published_at is not null
      )
    ), '[]'::jsonb)
  );
end;
$function$;

revoke all on function private.get_namesia_admin_analytics() from public, anon, authenticated;
grant execute on function private.get_namesia_admin_analytics() to authenticated;

create or replace function public.get_namesia_admin_analytics()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_analytics()
$function$;

revoke all on function public.get_namesia_admin_analytics() from public, anon;
grant execute on function public.get_namesia_admin_analytics() to authenticated;

comment on table public.name_ratings is
  'Note unique de 1 à 5 attribuée par un compte authentifié à un prénom publié.';
comment on table public.name_comments is
  'Commentaire unique par compte et prénom ; visible publiquement uniquement après modération.';
comment on table public.name_comment_reports is
  'Signalements authentifiés de commentaires publiés, réservés à la modération administrateur.';
comment on function public.get_name_rating_summary(uuid) is
  'Retourne uniquement la moyenne et le nombre de notes d’un prénom publié.';
comment on function public.get_my_name_comment(uuid) is
  'Retourne uniquement le commentaire du compte authentifié pour le prénom demandé.';
comment on function public.get_namesia_admin_analytics() is
  'Retourne des métriques agrégées et des classements sans donnée personnelle, réservés aux administrateurs.';
