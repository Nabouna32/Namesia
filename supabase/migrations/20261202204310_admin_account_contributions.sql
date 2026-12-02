create or replace function private.get_namesia_admin_account_contributions_impl(
  p_user_id uuid,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_total_comments bigint;
  v_total_ratings bigint;
  v_comments jsonb;
  v_ratings jsonb;
begin
  if (select auth.uid()) is null
    or not exists (
      select 1
      from private.admin_users a
      where a.user_id = (select auth.uid())
    )
  then
    raise exception 'Accès administrateur requis.'
      using errcode = '42501';
  end if;

  if p_user_id is null
    or p_limit is null or p_limit < 1 or p_limit > 50
    or p_offset is null or p_offset < 0 or p_offset > 100000
  then
    raise exception 'Paramètres de compte ou de pagination invalides.'
      using errcode = '22023';
  end if;

  select pg_catalog.count(*)::bigint
  into v_total_comments
  from public.name_comments c
  where c.user_id = p_user_id;

  select pg_catalog.count(*)::bigint
  into v_total_ratings
  from public.name_ratings r
  where r.user_id = p_user_id;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', contribution.id,
        'nameId', contribution.name_id,
        'slug', contribution.slug,
        'displayName', contribution.display_name,
        'body', contribution.body,
        'status', contribution.status,
        'createdAt', contribution.created_at,
        'updatedAt', contribution.updated_at,
        'moderatedAt', contribution.moderated_at
      )
      order by contribution.created_at desc, contribution.id
    ),
    '[]'::jsonb
  )
  into v_comments
  from (
    select
      c.id,
      c.name_id,
      n.slug,
      n.display_name,
      c.body,
      c.status,
      c.created_at,
      c.updated_at,
      c.moderated_at
    from public.name_comments c
    join public.names n on n.id = c.name_id
    where c.user_id = p_user_id
    order by c.created_at desc, c.id
    limit p_limit
    offset p_offset
  ) contribution;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', contribution.id,
        'nameId', contribution.name_id,
        'slug', contribution.slug,
        'displayName', contribution.display_name,
        'rating', contribution.rating,
        'createdAt', contribution.created_at,
        'updatedAt', contribution.updated_at
      )
      order by contribution.created_at desc, contribution.id
    ),
    '[]'::jsonb
  )
  into v_ratings
  from (
    select
      r.id,
      r.name_id,
      n.slug,
      n.display_name,
      r.rating,
      r.created_at,
      r.updated_at
    from public.name_ratings r
    join public.names n on n.id = r.name_id
    where r.user_id = p_user_id
    order by r.created_at desc, r.id
    limit p_limit
    offset p_offset
  ) contribution;

  return pg_catalog.jsonb_build_object(
    'accountExists', exists (select 1 from auth.users u where u.id = p_user_id),
    'totalComments', v_total_comments,
    'totalRatings', v_total_ratings,
    'comments', v_comments,
    'ratings', v_ratings
  );
end;
$function$;

revoke all on function private.get_namesia_admin_account_contributions_impl(uuid, integer, integer) from public, anon, authenticated;
grant execute on function private.get_namesia_admin_account_contributions_impl(uuid, integer, integer) to authenticated;

create or replace function public.get_namesia_admin_account_contributions(
  p_user_id uuid,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_account_contributions_impl(p_user_id, p_limit, p_offset);
$function$;

revoke all on function public.get_namesia_admin_account_contributions(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.get_namesia_admin_account_contributions(uuid, integer, integer) to authenticated;
