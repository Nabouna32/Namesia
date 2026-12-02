import assert from "node:assert/strict";
import test from "node:test";
import { readAllPersonalDataPages } from "../lib/personal-data-export.ts";

test("l’export parcourt toutes les pages et ne dépend pas de la limite Supabase par défaut", async () => {
  const source = Array.from({ length: 1_201 }, (_, index) => index);
  const calls = [];

  const rows = await readAllPersonalDataPages(async (start, end, includeExactCount) => {
    calls.push({ start, end, includeExactCount });
    return {
      data: source.slice(start, end + 1),
      error: null,
      ...(includeExactCount ? { count: source.length } : {})
    };
  });

  assert.deepEqual(rows, source);
  assert.deepEqual(calls, [
    { start: 0, end: 499, includeExactCount: true },
    { start: 500, end: 999, includeExactCount: false },
    { start: 1_000, end: 1_499, includeExactCount: false }
  ]);
});

test("l’export vide exige un compte exact et retourne un tableau vide", async () => {
  const rows = await readAllPersonalDataPages(async () => ({
    data: [],
    error: null,
    count: 0
  }));
  assert.deepEqual(rows, []);
});

test("l’export échoue si Supabase omet le compte exact", async () => {
  await assert.rejects(
    readAllPersonalDataPages(async () => ({ data: [], error: null })),
    /compte exact/
  );
});

test("l’export échoue si une page manque avant le compte annoncé", async () => {
  await assert.rejects(
    readAllPersonalDataPages(async () => ({ data: [], error: null, count: 501 })),
    /interrompue/
  );
});

test("l’export propage les erreurs Supabase sans produire un fichier partiel", async () => {
  const failure = new Error("database unavailable");
  await assert.rejects(
    readAllPersonalDataPages(async () => ({ data: null, error: failure, count: 0 })),
    failure
  );
});

test("la taille de page doit être un entier strictement positif", async () => {
  await assert.rejects(
    readAllPersonalDataPages(async () => ({ data: [], error: null, count: 0 }), 0),
    RangeError
  );
});
