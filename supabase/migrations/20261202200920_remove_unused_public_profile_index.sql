-- There is no public member directory or query ordered by profile update time.
-- Keep only the unique handle index required by direct profile lookup.
drop index if exists public.user_profiles_public_updated_at_idx;
