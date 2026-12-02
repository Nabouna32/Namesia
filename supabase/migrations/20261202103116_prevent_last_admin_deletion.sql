create or replace function private.prevent_last_admin_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin_count bigint;
begin
  if exists (
    select 1
    from private.admin_users
    where user_id = old.id
  ) then
    perform pg_catalog.pg_advisory_xact_lock(1968342012);

    select count(*)
    into v_admin_count
    from private.admin_users;

    if v_admin_count <= 1 then
      raise exception 'Le dernier administrateur doit être conservé.'
        using errcode = '23514';
    end if;
  end if;

  return old;
end;
$function$;

revoke all on function private.prevent_last_admin_deletion() from public, anon, authenticated;

create trigger prevent_last_admin_deletion
before delete on auth.users
for each row
execute function private.prevent_last_admin_deletion();

comment on function private.prevent_last_admin_deletion() is
  'Empêche la suppression du dernier administrateur Namesia, y compris via Supabase Auth Admin API, et sérialise les suppressions administrateur concurrentes.';
