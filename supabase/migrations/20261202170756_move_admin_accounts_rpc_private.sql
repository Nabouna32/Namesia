create or replace function private.get_namesia_admin_accounts_impl(
  p_limit integer default 25,
  p_offset integer default 0,
  p_search text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_total bigint;
  v_accounts jsonb;
  v_search text := nullif(pg_catalog.btrim(p_search), '');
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

  if p_limit is null or p_limit < 1 or p_limit > 100
    or p_offset is null or p_offset < 0
    or (v_search is not null and pg_catalog.char_length(v_search) > 120)
  then
    raise exception 'Paramètres de pagination ou de recherche invalides.'
      using errcode = '22023';
  end if;

  select pg_catalog.count(*)::bigint
  into v_total
  from auth.users u
  where v_search is null
    or pg_catalog.strpos(pg_catalog.lower(coalesce(u.email, '')), pg_catalog.lower(v_search)) > 0
    or u.id::text = v_search;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', account.id,
        'email', account.email,
        'createdAt', account.created_at,
        'lastSignInAt', account.last_sign_in_at,
        'status', case
          when account.banned_until is not null and account.banned_until > pg_catalog.now() then 'suspended'
          else 'active'
        end,
        'isAdmin', account.is_admin,
        'commentsCount', account.comments_count,
        'ratingsCount', account.ratings_count
      )
      order by account.created_at desc, account.id
    ),
    '[]'::jsonb
  )
  into v_accounts
  from (
    select
      u.id,
      u.email,
      u.created_at,
      u.last_sign_in_at,
      u.banned_until,
      exists (
        select 1
        from private.admin_users a
        where a.user_id = u.id
      ) as is_admin,
      (
        select pg_catalog.count(*)::integer
        from public.name_comments c
        where c.user_id = u.id
      ) as comments_count,
      (
        select pg_catalog.count(*)::integer
        from public.name_ratings r
        where r.user_id = u.id
      ) as ratings_count
    from auth.users u
    where v_search is null
      or pg_catalog.strpos(pg_catalog.lower(coalesce(u.email, '')), pg_catalog.lower(v_search)) > 0
      or u.id::text = v_search
    order by u.created_at desc, u.id
    limit p_limit
    offset p_offset
  ) account;

  return pg_catalog.jsonb_build_object('total', v_total, 'accounts', v_accounts);
end;
$function$;

revoke all on function private.get_namesia_admin_accounts_impl(integer, integer, text) from public, anon, authenticated;
grant execute on function private.get_namesia_admin_accounts_impl(integer, integer, text) to authenticated;

create or replace function public.get_namesia_admin_accounts(
  p_limit integer default 25,
  p_offset integer default 0,
  p_search text default null
)
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_namesia_admin_accounts_impl(p_limit, p_offset, p_search);
$function$;

revoke all on function public.get_namesia_admin_accounts(integer, integer, text) from public, anon, authenticated;
grant execute on function public.get_namesia_admin_accounts(integer, integer, text) to authenticated;
