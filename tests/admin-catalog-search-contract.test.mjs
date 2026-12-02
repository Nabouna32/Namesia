import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const route = await readFile(new URL("../app/api/admin/prenoms/route.ts", import.meta.url), "utf8");
const client = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../app/admin/admin.module.css", import.meta.url), "utf8");

test("la recherche du catalogue admin est validée côté serveur et bornée", () => {
  assert.match(route, /searchParams\.get\("q"\)/);
  assert.match(route, /search\.length > 60/);
  assert.match(route, /\\p\{L\}/);
  assert.match(route, /\\p\{N\}/);
  assert.match(route, /catalogQuery\.or\(/);
  assert.match(route, /display_name\.ilike/);
  assert.match(route, /slug\.ilike/);
  assert.match(route, /requireAdmin\(request\)/);
  assert.match(route, /Cache-Control.*private, no-store/);
});

test("l'interface applique la recherche, réinitialise la pagination et conserve le chargement progressif", () => {
  assert.match(client, /catalogSearch/);
  assert.match(client, /catalogFilter/);
  assert.match(client, /new URLSearchParams\(\{ offset: String\(offset\) \}\)/);
  assert.match(client, /searchParams\.set\("q", catalogFilter\)/);
  assert.match(client, /setCatalogOffset\(0\)/);
  assert.match(client, /Effacer la recherche/);
  assert.match(client, /Charger les fiches suivantes/);
  assert.match(client, /Aucun prénom ne correspond à cette recherche/);
});

test("la recherche reste utilisable sur les petits écrans", () => {
  assert.match(styles, /\.catalogSearch/);
  assert.match(styles, /@media \(max-width: 560px\)/);
  assert.match(styles, /flex-direction: column/);
});
