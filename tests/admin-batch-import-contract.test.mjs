import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseAdminBatchImportResult } from "../lib/admin-batch-import.ts";

const route = await readFile(new URL("../app/api/admin/prenoms/batch/route.ts", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20261202122003_admin_batch_import.sql", import.meta.url), "utf8");
const client = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../app/admin/admin.module.css", import.meta.url), "utf8");

const validEntry = {
  profileId: "123e4567-e89b-42d3-a456-426614174000",
  version: 2,
  slug: "amelie",
  displayName: "Amélie"
};

test("le parseur accepte un résultat complet et ordonné de l'import par lot", () => {
  assert.deepEqual(parseAdminBatchImportResult({ imports: [validEntry] }, 1), [validEntry]);
});

test("le parseur refuse les résultats incomplets ou mal typés", () => {
  for (const [value, expectedCount] of [
    [{ imports: [] }, 1],
    [{ imports: [validEntry] }, 2],
    [{ imports: [{ ...validEntry, version: 0 }] }, 1],
    [{ imports: [{ ...validEntry, profileId: "not-a-uuid" }] }, 1],
    [{ imports: [{ ...validEntry, slug: "Amélie" }] }, 1],
    [{ imports: [{ ...validEntry, displayName: "" }] }, 1],
    [{ imports: [null] }, 1]
  ]) {
    assert.throws(() => parseAdminBatchImportResult(value, expectedCount));
  }
  assert.throws(() => parseAdminBatchImportResult({ imports: [validEntry] }, 21));
});

test("l'API impose authentification, limites de taille, validation des fiches et RPC unique", () => {
  assert.match(route, /requireAdmin\(request\)/);
  assert.match(route, /MAX_BATCH_SIZE = 20/);
  assert.match(route, /MAX_REQUEST_BYTES = 1_048_576/);
  assert.match(route, /parseFichePrenom\(value\)/);
  assert.match(route, /new Set<string>\(\)/);
  assert.match(route, /rpc\("import_name_profiles_batch"/);
  assert.match(route, /data\.length !== fiches\.length/);
  assert.match(route, /status: 201/);
});

test("la fonction SQL est atomique, invoker, réservée aux admins et ne publie rien", () => {
  assert.match(migration, /security invoker/);
  assert.match(migration, /search_path = ''/);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /jsonb_array_length\(p_fiches\) not between 1 and 20/);
  assert.match(migration, /v_slug = any\(v_seen_slugs\)/);
  assert.match(migration, /public\.import_name_profile\(/);
  assert.match(migration, /revoke all on function public\.import_name_profiles_batch\(jsonb\) from public, anon/);
  assert.match(migration, /grant execute on function public\.import_name_profiles_batch\(jsonb\) to authenticated/);
  assert.doesNotMatch(migration, /security definer|publish_name_profile/i);
});

test("l'interface prévisualise les fichiers et confirme une création en brouillon", () => {
  assert.match(client, /multiple/);
  assert.match(client, /preparerLot/);
  assert.match(client, /batchPreview\.some/);
  assert.match(client, /parseAdminBatchImportResult/);
  assert.match(client, /Aucune fiche ne sera publiée automatiquement/);
  assert.match(client, /importerLot/);
  assert.match(styles, /\.batchImport/);
  assert.match(styles, /\.batchPreviewError/);
  assert.match(styles, /@media \(max-width: 560px\)/);
});
