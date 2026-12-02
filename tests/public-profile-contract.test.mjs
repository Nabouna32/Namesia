import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202200652_user_public_profiles.sql", import.meta.url), "utf8");
const hardeningMigration = await readFile(new URL("../supabase/migrations/20261202200731_harden_user_public_profiles.sql", import.meta.url), "utf8");
const lookupMigration = await readFile(new URL("../supabase/migrations/20261202201408_secure_public_profile_lookup.sql", import.meta.url), "utf8");
const settings = await readFile(new URL("../components/features/account/ProfileSettings.tsx", import.meta.url), "utf8");
const settingsPage = await readFile(new URL("../app/compte/profil/page.tsx", import.meta.url), "utf8");
const publicPage = await readFile(new URL("../app/membres/[handle]/page.tsx", import.meta.url), "utf8");
const community = await readFile(new URL("../components/features/community/NameCommunity.tsx", import.meta.url), "utf8");
const account = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
const rlsTest = await readFile(new URL("./sql/public-profile-rls.sql", import.meta.url), "utf8");

test("les profils sont facultatifs, privés par défaut et sans données civiles", () => {
  assert.match(migration, /create table public\.user_profiles/);
  assert.match(migration, /is_public boolean not null default false/);
  assert.match(migration, /handle text not null/);
  assert.match(migration, /references auth\.users \(id\) on delete cascade/);
  assert.match(migration, /user_profiles_handle_format/);
  assert.match(migration, /user_profiles_handle_unique_idx/);
  assert.match(migration, /create policy user_profiles_select_public[\s\S]*?to anon[\s\S]*?using \(is_public = true\)/);
  assert.match(migration, /create policy user_profiles_select_owner[\s\S]*?auth\.uid\(\)[\s\S]*?user_id/);
  assert.doesNotMatch(migration, /email|avatar_url|biography|bio text/i);
});

test("les écritures de profil passent par une RPC authentifiée et contrôlée par origine", () => {
  assert.match(migration, /private\.save_my_public_profile\([\s\S]*?security definer[\s\S]*?auth\.uid\(\)[\s\S]*?is_namesia_production_origin\(\) is distinct from true/);
  assert.match(migration, /public\.save_my_public_profile\([\s\S]*?security invoker/);
  assert.match(migration, /grant execute on function public\.save_my_public_profile\(text, boolean\) to authenticated/);
  assert.match(migration, /revoke all on table public\.user_profiles from public, anon, authenticated/);
  assert.doesNotMatch(migration, /grant (insert|update) \([^)]*\)\s+on public\.user_profiles to authenticated/);
  assert.match(hardeningMigration, /revoke select \(user_id\) on table public\.user_profiles from authenticated/);
  assert.match(hardeningMigration, /revoke all on function private\.set_user_profile_updated_at\(\) from public, anon, authenticated/);
  assert.ok(lookupMigration.includes("create policy user_profiles_select_owner"));
  assert.ok(lookupMigration.includes("using ((select auth.uid()) = user_id);"));
  assert.ok(lookupMigration.includes("private.get_public_profile(p_handle text)"));
  assert.ok(lookupMigration.includes("public.get_public_profile(p_handle text)"));
});

test("les profils et contributions publiques ne révèlent que le contenu publié", () => {
  assert.match(migration, /private\.get_public_name_comments\(p_name_id uuid\)[\s\S]*?security definer/);
  assert.match(migration, /c\.status = 'published'/);
  assert.match(migration, /up\.is_public = true/);
  assert.match(migration, /public\.get_public_name_comments\(p_name_id uuid\)[\s\S]*?security invoker/);
  assert.match(migration, /private\.get_public_profile_comments\(p_handle text\)[\s\S]*?up\.is_public = true[\s\S]*?c\.status = 'published'/);
  assert.match(migration, /np\.status = 'publie'[\s\S]*?np\.published_at is not null/);
  assert.match(migration, /limit 50/);
  assert.match(community, /rpc\("get_public_name_comments"/);
  assert.match(community, /comment\.author_handle[\s\S]*?\/membres\//);
});

test("le membre contrôle l’activation et la désactivation depuis son espace privé", () => {
  assert.match(settingsPage, /auth\.getUser\(\)/);
  assert.match(settingsPage, /redirect\("\/compte\?redirect=%2Fcompte%2Fprofil"\)/);
  assert.match(settings, /useState\(initialProfile\?\.is_public \?\? false\)/);
  assert.match(settings, /rpc\("save_my_public_profile"/);
  assert.match(settings, /window\.location\.origin === process\.env\.NEXT_PUBLIC_SITE_URL/);
  assert.match(settings, /Vous pouvez désactiver cette visibilité à tout moment/);
  assert.match(account, /communityProfile: profileResult\.data/);
  assert.match(account, /from\("user_profiles"\)[\s\S]*?maybeSingle\(\)/);
  assert.match(accountPage, /\/compte\/profil/);
  assert.ok(publicPage.includes('rpc("get_public_profile_comments"'));
  assert.ok(publicPage.includes('rpc("get_public_profile"'));
  assert.doesNotMatch(publicPage, /from\("user_profiles"\)/);
  assert.match(rlsTest, /anon-private-profile/);
  assert.match(rlsTest, /anon-private-profile-rpc/);
  assert.match(rlsTest, /anon-public-profile-rpc/);
  assert.match(rlsTest, /authenticated-public-profile-direct/);
  assert.match(rlsTest, /authenticated-public-profile-rpc/);
  assert.match(rlsTest, /public-name-comment-private-author-redacted/);
  assert.match(rlsTest, /private-profile-contributions/);
  assert.match(rlsTest, /deleted-account-profile-cascade/);
  assert.match(rlsTest, /deleted-account-comment-cascade/);
  assert.match(rlsTest, /has_column_privilege\('authenticated',[\s\S]*?user_id/);
  assert.match(rlsTest, /rollback;/);
});
