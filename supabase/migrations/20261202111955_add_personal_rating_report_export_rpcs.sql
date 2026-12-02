create or replace function private.get_my_name_ratings()
returns table (
  name_id uuid,
  rating smallint,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select r.name_id, r.rating, r.created_at, r.updated_at
  from public.name_ratings r
  where r.user_id = (select auth.uid())
  order by r.updated_at desc;
$$;

revoke all on function private.get_my_name_ratings() from public, anon, authenticated;
grant execute on function private.get_my_name_ratings() to authenticated;

create or replace function public.get_my_name_ratings()
returns table (
  name_id uuid,
  rating smallint,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.get_my_name_ratings();
$$;

revoke all on function public.get_my_name_ratings() from public, anon;
grant execute on function public.get_my_name_ratings() to authenticated;

create or replace function private.get_my_name_comment_reports()
returns table (
  id uuid,
  comment_id uuid,
  reason text,
  details text,
  status text,
  created_at timestamptz,
  reviewed_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select r.id, r.comment_id, r.reason, r.details, r.status, r.created_at, r.reviewed_at
  from public.name_comment_reports r
  where r.reporter_id = (select auth.uid())
  order by r.created_at desc;
$$;

revoke all on function private.get_my_name_comment_reports() from public, anon, authenticated;
grant execute on function private.get_my_name_comment_reports() to authenticated;

create or replace function public.get_my_name_comment_reports()
returns table (
  id uuid,
  comment_id uuid,
  reason text,
  details text,
  status text,
  created_at timestamptz,
  reviewed_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.get_my_name_comment_reports();
$$;

revoke all on function public.get_my_name_comment_reports() from public, anon;
grant execute on function public.get_my_name_comment_reports() to authenticated;
