import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const provider = await readFile(new URL("../components/features/favorites/FavoritesProvider.tsx", import.meta.url), "utf8");
const button = await readFile(new URL("../components/features/favorites/FavoriteButton.tsx", import.meta.url), "utf8");
const list = await readFile(new URL("../components/features/favorites/FavoritesList.tsx", import.meta.url), "utf8");
const migration = await readFile(new URL("../supabase/migrations/20261127133138_user_favorites.sql", import.meta.url), "utf8");

test("les favoris courants sont chargés depuis Supabase et jamais depuis le stockage local", () => {
  assert.match(provider, /createSupabaseBrowserClient/);
  assert.match(provider, /\.from\("user_favorites"\)/);
  assert.match(provider, /\.eq\("user_id", targetUserId\)/);
  assert.match(provider, /\.insert\(\{ user_id: userId, name_id: name\.id \}\)/);
  assert.match(provider, /localStorage\.removeItem\("namesia:favoris:v1"\)/);
  assert.match(provider, /sessionStorage\.removeItem\("namesia:historique-session:v1"\)/);
  assert.doesNotMatch(provider, /(?:localStorage|sessionStorage)\.(?:getItem|setItem)/);
});

test("une fiche reste consultable sans compte et propose une connexion au clic sur le cœur", () => {
  assert.ok(button.includes("<IconButton"));
  assert.ok(button.includes("Connectez-vous pour enregistrer ce prénom dans vos favoris."));
  assert.ok(button.includes("href={loginHref}"));
  assert.ok(button.includes("window.location.pathname + window.location.search"));
  assert.ok(!button.includes("Se connecter pour enregistrer"));
  assert.ok(list.includes("if (!authenticated)"));
  assert.match(list, /Connectez-vous pour retrouver vos favoris sur tous vos appareils/);
  assert.match(list, /Le catalogue et les fiches restent accessibles sans compte/);
});

test("aucune migration des anciens favoris locaux n’est proposée", () => {
  assert.doesNotMatch(list, /localStorage|migrerFavorisLocaux|anciens favoris/);
  assert.match(list, /Importer une sauvegarde/);
});

test("la table des favoris est protégée par des policies de propriété et de publication", () => {
  assert.match(migration, /enable row level security/);
  assert.match(migration, /auth\.uid\(\)\) = user_id/);
  assert.match(migration, /p\.status = 'publie'/);
  assert.doesNotMatch(migration, /to anon/);
});


test("les Snackbars avec action restent visibles jusqu’à une action ou une fermeture explicite", () => {
  assert.match(button, /if \(feedback !== "limit"\) return;/);
  assert.match(button, /window\.setTimeout\(\(\) => setFeedback\(null\), 4000\)/);
  assert.doesNotMatch(button, /10000/);
  assert.equal((button.match(/dismissAction=\{<IconButton label="Fermer"/g) ?? []).length, 2);
  assert.equal((button.match(/<Icon name="close" size=\{24\} \/>/g) ?? []).length, 2);
});
