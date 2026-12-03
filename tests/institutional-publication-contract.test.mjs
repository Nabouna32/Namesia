import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261203072829_publish_institutional_content.sql", import.meta.url), "utf8");
const publicContent = await readFile(new URL("../lib/public-institutional-content.ts", import.meta.url), "utf8");
const publicPage = await readFile(new URL("../components/features/institutional/InstitutionalPublicPage.tsx", import.meta.url), "utf8");
const adminRoute = await readFile(new URL("../app/api/admin/settings/institutional/route.ts", import.meta.url), "utf8");
const adminPanel = await readFile(new URL("../app/admin/institutional-settings-panel.tsx", import.meta.url), "utf8");
const sitemap = await readFile(new URL("../app/sitemap.ts", import.meta.url), "utf8");
const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
const types = await readFile(new URL("../lib/supabase/database.types.ts", import.meta.url), "utf8");
const settings = await readFile(new URL("../lib/institutional-settings.mjs", import.meta.url), "utf8");
const sqlTest = await readFile(new URL("./sql/institutional-publication.sql", import.meta.url), "utf8");

test("la publication SQL est explicite, réversible et réservée à l'administration de production", () => {
  assert.match(migration, /security definer[\s\S]*?set search_path = ''/);
  assert.match(migration, /auth\.uid\(\)/);
  assert.match(migration, /private\.admin_users/);
  assert.match(migration, /private\.is_namesia_production_origin\(\)/);
  assert.match(migration, /p_confirmed is distinct from true/);
  assert.match(migration, /for update/);
  assert.match(migration, /published_content = v_published/);
  assert.match(migration, /published_content = null/);
  assert.match(migration, /security invoker/);
  assert.match(migration, /revoke all on function public\.publish_admin_institutional_settings\(boolean\) from public, anon, authenticated/);
  assert.match(migration, /grant execute on function public\.publish_admin_institutional_settings\(boolean\) to authenticated/);
  assert.match(migration, /grant execute on function public\.unpublish_admin_institutional_settings\(boolean\) to authenticated/);
  assert.doesNotMatch(migration, /grant execute on function public\.publish_admin_institutional_settings\(boolean\) to anon/);
});

test("la publication impose les champs requis et copie une liste blanche", () => {
  const requiredKeys = [
    "siteName", "siteTagline", "aboutDescription", "publisherType", "publisherName",
    "publisherAddress", "publicationDirectorName", "publicationDirectorRole",
    "hostingProviderName", "hostingProviderAddress", "publicContactEmail",
    "intellectualPropertyHolder", "thirdPartyCredits", "privacyController",
    "privacyContactEmail", "processingPurposes", "dataCategories", "retentionPeriods",
    "rightsExerciseChannel", "thirdPartyProcessors", "cookiesAndTrackers"
  ];

  assert.equal((settings.match(/  \"(?:siteName|siteTagline|aboutDescription|publisherType|publisherName|publisherAddress|publicationDirectorName|publicationDirectorRole|hostingProviderName|hostingProviderAddress|publicContactEmail|intellectualPropertyHolder|thirdPartyCredits|privacyController|privacyContactEmail|processingPurposes|dataCategories|retentionPeriods|rightsExerciseChannel|thirdPartyProcessors|cookiesAndTrackers)\",?/g) ?? []).length, 21);
  for (const key of requiredKeys) {
    assert.ok(migration.includes(`'${key}'`), `missing SQL field ${key}`);
  }
  assert.match(migration, /dpoName/);
  assert.match(migration, /dpoEmail/);
  assert.match(migration, /must both be completed or both remain empty/);
  assert.match(settings, /INSTITUTIONAL_PUBLICATION_REQUIRED_KEYS/);
  assert.match(settings, /getInstitutionalPublicationMissingFields/);
});

test("les pages publiques lisent uniquement le snapshot publié", () => {
  assert.match(publicContent, /get_public_institutional_content/);
  assert.match(publicContent, /if \(data === null\) return null/);
  assert.match(publicContent, /normalizeInstitutionalSettings\(data\.content\)/);
  assert.match(publicContent, /isInstitutionalPageComplete/);
  assert.match(publicContent, /robots: isPublished \? \{ index: true, follow: true \} : \{ index: false, follow: false \}/);
  assert.match(publicPage, /Cette page n’est pas encore publiée/);
  assert.match(publicPage, /publication\.content\[field\.key\]/);
  assert.doesNotMatch(publicPage, /dangerouslySetInnerHTML/);
});

test("les pages institutionnelles ne rejoignent le sitemap qu'une fois complètes", () => {
  assert.match(sitemap, /getPublicInstitutionalContent/);
  assert.match(sitemap, /getAvailableInstitutionalPages/);
  assert.match(sitemap, /publication\.publishedAt/);
  assert.match(layout, /href="\/a-propos"/);
  assert.match(layout, /href="\/mentions-legales"/);
  assert.match(layout, /href="\/confidentialite"/);
});

test("l'administration publie ou retire le snapshot avec une confirmation et sans cache", () => {
  assert.match(adminRoute, /requireAdmin\(request\)/);
  assert.match(adminRoute, /Cache-Control.*no-store, private/);
  assert.match(adminRoute, /publish_admin_institutional_settings/);
  assert.match(adminRoute, /unpublish_admin_institutional_settings/);
  assert.match(adminRoute, /Object\.keys\(body\)\.length !== 1/);
  assert.match(adminRoute, /body\.confirmed !== true/);
  assert.match(adminRoute, /export async function POST/);
  assert.match(adminRoute, /export async function DELETE/);
  assert.match(adminPanel, /Je confirme avoir vérifié l'exactitude des informations/);
  assert.match(adminPanel, /Je confirme retirer les informations actuellement publiques/);
  assert.match(adminPanel, /missingPublicationFields\.length > 0/);
  assert.match(adminPanel, /isDirty/);
  assert.match(types, /publish_admin_institutional_settings/);
  assert.match(types, /unpublish_admin_institutional_settings/);
});

test("le scénario SQL vérifie les frontières de publication et termine par rollback", () => {
  assert.match(sqlTest, /Incomplete institutional content must not be published/);
  assert.match(sqlTest, /Draft changes must not alter the published snapshot/);
  assert.match(sqlTest, /Unpublication must remove the public snapshot/);
  assert.match(sqlTest, /Preview origins must not publish institutional content/);
  assert.match(sqlTest, /Non-admin users must not publish institutional content/);
  assert.match(sqlTest, /rollback;/i);
});
