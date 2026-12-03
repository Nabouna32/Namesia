import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  INSTITUTIONAL_SETTINGS_GROUPS,
  createEmptyInstitutionalSettings,
  normalizeInstitutionalSettings
} from "../lib/institutional-settings.mjs";

const migration = await readFile(new URL("../supabase/migrations/20261202212638_admin_institutional_settings_draft.sql", import.meta.url), "utf8");
const publicMigration = await readFile(new URL("../supabase/migrations/20261202213516_institutional_public_content_boundary.sql", import.meta.url), "utf8");
const readGuardMigration = await readFile(new URL("../supabase/migrations/20261202214013_institutional_draft_read_origin_guard.sql", import.meta.url), "utf8");
const publicEnvelopeMigration = await readFile(new URL("../supabase/migrations/20261202215042_institutional_public_snapshot_envelope.sql", import.meta.url), "utf8");
const envelopeMigration = await readFile(new URL("../supabase/migrations/20261202215042_institutional_public_snapshot_envelope.sql", import.meta.url), "utf8");
const route = await readFile(new URL("../app/api/admin/settings/institutional/route.ts", import.meta.url), "utf8");
const panel = await readFile(new URL("../app/admin/institutional-settings-panel.tsx", import.meta.url), "utf8");
const adminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const types = await readFile(new URL("../lib/supabase/database.types.ts", import.meta.url), "utf8");
const sqlTest = await readFile(new URL("./sql/institutional-settings.sql", import.meta.url), "utf8");

test("le contrat regroupe des champs explicites sans préremplir de valeurs", () => {
  const empty = createEmptyInstitutionalSettings();
  const fields = INSTITUTIONAL_SETTINGS_GROUPS.flatMap((group) => group.fields);

  assert.ok(INSTITUTIONAL_SETTINGS_GROUPS.length >= 5);
  assert.equal(fields.length, 25);
  assert.equal(new Set(fields.map((field) => field.key)).size, fields.length);
  assert.deepEqual(Object.keys(empty).sort(), fields.map((field) => field.key).sort());
  assert.ok(Object.values(empty).every((value) => value === ""));
  assert.ok(fields.every((field) => field.supportingText.length > 0));
  assert.ok(fields.every((field) => field.maxLength > 0));
});

test("la normalisation valide les types, les longueurs et les adresses sans perdre les champs vides", () => {
  const normalized = normalizeInstitutionalSettings({
    siteName: "  Namesia  ",
    publicContactEmail: "contact@example.org"
  });

  assert.equal(normalized.ok, true);
  assert.equal(normalized.value.siteName, "Namesia");
  assert.equal(normalized.value.publicContactEmail, "contact@example.org");
  assert.equal(normalized.value.dpoName, "");
  assert.equal(normalizeInstitutionalSettings({ unexpectedField: "x" }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ siteName: 42 }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ publicContactEmail: "not-an-email" }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ siteName: "x".repeat(121) }).ok, false);
});

test("le panneau garde le brouillon privé et exige une confirmation de publication", () => {
  assert.match(adminClient, /<InstitutionalSettingsPanel readOnly=\{readOnly\} \/>/);
  assert.match(panel, /Le brouillon reste privé/);
  assert.match(panel, /Aucune information n'a été publiée/);
  assert.match(panel, /disabled=\{readOnly \|\| saving \|\| publishing \|\| !isDirty\}/);
  assert.match(panel, /readOnly=\{readOnly\}/);
  assert.match(panel, /if \(readOnly\)/);
  assert.match(panel, /ne charge pas le brouillon privé/);
  assert.match(panel, /publicationConfirmed/);
  assert.match(panel, /unpublicationConfirmed/);
  assert.match(panel, /getInstitutionalPublicationMissingFields/);
  assert.match(panel, /updatePublication\("publish"\)/);
  assert.match(panel, /updatePublication\("unpublish"\)/);
  assert.doesNotMatch(panel, /\/api\/public/);
});

test("l'API exige l'administration, borne les requêtes et interdit le cache", () => {
  assert.equal((route.match(/requireAdmin\(request\)/g) ?? []).length, 3);
  assert.match(route, /Cache-Control.*no-store, private/);
  assert.match(route, /application\/json/);
  assert.match(route, /64 \* 1024/);
  assert.match(route, /Object\.keys\(body\)\.length !== 1/);
  assert.match(route, /get_admin_institutional_settings/);
  assert.match(route, /save_admin_institutional_settings/);
  assert.match(route, /publish_admin_institutional_settings/);
  assert.match(route, /unpublish_admin_institutional_settings/);
  assert.equal((route.match(/NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview"/g) ?? []).length, 1);
  assert.match(route, /accessible uniquement depuis la production/);
});

test("la base garde le brouillon dans private et réserve les RPC aux administrateurs", () => {
  assert.match(migration, /create table if not exists private\.institutional_settings/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /revoke all on table private\.institutional_settings from public, anon, authenticated/);
  assert.match(migration, /security definer[\s\S]*?set search_path = ''/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /private\.is_namesia_production_origin\(\)/);
  assert.match(migration, /security invoker/);
  assert.match(migration, /revoke all on function public\.get_admin_institutional_settings\(\) from public, anon, authenticated/);
  assert.match(migration, /revoke all on function public\.save_admin_institutional_settings\(jsonb\) from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.get_admin_institutional_settings\(\) to authenticated/);
  assert.match(migration, /grant execute on function public\.save_admin_institutional_settings\(jsonb\) to authenticated/);
  assert.match(types, /get_admin_institutional_settings/);
  assert.match(types, /save_admin_institutional_settings/);
});

test("le script d'intégration couvre le rôle, l'origine, la validation et le rollback", () => {
  assert.match(sqlTest, /has_table_privilege/);
  assert.match(sqlTest, /anon/);
  assert.match(sqlTest, /Non-admin users must not read/);
  assert.match(sqlTest, /Non-admin users must not save/);
  assert.match(sqlTest, /preview\.example\.com/);
  assert.match(sqlTest, /unexpectedField/);
  assert.match(sqlTest, /not-an-email/);
  assert.match(sqlTest, /repeat\('x', 121\)/);
  assert.match(sqlTest, /rollback;/i);
});

test("le RPC public ne retourne que le snapshot publié et jamais le brouillon", () => {
  assert.match(publicMigration, /published_content jsonb/);
  assert.ok(publicMigration.includes(`select published_content\n  from private.institutional_settings`));
  assert.ok(!publicMigration.includes(`select draft_content\n  from private.institutional_settings`));
  assert.ok(publicMigration.includes('grant execute on function public.get_public_institutional_content() to anon, authenticated'));
  assert.ok(readGuardMigration.includes('private.is_namesia_production_origin()'));
  assert.ok(publicEnvelopeMigration.includes('when published_content is null then null'));
  assert.ok(publicEnvelopeMigration.includes("'content', published_content"));
  assert.ok(publicEnvelopeMigration.includes("'publishedAt', published_at"));
  assert.ok(!publicEnvelopeMigration.includes('draft_content'));
  assert.ok(!publicEnvelopeMigration.includes('publish_admin_institutional_settings'));
  assert.match(types, /get_public_institutional_content/);
  assert.match(sqlTest, /Public reads must never expose an unpublished private draft/);
  assert.match(sqlTest, /Preview origins must not read institutional drafts/);
});
