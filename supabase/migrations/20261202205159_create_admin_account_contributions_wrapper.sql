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

revoke all on function private.get_namesia_admin_account_contributions_impl(uuid, integer, integer) from public, anon, authenticated;
grant execute on function private.get_namesia_admin_account_contributions_impl(uuid, integer, integer) to authenticated;
