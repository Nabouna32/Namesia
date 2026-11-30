alter table public.namesia_settings
add column production_origin text not null default 'https://namesia.nabouna.workers.dev';

drop policy "Administrateurs modifient le réglage des inscriptions"
on public.namesia_settings;

revoke update on table public.namesia_settings from authenticated;

create or replace function private.update_namesia_signup_enabled(p_enabled boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_origin text;
  v_production_origin text;
begin
  if auth.uid() is null or not exists (
    select 1
    from private.admin_users a
    where a.user_id = (select auth.uid())
  ) then
    raise exception 'Cette opération nécessite un compte administrateur.'
      using errcode = '42501';
  end if;

  select s.production_origin
  into v_production_origin
  from public.namesia_settings s
  where s.id = 1;

  if not found then
    raise exception 'La configuration du site est introuvable.';
  end if;

  v_request_origin := current_setting('request.headers', true)::jsonb ->> 'origin';

  if v_request_origin is distinct from v_production_origin then
    raise exception 'Cette opération est réservée à l’origine de production.'
      using errcode = '42501';
  end if;

  update public.namesia_settings
  set public_signup_enabled = p_enabled
  where id = 1;

  return p_enabled;
end;
$$;

revoke all on function private.update_namesia_signup_enabled(boolean) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.update_namesia_signup_enabled(boolean) to authenticated;

create or replace function public.update_namesia_signup_enabled(p_enabled boolean)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.update_namesia_signup_enabled(p_enabled);
$$;

revoke all on function public.update_namesia_signup_enabled(boolean) from public, anon;
grant execute on function public.update_namesia_signup_enabled(boolean) to authenticated;
