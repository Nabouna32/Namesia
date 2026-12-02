import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202115642_admin_analytics_activity_trend.sql", import.meta.url), "utf8");
const searchMetricsMigration = await readFile(new URL("../supabase/migrations/20261202131659_privacy_preserving_search_metrics.sql", import.meta.url), "utf8");
const searchMetricsHardeningMigration = await readFile(new URL("../supabase/migrations/20261202132720_move_search_metrics_to_private_schema.sql", import.meta.url), "utf8");
const catalogueHealthMigration = await readFile(new URL("../supabase/migrations/20261202122420_admin_catalogue_health.sql", import.meta.url), "utf8");
const analytics = await readFile(new URL("../lib/admin-analytics.ts", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/admin/analytics/route.ts", import.meta.url), "utf8");
const client = await readFile(new URL("../components/features/admin/AdminAnalyticsClient.tsx", import.meta.url), "utf8");
const types = await readFile(new URL("../lib/supabase/database.types.ts", import.meta.url), "utf8");

test("la tendance admin est agrégée sur 30 jours et réservée aux administrateurs", () => {
  assert.match(migration, /generate_series\([\s\S]*v_today - 29/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /security definer/);
  assert.match(migration, /revoke all on function private\.get_namesia_admin_activity_trend\(\) from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.get_namesia_admin_activity_trend\(\) to authenticated/);
  assert.match(migration, /user_favorites_created_at_idx/);
  assert.match(migration, /name_ratings_created_at_idx/);
  assert.match(migration, /name_comments_created_at_idx/);
  assert.doesNotMatch(migration, /email|raw_user_meta_data|page_views|visited_url/i);
});

test("le parseur exige 30 dates consécutives et des compteurs entiers", () => {
  assert.match(analytics, /value\.length !== 30/);
  assert.match(analytics, /chronologique et continue/);
  assert.match(analytics, /readCount\(entry, "newUsers"\)/);
  assert.match(analytics, /readCount\(entry, "favorites"\)/);
  assert.match(analytics, /readCount\(entry, "ratings"\)/);
  assert.match(analytics, /readCount\(entry, "comments"\)/);
});

test("les mesures de recherche sont agrégées, anonymes et réservées à la lecture admin", () => {
  assert.match(searchMetricsMigration, /create table public\.search_metrics_daily/);
  assert.match(searchMetricsMigration, /enable row level security/);
  assert.match(searchMetricsMigration, /is distinct from true/);
  assert.match(searchMetricsMigration, /search_zero_results/);
  assert.match(searchMetricsMigration, /event_count between 0 and 1000000/);
  assert.match(searchMetricsMigration, /private\.admin_users/);
  assert.match(searchMetricsMigration, /grant execute on function public\.get_namesia_admin_search_metrics\(\) to authenticated/);
  const tableDefinition = searchMetricsMigration.match(/create table public\.search_metrics_daily \([\s\S]*?\);/)?.[0];
  assert.ok(tableDefinition);
  assert.doesNotMatch(tableDefinition, /user_id|query_text|ip_address|session_id|page_view/i);
  assert.match(searchMetricsHardeningMigration, /alter table public\.search_metrics_daily set schema private/);
  assert.match(searchMetricsHardeningMigration, /create policy search_metrics_daily_no_direct_access/);
  assert.match(searchMetricsHardeningMigration, /using \(false\)/);
  assert.match(searchMetricsHardeningMigration, /private\.search_metrics_daily/);
});

test("les indicateurs de santé du catalogue sont agrégés et réservés aux administrateurs", () => {
  assert.match(catalogueHealthMigration, /security definer/);
  assert.match(catalogueHealthMigration, /auth\.uid\(\)/);
  assert.match(catalogueHealthMigration, /private\.admin_users/);
  assert.match(catalogueHealthMigration, /security invoker/);
  assert.match(catalogueHealthMigration, /revoke all on function public\.get_namesia_admin_catalogue_health\(\) from public, anon/);
  assert.match(catalogueHealthMigration, /grant execute on function public\.get_namesia_admin_catalogue_health\(\) to authenticated/);
  assert.match(catalogueHealthMigration, /namesWithoutPublishedProfile/);
  assert.match(catalogueHealthMigration, /namesWithoutAnyProfile/);
  assert.doesNotMatch(catalogueHealthMigration, /email|raw_user_meta_data|page_views|visited_url/i);
});

test("l'API protège les quatre RPC et le tableau admin affiche les indicateurs", () => {
  assert.match(route, /rpc\("get_namesia_admin_analytics"\)/);
  assert.match(route, /rpc\("get_namesia_admin_activity_trend"\)/);
  assert.match(route, /rpc\("get_namesia_admin_catalogue_health"\)/);
  assert.match(route, /rpc\("get_namesia_admin_search_metrics"\)/);
  assert.match(route, /parseAdminAnalytics\(analyticsResult\.data, trendResult\.data, catalogueHealthResult\.data, searchMetricsResult\.data\)/);
  assert.match(client, /Santé du catalogue/);
  assert.match(client, /Qualité de recherche/);
  assert.match(client, /analytics\.searchMetrics\.daily\.map/);
  assert.match(client, /Brouillons à traiter/);
  assert.match(client, /Prénoms sans fiche publiée/);
  assert.match(client, /Activité quotidienne sur 30 jours/);
  assert.match(client, /Jour UTC/);
  assert.match(client, /parseAdminAnalytics\(analyticsPayload, analyticsPayload\.activityTrend, analyticsPayload\.catalogueHealth, analyticsPayload\.searchMetrics\)/);
  assert.match(client, /analytics\.activityTrend\.map/);
  assert.match(client, /aria-labelledby="analytics-trend-title"/);
  assert.match(types, /get_namesia_admin_activity_trend:/);
  assert.match(types, /get_namesia_admin_catalogue_health:/);
  assert.match(types, /get_namesia_admin_search_metrics:/);
});
