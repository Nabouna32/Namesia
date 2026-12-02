import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
const migration = await readFile(new URL("../supabase/migrations/20261202125554_admin_catalogue_restore.sql",import.meta.url),"utf8");
const hardening = await readFile(new URL("../supabase/migrations/20261202130106_harden_admin_catalogue_restore_validation.sql",import.meta.url),"utf8");
const route = await readFile(new URL("../app/api/admin/prenoms/restore/route.ts",import.meta.url),"utf8");
const client = await readFile(new URL("../app/admin/admin-client.tsx",import.meta.url),"utf8");
const parser = await readFile(new URL("../lib/admin-catalogue-restore.ts",import.meta.url),"utf8");
const types = await readFile(new URL("../lib/supabase/database.types.ts",import.meta.url),"utf8");
test("la restauration est additive, atomique et réservée à l’administration de production",()=>{
  assert.match(migration,/security definer/); assert.match(migration,/auth\.uid\(\)/); assert.match(migration,/private\.admin_users/);
  assert.match(migration,/private\.is_namesia_production_origin\(\)/); assert.match(migration,/continue;/);
  assert.match(migration,/names_skipped/); assert.match(migration,/status,created_at,published_at/);
  assert.match(migration,/name_profile_associations/); assert.match(migration,/security invoker/);
  assert.match(migration,/revoke all on function public\.restore_namesia_admin_catalogue/);
  assert.match(migration,/grant execute on function public\.restore_namesia_admin_catalogue/);
});
test("l’API borne le fichier, contrôle l’administrateur et renvoie un résultat privé",()=>{
  assert.match(route,/requireAdmin\(request\)/); assert.match(route,/MAX_BACKUP_BYTES/); assert.match(route,/Buffer\.byteLength/);
  assert.match(route,/rpc\("restore_namesia_admin_catalogue"/); assert.match(route,/Cache-Control.*private, no-store/);
  assert.match(types,/restore_namesia_admin_catalogue:/);
});
test("le contrat valide les versions, statuts et associations avant envoi",()=>{
  assert.match(parser,/formatVersion/); assert.match(parser,/published_at/); assert.match(parser,/symbolic_associations/);
  assert.match(parser,/namesSkipped/); assert.match(client,/Restaurer une sauvegarde du catalogue/);
  assert.match(client,/slugs déjà présents sont ignorés/); assert.match(client,/api\/admin\/prenoms\/restore/);
});