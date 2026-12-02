import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const script = await readFile(new URL("./sql/account-data-rls.sql", import.meta.url), "utf8");

test("le contrôle RLS utilise deux comptes synthétiques et annule toute écriture", () => {
  assert.match(script, /^begin;/m);
  assert.match(script, /rollback;\s*$/);
  assert.match(script, /namesia-rls-test-/);
  assert.match(script, /set local role authenticated;/);
  assert.match(script, /record_name_visit/);
  assert.match(script, /delete-other-favorite/);
  assert.match(script, /delete-other-history/);
  assert.match(script, /raise exception/);
});

test("le contrôle RLS couvre les favoris, préférences et historiques des deux comptes", () => {
  assert.match(script, /'A', 'favorites-own'/);
  assert.match(script, /'B', 'favorites-own'/);
  assert.match(script, /'A', 'preferences-own'/);
  assert.match(script, /'B', 'preferences-own'/);
  assert.match(script, /'A', 'history-own'/);
  assert.match(script, /'B', 'history-own'/);
  assert.match(script, /visible_rows <> 1/);
  assert.match(script, /visible_rows <> 0/);
});
