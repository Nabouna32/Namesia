import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const historyMigration = await readFile(new URL("../supabase/migrations/20261202101454_user_name_history.sql", import.meta.url), "utf8");
const securityMigration = await readFile(new URL("../supabase/migrations/20261202101527_history_security_hardening.sql", import.meta.url), "utf8");
const historyIndexMigration = await readFile(new URL("../supabase/migrations/20261202141250_index_user_name_history_name_id.sql", import.meta.url), "utf8");
const retentionMigration = await readFile(new URL("../supabase/migrations/20261202101711_history_retention_cron.sql", import.meta.url), "utf8");
const recorder = await readFile(new URL("../components/features/history/HistoryRecorder.tsx", import.meta.url), "utf8");
const historyPage = await readFile(new URL("../app/historique/page.tsx", import.meta.url), "utf8");
const historyClient = await readFile(new URL("../components/features/history/HistoryClient.tsx", import.meta.url), "utf8");
const profile = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
const account = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");

test("l’historique est désactivé par défaut et isolé par compte", () => {
  assert.match(historyMigration, /history_enabled boolean not null default false/);
  assert.match(historyIndexMigration, /create index if not exists user_name_history_name_id_idx/i);
  assert.match(historyIndexMigration, /on public\.user_name_history \(name_id\)/i);
  assert.match(historyMigration, /alter table public\.user_name_history enable row level security/);
  assert.match(historyMigration, /using \(\(select auth\.uid\(\)\) = user_id\)/);
  assert.match(historyMigration, /interval '30 days'/);
  assert.match(securityMigration, /offset 999/);
  assert.match(securityMigration, /security invoker/i);
  assert.match(securityMigration, /private\.enforce_user_name_history_limits/);
});

test("l’historique n’est enregistré qu’après activation explicite", () => {
  assert.match(recorder, /rpc\("record_name_visit"/);
  assert.match(profile, /<HistoryRecorder nameId=\{name\.id\} \/>/);
  assert.match(historyClient, /rpc\("set_name_history_enabled"/);
  assert.match(historyClient, /if \(!nextEnabled\) setEntries\(\[\]\)/);
});

test("l’utilisateur peut gérer son historique depuis son compte", () => {
  assert.match(historyPage, /redirect\("\/compte\?redirect=%2Fhistorique"\)/);
  assert.match(historyClient, /\.delete\(\)/);
  assert.match(historyClient, /Tout effacer/);
  assert.match(account, /href="\/historique"/);
  assert.match(accountPage, /value === "\/historique"/);
});

test("la purge quotidienne de l’historique est planifiée dans Supabase", () => {
  assert.match(retentionMigration, /create extension if not exists pg_cron/i);
  assert.match(retentionMigration, /'0 3 \* \* \*'/);
  assert.match(retentionMigration, /interval '30 days'/);
});
