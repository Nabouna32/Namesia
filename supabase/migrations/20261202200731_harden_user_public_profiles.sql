-- Keep internal Auth identifiers private even from authenticated readers.
revoke select (user_id) on table public.user_profiles from authenticated;

-- Trigger-only helper; no direct execution through the Data API.
revoke all on function private.set_user_profile_updated_at() from public, anon, authenticated;
