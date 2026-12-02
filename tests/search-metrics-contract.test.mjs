import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202131659_privacy_preserving_search_metrics.sql", import.meta.url), "utf8");
const hardening = await readFile(new URL("../supabase/migrations/20261202132720_move_search_metrics_to_private_schema.sql", import.meta.url), "utf8");
const capMigration = await readFile(new URL("../supabase/migrations/20261202134319_avoid_search_metric_writes_at_cap.sql", import.meta.url), "utf8");
const rateLimitMigration = await readFile(new URL("../supabase/migrations/20261202135516_global_search_metrics_rate_limit.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/search/metrics/route.ts", import.meta.url), "utf8");
const search = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
const analytics = await readFile(new URL("../components/features/admin/AdminAnalyticsClient.tsx", import.meta.url), "utf8");
const model = await readFile(new URL("../docs/DATA-MODEL.md", import.meta.url), "utf8");

test("la collecte ne conserve que des compteurs quotidiens et protège l'accès SQL", () => {
  assert.match(migration, /create table public\.search_metrics_daily/);
  assert.match(migration, /metric_date date not null/);
  assert.match(migration, /event_type text not null/);
  assert.match(migration, /event_count bigint not null/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /security definer/);
  assert.match(migration, /security invoker/);
  const tableDefinition = migration.match(/create table public\.search_metrics_daily \([\s\S]*?\);/)?.[0];
  assert.ok(tableDefinition);
  assert.doesNotMatch(tableDefinition, /user_id|query_text|ip_address|session_id|cookie_value/i);
  assert.match(hardening, /alter table public\.search_metrics_daily set schema private/);
  assert.match(hardening, /create policy search_metrics_daily_no_direct_access/);
  assert.match(hardening, /using \(false\)/);
  assert.match(hardening, /private\.search_metrics_daily/);
  assert.match(capMigration, /where existing\.event_count < 1000000/);
  assert.match(rateLimitMigration, /create table private\.search_metrics_rate_limit/);
  assert.match(rateLimitMigration, /request_count integer not null check \(request_count between 1 and 300\)/);
  assert.match(rateLimitMigration, /existing\.request_count < 300/);
  assert.match(rateLimitMigration, /errcode = 'P0001'/);
  assert.match(rateLimitMigration, /create policy search_metrics_rate_limit_no_direct_access/);
});

test("le navigateur envoie uniquement un type d'événement sans cookie ni référent", () => {
  assert.match(search, /JSON\.stringify\(\{ eventType \}\)/);
  assert.match(search, /credentials: "omit"/);
  assert.match(search, /referrerPolicy: "no-referrer"/);
  assert.match(search, /search_zero_results/);
  assert.match(search, /search_reformulated/);
  assert.doesNotMatch(search, /JSON\.stringify\(\{[^}]*recherche/);
});

test("l'API refuse les origines étrangères et n'accepte aucun terme de recherche", () => {
  assert.match(route, /new URL\(siteUrl\)\.origin/);
  assert.match(route, /Object\.keys\(payload\)\.length !== 1/);
  assert.match(route, /getSupabasePublicConfig/);
  assert.match(route, /headers:\{Origin:origin\}/);
  assert.match(route, /increment_namesia_search_metric/);
  assert.match(route, /persistSession:false/);
  assert.match(route, /request\.body\?\.getReader\(\)/);
  assert.match(route, /await reader\.cancel\(\)/);
  assert.doesNotMatch(route, /Buffer\.byteLength/);
});

test("le tableau admin expose uniquement les agrégats quotidiens", () => {
  assert.match(analytics, /Qualité de recherche/);
  assert.match(analytics, /sans enregistrer les termes/);
  assert.match(model, /aucun terme de recherche, identifiant utilisateur, adresse IP/i);
});
