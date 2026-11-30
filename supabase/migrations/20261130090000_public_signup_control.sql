create table public.namesia_settings (
  id smallint primary key default 1 check (id = 1),
  public_signup_enabled boolean not null default true
);

insert into public.namesia_settings (id, public_signup_enabled)
values (1, true);

alter table public.namesia_settings enable row level security;

revoke all on table public.namesia_settings from public;
revoke insert, update, delete on table public.namesia_settings from anon;
revoke insert, update, delete on table public.namesia_settings from authenticated;
revoke insert, update, delete on table public.namesia_settings from supabase_auth_admin;

grant select on table public.namesia_settings to anon, authenticated, supabase_auth_admin;
grant update on table public.namesia_settings to authenticated;

create policy "Lecture du réglage public des inscriptions"
on public.namesia_settings
for select
to anon, authenticated, supabase_auth_admin
using (true);

create policy "Administrateurs modifient le réglage des inscriptions"
on public.namesia_settings
for update
to authenticated
using (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  )
);

create or replace function private.before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_signup_enabled boolean;
begin
  select s.public_signup_enabled
  into v_signup_enabled
  from public.namesia_settings s
  where s.id = 1;

  if not found then
    raise exception 'Le réglage des inscriptions est introuvable.';
  end if;

  if v_signup_enabled is distinct from true then
    return jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'Les inscriptions sont actuellement fermées.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema private to supabase_auth_admin;
grant usage on schema public to supabase_auth_admin;
grant execute on function private.before_user_created(jsonb) to supabase_auth_admin;
revoke all on function private.before_user_created(jsonb) from public, anon, authenticated;
