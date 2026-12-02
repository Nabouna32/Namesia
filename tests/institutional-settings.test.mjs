import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  INSTITUTIONAL_SETTINGS_GROUPS,
  createEmptyInstitutionalSettings,
  normalizeInstitutionalSettings
} from "../lib/institutional-settings.mjs";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202212638_admin_institutional_settings_draft.sql", import.meta.url),
  "utf8"
);
const publicMigration = readFileSync(
  new URL("../supabase/migrations/20261202213516_institutional_public_content_boundary.sql", import.meta.url),
  "utf8"
);
const aboutPage = readFileSync(new URL("../app/a-propos/page.tsx", import.meta.url), "utf8");
const legalPage = readFileSync(new URL("../app/mentions-legales/page.tsx", import.meta.url), "utf8");
const privacyPage = readFileSync(new URL("../app/confidentialite/page.tsx", import.meta.url), "utf8");
const cookiesPage = readFileSync(new URL("../app/cookies/page.tsx", import.meta.url), "utf8");
const publicPage = readFileSync(new URL("../components/features/institutional/InstitutionalPublicPage.tsx", import.meta.url), "utf8");
const publicHelper = readFileSync(new URL("../lib/institutional-public-content.ts", import.meta.url), "utf8");
const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
const adminRoute = readFileSync(
  new URL("../app/api/admin/settings/institutional/route.ts", import.meta.url),
  "utf8"
);
const adminPanel = readFileSync(
  new URL("../app/admin/institutional-settings-panel.tsx", import.meta.url),
  "utf8"
);

test("institutional settings start as a complete empty private draft", () => {
  const draft = createEmptyInstitutionalSettings();
  const fields = INSTITUTIONAL_SETTINGS_GROUPS.flatMap((group) => group.fields);

  assert.equal(fields.length, 25);
  assert.equal(Object.keys(draft).length, fields.length);
  assert.ok(Object.values(draft).every((value) => value === ""));
});

test("institutional settings normalize text and tolerate omitted optional fields", () => {
  const result = normalizeInstitutionalSettings({
    siteName: "  Nom vérifié  ",
    publicContactEmail: " contact@example.org ",
    dpoName: null
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.siteName, "Nom vérifié");
  assert.equal(result.value.publicContactEmail, "contact@example.org");
  assert.equal(result.value.dpoName, "");
  assert.equal(result.value.cookiesAndTrackers, "");
});

test("institutional settings reject unknown keys and non-text values", () => {
  assert.equal(normalizeInstitutionalSettings({ unexpected: "value" }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ siteName: 42 }).ok, false);
  assert.equal(normalizeInstitutionalSettings([]).ok, false);
});

test("institutional settings enforce field length and email format", () => {
  assert.equal(normalizeInstitutionalSettings({ siteName: "x".repeat(121) }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ publicContactEmail: "not-an-email" }).ok, false);
  assert.equal(normalizeInstitutionalSettings({ dpoEmail: "dpo@example.org" }).ok, true);
});

test("institutional settings examples are explicit and draft-only", () => {
  const allFields = INSTITUTIONAL_SETTINGS_GROUPS.flatMap((group) => group.fields);
  assert.ok(allFields.every((field) => typeof field.supportingText === "string" && field.supportingText.length > 10));
  assert.match(migration, /private\.institutional_settings/);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /revoke all on table private\.institutional_settings from public, anon, authenticated/i);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.is_namesia_production_origin\(\)/);
  assert.match(migration, /security definer/i);
  assert.match(migration, /security invoker/i);
  assert.match(migration, /grant execute on function public\.save_admin_institutional_settings\(jsonb\) to authenticated/i);
  assert.doesNotMatch(migration, /grant .*institutional_settings.* to anon/i);
});

test("institutional settings API is admin-only, uncached and production-write guarded", () => {
  assert.match(adminRoute, /requireAdmin\(request\)/);
  assert.match(adminRoute, /Cache-Control.*no-store, private/);
  assert.match(adminRoute, /save_admin_institutional_settings/);
  assert.match(adminRoute, /64 \* 1024/);
  assert.match(adminRoute, /NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview"/);
});

test("institutional settings panel saves a private draft without a publish action", () => {
  assert.match(adminPanel, /Brouillon privé · non publié/);
  assert.match(adminPanel, /Enregistrer le brouillon/);
  assert.match(adminPanel, /Aucune information n'a été publiée/);
  assert.match(adminPanel, /readOnly/);
  assert.doesNotMatch(adminPanel, /Publier les informations/);
});

test("public institutional pages expose only a published snapshot and stay noindex while unverified", () => {
  assert.match(publicMigration, /published_content jsonb/);
  assert.match(publicMigration, /select published_content\s+from private\.institutional_settings/);
  assert.match(publicMigration, /public\.get_public_institutional_content/);
  assert.doesNotMatch(publicMigration, /select draft_content\s+from private\.institutional_settings/);
  assert.match(publicHelper, /get_public_institutional_content/);
  assert.match(publicPage, /Aucun renseignement provisoire ou exemple n'est affiché/);
  for (const page of [aboutPage, legalPage, privacyPage, cookiesPage]) {
    assert.match(page, /robots: \{ index: false, follow: false \}/);
    assert.match(page, /getPublishedInstitutionalContent/);
  }
  assert.match(layout, /footer-links/);
  assert.match(layout, /href="\/mentions-legales"/);
  assert.match(layout, /href="\/confidentialite"/);
});
