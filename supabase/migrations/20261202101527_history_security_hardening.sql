-- Les RPC publiques restent SECURITY INVOKER ; seules les fonctions de trigger privées contournent RLS.
create policy "Users create their own preferences"
  on public.user_preferences
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own preferences"
  on public.user_preferences
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users record their own name history"
  on public.user_name_history
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update their own name history"
  on public.user_name_history
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant insert (user_id, history_enabled) on public.user_preferences to authenticated;
grant update (history_enabled, updated_at) on public.user_preferences to authenticated;
grant insert (user_id, name_id) on public.user_name_history to authenticated;
grant update (last_viewed_at) on public.user_name_history to authenticated;

create or replace function private.enforce_user_name_history_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_history_enabled boolean;
begin
  select history_enabled
  into v_history_enabled
  from public.user_preferences
  where user_id = new.user_id
  for update;

  if not found or v_history_enabled is not true then
    raise exception 'L’historique doit être activé dans les préférences du compte.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.names n
    join public.name_profiles p on p.name_id = n.id
    where n.id = new.name_id
      and p.status = 'publie'
      and p.published_at is not null
  ) then
    raise exception 'Le prénom doit posséder une fiche publiée.' using errcode = '23514';
  end if;

  delete from public.user_name_history
  where user_id = new.user_id
    and last_viewed_at < pg_catalog.now() - interval '30 days';

  if tg_op = 'INSERT' then
    delete from public.user_name_history
    where user_id = new.user_id
      and name_id in (
        select name_id
        from public.user_name_history
        where user_id = new.user_id
        order by last_viewed_at desc, name_id asc
        offset 999
      );
    new.created_at := pg_catalog.now();
  end if;

  new.last_viewed_at := pg_catalog.now();
  return new;
end;
$function$;

revoke all on function private.enforce_user_name_history_limits() from public, anon, authenticated;

create trigger enforce_user_name_history_limits
  before insert or update on public.user_name_history
  for each row
  execute function private.enforce_user_name_history_limits();

create or replace function public.set_name_history_enabled(p_enabled boolean)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  insert into public.user_preferences (user_id, history_enabled)
  values (v_user_id, p_enabled)
  on conflict (user_id) do update
    set history_enabled = excluded.history_enabled,
        updated_at = pg_catalog.now();

  if not p_enabled then
    delete from public.user_name_history
    where user_id = v_user_id;
  end if;

  return p_enabled;
end;
$function$;

create or replace function public.record_name_visit(p_name_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_history_enabled boolean;
begin
  if v_user_id is null then
    raise exception 'Authentification requise.' using errcode = '42501';
  end if;

  select history_enabled
  into v_history_enabled
  from public.user_preferences
  where user_id = v_user_id;

  if not found or v_history_enabled is not true then
    return false;
  end if;

  if not exists (
    select 1
    from public.names n
    join public.name_profiles p on p.name_id = n.id
    where n.id = p_name_id
      and p.status = 'publie'
      and p.published_at is not null
  ) then
    raise exception 'Le prénom doit posséder une fiche publiée.' using errcode = '23514';
  end if;

  insert into public.user_name_history (user_id, name_id)
  values (v_user_id, p_name_id)
  on conflict (user_id, name_id) do update
    set last_viewed_at = pg_catalog.now();

  return true;
end;
$function$;

revoke all on function public.set_name_history_enabled(boolean) from public, anon, authenticated;
revoke all on function public.record_name_visit(uuid) from public, anon, authenticated;
grant execute on function public.set_name_history_enabled(boolean) to authenticated;
grant execute on function public.record_name_visit(uuid) to authenticated;