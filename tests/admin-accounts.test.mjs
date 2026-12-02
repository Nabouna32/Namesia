import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { parseAdminAccounts } from "../lib/admin-accounts.ts";

const migration = await readFile(new URL("../supabase/migrations/20261202170416_admin_account_directory.sql", import.meta.url), "utf8");
const correction = await readFile(new URL("../supabase/migrations/20261202170604_fix_admin_accounts_coalesce.sql", import.meta.url), "utf8");
const privateMigration = await readFile(new URL("../supabase/migrations/20261202170756_move_admin_accounts_rpc_private.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/admin/accounts/route.ts", import.meta.url), "utf8");
const page = await readFile(new URL("../app/admin/accounts/page.tsx", import.meta.url), "utf8");
const client = await readFile(new URL("../components/features/admin/AdminAccountsClient.tsx", import.meta.url), "utf8");

const account = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "membre@example.test",
  createdAt: "2026-12-01T10:00:00.000Z",
  lastSignInAt: null,
  status: "active",
  isAdmin: false,
  commentsCount: 2,
  ratingsCount: 1
};

test("le parseur accepte une page de comptes conforme", () => {
  assert.deepEqual(parseAdminAccounts({ total: 1, accounts: [account] }), {
    total: 1,
    accounts: [account]
  });
});

test("le parseur refuse les compteurs, statuts et dates invalides", () => {
  for (const invalid of [
    { total: -1, accounts: [] },
    { total: 1, accounts: [{ ...account, commentsCount: -1 }] },
    { total: 1, accounts: [{ ...account, status: "deleted" }] },
    { total: 1, accounts: [{ ...account, createdAt: "invalid" }] },
    { total: 0, accounts: [account] }
  ]) {
    assert.throws(() => parseAdminAccounts(invalid));
  }
});

test("la RPC vérifie l'administrateur, borne la pagination et ne retourne que les champs approuvés", () => {
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /p_limit > 100/);
  assert.match(migration, /commentsCount/);
  assert.match(migration, /ratingsCount/);
  assert.match(migration, /revoke all on function[\s\S]*from public, anon, authenticated/);
  assert.match(migration, /grant execute[\s\S]*to authenticated/);
  assert.doesNotMatch(migration, /password|raw_user_meta_data|app_metadata/);
  assert.match(correction, /coalesce\(u\.email, ''\)/);
  assert.doesNotMatch(correction, /pg_catalog\.coalesce/);
  assert.match(privateMigration, /private\.get_namesia_admin_accounts_impl/);
  assert.match(privateMigration, /security definer/);
  assert.match(privateMigration, /public\.get_namesia_admin_accounts[\s\S]*?security invoker/);
});

test("la route impose l'accès administrateur, valide la pagination et interdit le cache", () => {
  assert.match(route, /requireAdmin\(request\)/);
  assert.match(route, /Number\.isSafeInteger/);
  assert.match(route, /search\.length > 120/);
  assert.match(route, /Cache-Control.*private, no-store/);
  assert.match(page, /AdminAccessGate/);
  assert.match(client, /cache: "no-store"/);
  assert.match(client, /result\.accounts\.map/);
  assert.match(client, /<ListItem/);
});
