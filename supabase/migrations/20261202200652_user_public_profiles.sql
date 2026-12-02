-- Profils communautaires facultatifs, privés par défaut.
create table public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  handle text not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_profiles_handle_format check (
    handle = lower(handle)
    and handle ~ '^[a-z0-9][a-z0-9_-]{2,23}$'
    and handle not in (
      'admin', 'api', 'compte', 'favoris', 'historique',
      'membres', 'prenoms', 'profil', 'robots', 'sitemap'
    )
  )
);

create unique index user_profiles_handle_unique_idx
  on public.user_profiles (handle);

create index user_profiles_public_updated_at_idx
  on public.user_profiles (updated_at desc)
  where is_public = true;

comment on table public.user_profiles is
  'Pseudonymes communautaires facultatifs ; aucune ligne n’est créée sans action explicite du membre.';

alter table public.user_profiles enable row level security;

create policy user_profiles_select_public
  on public.user_profiles for select to anon
  using (is_public = true);

create policy user_profiles_select_owner
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id or is_public = true);

create policy user_profiles_insert_owner
  on public.user_profiles for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and private.is_namesia_production_origin() is true
  );

create policy user_profiles_update_owner
  on public.user_profiles for update to authenticated
  using (
    (select auth.uid()) = user_id
    and private.is_namesia_production_origin() is true
  )
  with check (
    (select auth.uid()) = user_id
    and private.is_namesia_production_origin() is true
  );

revoke all on table public.user_profiles from public, anon, authenticated;
grant select (handle, is_public, created_at, updated_at)
  on public.user_profiles to anon;
grant select (user_id, handle, is_public, created_at, updated_at)
  on public.user_profiles to authenticated;
create or replace function private.set_user_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger user_profiles_set_updated_at
  before update on public.user_profiles
  for each row execute function private.set_user_profile_updated_at();

create or replace function private.save_my_public_profile(
  p_handle text,
  p_is_public boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $
declare
  v_user_id uuid := (select auth.uid());
  v_handle text := lower(btrim(p_handle));
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if private.is_namesia_production_origin() is distinct from true then
    raise exception 'Production origin required' using errcode = '42501';
  end if;

  if v_handle !~ '^[a-z0-9][a-z0-9_-]{2,23}
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_handle text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at, up.handle
  from public.name_comments c
  join public.names n on n.id = c.name_id
  join public.name_profiles np
    on np.name_id = n.id
   and np.status = 'publie'
   and np.published_at is not null
  left join public.user_profiles up
    on up.user_id = c.user_id
   and up.is_public = true
  where c.name_id = p_name_id
    and c.status = 'published'
  order by c.created_at desc, c.id asc
  limit 20;
$$;

create or replace function public.get_public_name_comments(p_name_id uuid)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_handle text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from private.get_public_name_comments(p_name_id);
$$;

create or replace function private.get_public_profile_comments(p_handle text)
returns table (
  comment_id uuid,
  body text,
  created_at timestamptz,
  name_slug text,
  name_display_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at, n.slug, n.display_name
  from public.user_profiles up
  join public.name_comments c on c.user_id = up.user_id
  join public.names n on n.id = c.name_id
  join public.name_profiles np
    on np.name_id = n.id
   and np.status = 'publie'
   and np.published_at is not null
  where up.handle = lower(btrim(p_handle))
    and up.is_public = true
    and c.status = 'published'
  order by c.created_at desc, c.id asc
  limit 50;
$$;

create or replace function public.get_public_profile_comments(p_handle text)
returns table (
  comment_id uuid,
  body text,
  created_at timestamptz,
  name_slug text,
  name_display_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from private.get_public_profile_comments(p_handle);
$$;

revoke all on function private.save_my_public_profile(text, boolean) from public;
grant execute on function private.save_my_public_profile(text, boolean) to authenticated;
revoke all on function public.save_my_public_profile(text, boolean) from public;
grant execute on function public.save_my_public_profile(text, boolean) to authenticated;

revoke all on function private.get_public_name_comments(uuid) from public;
revoke all on function private.get_public_profile_comments(text) from public;
grant execute on function private.get_public_name_comments(uuid) to anon, authenticated;
grant execute on function private.get_public_profile_comments(text) to anon, authenticated;

revoke all on function public.get_public_name_comments(uuid) from public;
revoke all on function public.get_public_profile_comments(text) from public;
grant execute on function public.get_public_name_comments(uuid) to anon, authenticated;
grant execute on function public.get_public_profile_comments(text) to anon, authenticated;

    or v_handle in (
      'admin', 'api', 'compte', 'favoris', 'historique',
      'membres', 'prenoms', 'profil', 'robots', 'sitemap'
    )
  then
    raise exception 'Invalid public handle' using errcode = '22023';
  end if;

  insert into public.user_profiles (user_id, handle, is_public)
  values (v_user_id, v_handle, p_is_public)
  on conflict (user_id) do update
    set handle = excluded.handle,
        is_public = excluded.is_public,
        updated_at = now();
end;
$;

create or replace function public.save_my_public_profile(
  p_handle text,
  p_is_public boolean
)
returns void
language sql
security invoker
set search_path = ''
as $
  select private.save_my_public_profile(p_handle, p_is_public);
$;

create or replace function private.get_public_name_comments(p_name_id uuid)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_handle text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at, up.handle
  from public.name_comments c
  join public.names n on n.id = c.name_id
  join public.name_profiles np
    on np.name_id = n.id
   and np.status = 'publie'
   and np.published_at is not null
  left join public.user_profiles up
    on up.user_id = c.user_id
   and up.is_public = true
  where c.name_id = p_name_id
    and c.status = 'published'
  order by c.created_at desc, c.id asc
  limit 20;
$$;

create or replace function public.get_public_name_comments(p_name_id uuid)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_handle text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from private.get_public_name_comments(p_name_id);
$$;

create or replace function private.get_public_profile_comments(p_handle text)
returns table (
  comment_id uuid,
  body text,
  created_at timestamptz,
  name_slug text,
  name_display_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at, n.slug, n.display_name
  from public.user_profiles up
  join public.name_comments c on c.user_id = up.user_id
  join public.names n on n.id = c.name_id
  join public.name_profiles np
    on np.name_id = n.id
   and np.status = 'publie'
   and np.published_at is not null
  where up.handle = lower(btrim(p_handle))
    and up.is_public = true
    and c.status = 'published'
  order by c.created_at desc, c.id asc
  limit 50;
$$;

create or replace function public.get_public_profile_comments(p_handle text)
returns table (
  comment_id uuid,
  body text,
  created_at timestamptz,
  name_slug text,
  name_display_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from private.get_public_profile_comments(p_handle);
$$;

revoke all on function private.get_public_name_comments(uuid) from public;
revoke all on function private.get_public_profile_comments(text) from public;
grant execute on function private.get_public_name_comments(uuid) to anon, authenticated;
grant execute on function private.get_public_profile_comments(text) to anon, authenticated;

revoke all on function public.get_public_name_comments(uuid) from public;
revoke all on function public.get_public_profile_comments(text) from public;
grant execute on function public.get_public_name_comments(uuid) to anon, authenticated;
grant execute on function public.get_public_profile_comments(text) to anon, authenticated;
