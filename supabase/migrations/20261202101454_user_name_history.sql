-- Historique privé des consultations, activé uniquement sur choix explicite.
create table public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  history_enabled boolean not null default false,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create table public.user_name_history (
  user_id uuid not null references auth.users (id) on delete cascade,
  name_id uuid not null references public.names (id) on delete cascade,
  last_viewed_at timestamptz not null default pg_catalog.now(),
  created_at timestamptz not null default pg_catalog.now(),
  primary key (user_id, name_id)
);

create index user_name_history_user_recent_idx
  on public.user_name_history (user_id, last_viewed_at desc, name_id);

alter table public.user_preferences enable row level security;
alter table public.user_name_history enable row level security;

create policy "Users read their own preferences"
  on public.user_preferences
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users read their own name history"
  on public.user_name_history
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users delete their own name history"
  on public.user_name_history
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.user_preferences from anon, authenticated;
grant select on table public.user_preferences to authenticated;

revoke all on table public.user_name_history from anon, authenticated;
grant select, delete on table public.user_name_history to authenticated;

create or replace function public.set_name_history_enabled(p_enabled boolean)
returns boolean
language plpgsql
security definer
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
security definer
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
  where user_id = v_user_id
  for update;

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

  delete from public.user_name_history
  where user_id = v_user_id
    and last_viewed_at < pg_catalog.now() - interval '30 days';

  insert into public.user_name_history (user_id, name_id, last_viewed_at)
  values (v_user_id, p_name_id, pg_catalog.now())
  on conflict (user_id, name_id) do update
    set last_viewed_at = excluded.last_viewed_at;

  delete from public.user_name_history
  where user_id = v_user_id
    and name_id in (
      select name_id
      from public.user_name_history
      where user_id = v_user_id
      order by last_viewed_at desc, name_id asc
      offset 1000
    );

  return true;
end;
$function$;

revoke all on function public.set_name_history_enabled(boolean) from public, anon, authenticated;
revoke all on function public.record_name_visit(uuid) from public, anon, authenticated;
grant execute on function public.set_name_history_enabled(boolean) to authenticated;
grant execute on function public.record_name_visit(uuid) to authenticated;

comment on table public.user_preferences is
  'Préférences privées du compte ; l’historique est désactivé par défaut.';
comment on table public.user_name_history is
  'Historique privé des fiches consultées, limité à 30 jours et 1 000 prénoms par compte.';
comment on function public.record_name_visit(uuid) is
  'Enregistre une consultation uniquement si l’utilisateur connecté a explicitement activé son historique ; purge les entrées de plus de 30 jours et conserve au plus 1 000 fiches.';
