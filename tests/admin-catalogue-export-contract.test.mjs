import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202123532_admin_catalogue_export.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/admin/prenoms/export/route.ts", import.meta.url), "utf8");
const client = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../app/admin/admin.module.css", import.meta.url), "utf8");
const types = await readFile(new URL("../lib/supabase/database.types.ts", import.meta.url), "utf8");

test("l'export SQL contient toutes les versions et associations sans métadonnées privées", () => {
  assert.match(migration, /security definer/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /security invoker/);
  assert.match(migration, /jsonb_agg/);
  assert.match(migration, /name_profiles p/);
  assert.match(migration, /name_profile_associations a/);
  assert.match(migration, /symbolic_associations/);
  assert.match(migration, /schema_version/);
  assert.match(migration, /published_at/);
  assert.match(migration, /revoke all on function public\.get_namesia_admin_catalogue_export\(\) from public, anon/);
  assert.match(migration, /grant execute on function public\.get_namesia_admin_catalogue_export\(\) to authenticated/);
  assert.doesNotMatch(migration, /auth\.users|raw_user_meta_data|email|generation_metadata|user_name_history/i);
});

test("l'API impose les droits admin et renvoie un fichier JSON sans cache", () => {
  assert.match(route, /requireAdmin\(request\)/);
  assert.match(route, /rpc\("get_namesia_admin_catalogue_export"\)/);
  assert.match(route, /formatVersion/);
  assert.match(route, /exportedAt/);
  assert.match(route, /Array\.isArray\(data\.names\)/);
  assert.match(route, /Content-Disposition/);
  assert.match(route, /Cache-Control.*private, no-store/);
  assert.match(route, /status: error\.code === "42501" \? 403 : 503/);
  assert.match(types, /get_namesia_admin_catalogue_export:/);
});

test("l'administration propose le téléchargement de la sauvegarde JSON sur mobile", () => {
  assert.match(client, /Télécharger une sauvegarde JSON/);
  assert.match(client, /fetch\("\/api\/admin\/prenoms\/export"/);
  assert.match(client, /response\.blob\(\)/);
  assert.match(client, /namesia-catalogue-/);
  assert.match(client, /link\.click\(\)/);
  assert.match(styles, /\.catalogTools/);
  assert.match(styles, /@media \(max-width: 640px\)/);
});
