-- Authenticated members read only their own profile row directly.
-- Public profile lookups go through a sanitized RPC that never returns Auth IDs.
drop policy if exists user_profiles_select_owner on public.user_profiles;

create policy user_profiles_select_owner
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

create or replace function private.get_public_profile(p_handle text)
returns table (handle text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select up.handle, up.created_at
  from public.user_profiles up
  where up.handle = lower(btrim(p_handle))
    and up.is_public = true
  limit 1;
$$;

create or replace function public.get_public_profile(p_handle text)
returns table (handle text, created_at timestamptz)
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from private.get_public_profile(p_handle);
$$;

revoke all on function private.get_public_profile(text) from public;
grant execute on function private.get_public_profile(text) to anon, authenticated;
revoke all on function public.get_public_profile(text) from public;
grant execute on function public.get_public_profile(text) to anon, authenticated;
