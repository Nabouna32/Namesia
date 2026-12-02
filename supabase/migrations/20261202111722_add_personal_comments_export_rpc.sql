create or replace function private.get_my_name_comments()
returns table (
  id uuid,
  name_id uuid,
  body text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = ''
as $$
  select
    c.id,
    c.name_id,
    c.body,
    c.status,
    c.created_at,
    c.updated_at
  from public.name_comments c
  where c.user_id = (select auth.uid())
  order by c.created_at desc;
$$;

revoke all on function private.get_my_name_comments() from public, anon, authenticated;
grant execute on function private.get_my_name_comments() to authenticated;

create or replace function public.get_my_name_comments()
returns table (
  id uuid,
  name_id uuid,
  body text,
  status text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from private.get_my_name_comments();
$$;

revoke all on function public.get_my_name_comments() from public, anon;
grant execute on function public.get_my_name_comments() to authenticated;
