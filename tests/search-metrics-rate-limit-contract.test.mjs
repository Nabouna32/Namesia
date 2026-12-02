import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const wrangler = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
const route = await readFile(new URL("../app/api/search/metrics/route.ts", import.meta.url), "utf8");
const client = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
const types = await readFile(new URL("../cloudflare-env.d.ts", import.meta.url), "utf8");
const cloudflareDocs = await readFile(new URL("../docs/platform/CLOUDFLARE-WORKERS.md", import.meta.url), "utf8");
const supabaseDocs = await readFile(new URL("../docs/platform/SUPABASE.md", import.meta.url), "utf8");
const decision = await readFile(new URL("../docs/decisions/ADR-0056-PRIVACY-PRESERVING-SEARCH-METRICS.md", import.meta.url), "utf8");
const sqlRateLimit = await readFile(new URL("../supabase/migrations/20261202135516_global_search_metrics_rate_limit.sql", import.meta.url), "utf8");

test("la limitation Workers est globale par localisation et n'identifie aucun visiteur", () => {
  assert.deepEqual(wrangler.ratelimits, [{
    name: "SEARCH_METRICS_RATE_LIMITER",
    namespace_id: "471001",
    simple: { limit: 120, period: 60 }
  }]);
  assert.match(route, /SEARCH_METRICS_RATE_LIMITER\.limit\(\{ key: "search-metrics" \}\)/);
  assert.match(route, /status: 429/);
  assert.ok(route.indexOf("SEARCH_METRICS_RATE_LIMITER") < route.indexOf("supabase.rpc"));
  assert.match(client, /response\.status !== 429/);
  assert.match(types, /SEARCH_METRICS_RATE_LIMITER/);
  assert.doesNotMatch(route, /cf-connecting-ip|x-forwarded-for|user-agent|cookie/i);
  assert.match(route, /error\.code === "P0001"[\s\S]*?\? 429/);
  assert.match(route, /request\.body\?\.getReader\(\)/);
  assert.match(route, /await reader\.cancel\(\)/);
  assert.doesNotMatch(route, /Buffer\.byteLength/);
});

test("la documentation présente le seuil comme une protection approximative, pas antifraude", () => {
  assert.match(cloudflareDocs, /120 événements par 60 secondes et par localisation/);
  assert.match(cloudflareDocs, /approximative/);
  assert.match(cloudflareDocs, /Durable Objects/);
  assert.match(decision, /clé constante/);
  assert.match(decision, /approximatifs/);
  assert.match(supabaseDocs, /plafond global PostgreSQL de 300 événements par minute/);
  assert.match(decision, /300 événements par minute/);
  assert.match(sqlRateLimit, /existing\.request_count < 300/);
  assert.match(sqlRateLimit, /errcode = 'P0001'/);
  assert.match(sqlRateLimit, /private\.search_metrics_rate_limit/);
});
