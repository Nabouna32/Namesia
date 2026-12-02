create index if not exists user_favorites_created_at_idx
on public.user_favorites (created_at desc);

create index if not exists name_ratings_created_at_idx
on public.name_ratings (created_at desc);

create index if not exists name_comments_created_at_idx
on public.name_comments (created_at desc);

create or replace function private.get_namesia_admin_activity_trend()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_today date := (pg_catalog.now() at time zone 'UTC')::date;
  v_result jsonb;
begin
  if v_user_id is null or not exists (
    select 1
    from private.admin_users a
    where a.user_id = v_user_id
  ) then
    raise exception 'Accès administrateur requis.'
      using errcode = '42501';
  end if;

  with days as (
    select pg_catalog.generate_series(
      (v_today - 29)::timestamp,
      v_today::timestamp,
      interval '1 day'
    )::date as day
  ),
  new_users as (
    select (u.created_at at time zone 'UTC')::date as day, pg_catalog.count(*)::bigint as total
    from auth.users u
    where u.created_at >= ((v_today - 29)::timestamp at time zone 'UTC')
      and u.created_at < ((v_today + 1)::timestamp at time zone 'UTC')
    group by 1
  ),
  new_favorites as (
    select (f.created_at at time zone 'UTC')::date as day, pg_catalog.count(*)::bigint as total
    from public.user_favorites f
    where f.created_at >= ((v_today - 29)::timestamp at time zone 'UTC')
      and f.created_at < ((v_today + 1)::timestamp at time zone 'UTC')
    group by 1
  ),
  new_ratings as (
    select (r.created_at at time zone 'UTC')::date as day, pg_catalog.count(*)::bigint as total
    from public.name_ratings r
    where r.created_at >= ((v_today - 29)::timestamp at time zone 'UTC')
      and r.created_at < ((v_today + 1)::timestamp at time zone 'UTC')
    group by 1
  ),
  new_comments as (
    select (c.created_at at time zone 'UTC')::date as day, pg_catalog.count(*)::bigint as total
    from public.name_comments c
    where c.created_at >= ((v_today - 29)::timestamp at time zone 'UTC')
      and c.created_at < ((v_today + 1)::timestamp at time zone 'UTC')
    group by 1
  )
  select pg_catalog.coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'date', pg_catalog.to_char(days.day, 'YYYY-MM-DD'),
        'newUsers', pg_catalog.coalesce(new_users.total, 0),
        'favorites', pg_catalog.coalesce(new_favorites.total, 0),
        'ratings', pg_catalog.coalesce(new_ratings.total, 0),
        'comments', pg_catalog.coalesce(new_comments.total, 0)
      )
      order by days.day
    ),
    '[]'::jsonb
  )
  into v_result
  from days
  left join new_users on new_users.day = days.day
  left join new_favorites on new_favorites.day = days.day
  left join new_ratings on new_ratings.day = days.day
  left join new_comments on new_comments.day = days.day;

  return v_result;
end;
$function$;

revoke all on function private.get_namesia_admin_activity_trend() from public, anon, authenticated;
grant execute on function private.get_namesia_admin_activity_trend() to authenticated;

create or replace function public.get_namesia_admin_activity_trend()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_activity_trend();
$function$;

revoke all on function public.get_namesia_admin_activity_trend() from public, anon;
grant execute on function public.get_namesia_admin_activity_trend() to authenticated;

comment on function public.get_namesia_admin_activity_trend() is
  'Retourne les volumes quotidiens agrégés sur 30 jours UTC, réservés aux administrateurs et sans données personnelles.';
