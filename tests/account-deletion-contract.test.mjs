import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202103116_prevent_last_admin_deletion.sql", import.meta.url), "utf8");
const edgeFunction = await readFile(new URL("../supabase/functions/delete-account/index.ts", import.meta.url), "utf8");
const deploymentWorkflow = await readFile(new URL("../.github/workflows/supabase-functions.yml", import.meta.url), "utf8");
const accountClient = await readFile(new URL("../components/features/account/DeleteAccountSection.tsx", import.meta.url), "utf8");
const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
const ciWorkflow = await readFile(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
const supabaseConfig = await readFile(new URL("../supabase/config.toml", import.meta.url), "utf8");
const accountRlsTest = await readFile(new URL("./sql/account-data-rls.sql", import.meta.url), "utf8");

test("la base interdit la suppression du dernier administrateur", () => {
  assert.match(migration, /before delete on auth\.users/i);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /pg_advisory_xact_lock/);
  assert.match(migration, /v_admin_count <= 1/);
  assert.match(migration, /security definer/i);
  assert.match(migration, /set search_path = ''/);
});

test("la suppression Auth exige origine, session, mot de passe et confirmation", () => {
  assert.match(edgeFunction, /https:\/\/namesia\.nabouna\.workers\.dev/);
  assert.match(edgeFunction, /request\.headers\.get\("origin"\)/);
  assert.match(edgeFunction, /auth\.getUser\(accessToken\)/);
  assert.match(edgeFunction, /request\.method === "GET"/);
  assert.match(edgeFunction, /JSON\.stringify\(\{ ready: true \}\)/);
  assert.match(edgeFunction, /signInWithPassword/);
  assert.match(edgeFunction, /body\.confirmation !== "SUPPRIMER"/);
  assert.match(edgeFunction, /auth\.admin\.deleteUser\(user\.id\)/);
  assert.doesNotMatch(edgeFunction, /body\.userId|body\.user_id/);
});

test("le parcours utilisateur demande une confirmation et ne fonctionne qu’en production", () => {
  assert.match(accountClient, /functions\.invoke\("delete-account", \{ method: "GET" \}\)/);
  assert.match(accountClient, /serviceAvailable/);
  assert.match(accountClient, /window\.location\.origin === process\.env\.NEXT_PUBLIC_SITE_URL/);
  assert.match(accountClient, /confirmation !== "SUPPRIMER"/);
  assert.match(accountClient, /signOut\(\{ scope: "local" \}\)/);
});

test("le déploiement des fonctions est réservé à main et aux secrets prévus", () => {
  assert.match(deploymentWorkflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(deploymentWorkflow, /secrets\.SUPABASE_ACCESS_TOKEN/);
  assert.match(deploymentWorkflow, /vars\.SUPABASE_PROJECT_REF/);
  assert.match(deploymentWorkflow, /supabase functions deploy delete-account/);
  assert.match(ciWorkflow, /deno check supabase\/functions\/delete-account\/index\.ts/);
  assert.match(supabaseConfig, /project_id = "ftiikxwjaduecvuexlkk"/);
  assert.match(supabaseConfig, /verify_jwt = true/);
  assert.match(deploymentWorkflow, /supabase\/config\.toml/);
});

test("le retour de connexion accepte la destination historique", () => {
  assert.match(accountPage, /value === "\/historique"/);
});


test("la suppression Auth efface les favoris, préférences et historiques par cascade", () => {
  assert.ok(accountRlsTest.includes("delete from auth.users"));
  assert.ok(accountRlsTest.includes("delete-account-favorites"));
  assert.ok(accountRlsTest.includes("delete-account-preferences"));
  assert.ok(accountRlsTest.includes("delete-account-history"));
  assert.ok(accountRlsTest.includes("delete-account-comments"));
  assert.ok(accountRlsTest.includes("delete-account-ratings"));
  assert.ok(accountRlsTest.includes("delete-account-reports"));
  assert.ok(accountRlsTest.includes("delete-account-profile"));
  assert.ok(accountRlsTest.includes("comment-survives-other-deletion"));
  assert.ok(accountRlsTest.includes("<> 24"));
  assert.ok(accountRlsTest.includes("rollback;"));
});
