import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202204310_admin_account_contributions.sql", import.meta.url), "utf8");
const correction = await readFile(new URL("../supabase/migrations/20261202204503_fix_admin_account_contributions_coalesce.sql", import.meta.url), "utf8");
const wrapperMigration = await readFile(new URL("../supabase/migrations/20261202205159_create_admin_account_contributions_wrapper.sql", import.meta.url), "utf8");
const accountExistsMigration = await readFile(new URL("../supabase/migrations/20261202204657_admin_account_contributions_account_exists.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/admin/accounts/[id]/contributions/route.ts", import.meta.url), "utf8");
const parser = await readFile(new URL("../lib/admin-account-contributions.ts", import.meta.url), "utf8");
const page = await readFile(new URL("../app/admin/accounts/[id]/page.tsx", import.meta.url), "utf8");
const client = await readFile(new URL("../components/features/admin/AdminAccountContributionsClient.tsx", import.meta.url), "utf8");
const directory = await readFile(new URL("../components/features/admin/AdminAccountsClient.tsx", import.meta.url), "utf8");
const sqlTest = await readFile(new URL("./sql/admin-account-contributions.sql", import.meta.url), "utf8");

test("la RPC de contributions est réservée aux administrateurs et ne retourne pas d'identifiant Auth", () => {
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /security definer/);
  assert.match(wrapperMigration, /public\.get_namesia_admin_account_contributions[\s\S]*?security invoker/);
  assert.match(wrapperMigration, /grant execute on function public\.get_namesia_admin_account_contributions[\s\S]*?to authenticated/);
  assert.doesNotMatch(migration, /'user_id'\s*,/);
  assert.match(correction, /select coalesce\(/);
  assert.doesNotMatch(correction, /pg_catalog\.coalesce/);
});

test("la route vérifie l'administrateur, l'UUID, la pagination et le cache privé", () => {
  assert.match(route, /requireAdmin\(request\)/);
  assert.match(route, /uuidPattern\.test\(id\)/);
  assert.match(route, /page > 4000/);
  assert.match(route, /Cache-Control.*private, no-store/);
  assert.match(route, /get_namesia_admin_account_contributions/);
});

test("le contrat valide les commentaires et les notes avant affichage", () => {
  assert.match(parser, /pending.*published.*rejected/);
  assert.match(parser, /item\.rating < 1/);
  assert.match(parser, /item\.rating > 5/);
  assert.match(parser, /comments\.length > 50/);
  assert.match(parser, /ratings\.length > 50/);
});

test("la vue est consultative et accessible depuis l'annuaire", () => {
  assert.match(page, /AdminAccessGate/);
  assert.match(client, /Commentaires/);
  assert.match(client, /Notes/);
  assert.match(client, /statusLabels/);
  assert.doesNotMatch(client, /method:\s*["'](PATCH|DELETE)["']/);
  assert.match(directory, /\/admin\/accounts\/\$\{account\.id\}/);
});

test("le test SQL vérifie l'administrateur, le refus non-admin et le rollback", () => {
  assert.match(sqlTest, /admin-account-exists/);
  assert.match(sqlTest, /missing-account-exists/);
  assert.match(sqlTest, /missing-account-empty-arrays/);
  assert.match(sqlTest, /admin-comment-count/);
  assert.match(sqlTest, /admin-rating-count/);
  assert.match(sqlTest, /nonadmin-denied/);
  assert.match(sqlTest, /anon-cannot-execute/);
  assert.match(sqlTest, /rollback;/);
});


test("la RPC renvoie seulement un booléen d'existence pour distinguer un compte supprimé", () => {
  assert.match(accountExistsMigration, /'accountExists', exists \(select 1 from auth\.users u where u\.id = p_user_id\)/);
  assert.match(accountExistsMigration, /security definer[\s\S]*?set search_path = ''/);
  assert.match(client, /parsedContributions\.accountExists/);
  assert.doesNotMatch(client, /api\/admin\/accounts\?page=/);
  assert.match(sqlTest, /admin-account-exists/);
});
