import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const migration = await readFile(new URL("../supabase/migrations/20261202105402_name_community_and_admin_analytics.sql", import.meta.url), "utf8");
const indexMigration = await readFile(new URL("../supabase/migrations/20261202105428_index_name_community_user_foreign_keys.sql", import.meta.url), "utf8");
const publicPolicyMigration = await readFile(new URL("../supabase/migrations/20261202110015_split_name_comments_public_policy.sql", import.meta.url), "utf8");
const exportMigration = await readFile(new URL("../supabase/migrations/20261202111722_add_personal_comments_export_rpc.sql", import.meta.url), "utf8");
const personalExportMigration = await readFile(new URL("../supabase/migrations/20261202111955_add_personal_rating_report_export_rpcs.sql", import.meta.url), "utf8");
const atomicModerationMigration = await readFile(new URL("../supabase/migrations/20261202134358_atomic_comment_report_rejection.sql", import.meta.url), "utf8");
const atomicModerationHardeningMigration = await readFile(new URL("../supabase/migrations/20261202135026_harden_atomic_comment_report_origin.sql", import.meta.url), "utf8");
const nameCommunity = await readFile(new URL("../components/features/community/NameCommunity.tsx", import.meta.url), "utf8");
const adminCommunityApi = await readFile(new URL("../app/api/admin/community/route.ts", import.meta.url), "utf8");
const adminCommunityClient = await readFile(new URL("../components/features/admin/AdminCommunityClient.tsx", import.meta.url), "utf8");
const adminCommunityParser = await readFile(new URL("../lib/admin-community.ts", import.meta.url), "utf8");
const adminAnalyticsApi = await readFile(new URL("../app/api/admin/analytics/route.ts", import.meta.url), "utf8");
const adminAccessGate = await readFile(new URL("../components/features/admin/AdminAccessGate.tsx", import.meta.url), "utf8");
const adminAnalyticsParser = await readFile(new URL("../lib/admin-analytics.ts", import.meta.url), "utf8");
const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
const communityPage = await readFile(new URL("../app/admin/community/page.tsx", import.meta.url), "utf8");
const analyticsPage = await readFile(new URL("../app/admin/analytics/page.tsx", import.meta.url), "utf8");

test("les notes et commentaires sont uniques par compte et prénom", () => {
  assert.match(migration, /create table public\.name_ratings/);
  assert.match(migration, /constraint name_ratings_name_user_key unique \(name_id, user_id\)/);
  assert.match(migration, /rating smallint not null check \(rating between 1 and 5\)/);
  assert.match(migration, /constraint name_comments_name_user_key unique \(name_id, user_id\)/);
  assert.match(migration, /body text not null check \(char_length\(btrim\(body\)\) between 10 and 1000\)/);
  assert.match(migration, /constraint name_comment_reports_comment_reporter_key unique \(comment_id, reporter_id\)/);
});

test("les contributions et signalements exigent une session et une origine de production", () => {
  assert.match(migration, /name_ratings_insert_own_published[\s\S]*?user_id = \(select auth\.uid\(\)\)[\s\S]*?private\.is_namesia_production_origin\(\)/);
  assert.match(migration, /name_comments_insert_own_pending[\s\S]*?status = 'pending'[\s\S]*?private\.is_namesia_production_origin\(\)/);
  assert.match(migration, /name_comment_reports_insert_own_published_comment[\s\S]*?reporter_id = \(select auth\.uid\(\)\)[\s\S]*?c\.user_id <> \(select auth\.uid\(\)\)/);
  assert.match(indexMigration, /name_ratings_user_id_idx/);
  assert.match(indexMigration, /name_comments_user_id_idx/);
  assert.match(indexMigration, /name_comment_reports_reporter_id_idx/);
});

test("la lecture publique ne révèle que les commentaires publiés sans identifiant de membre", () => {
  const anonPolicyStart = publicPolicyMigration.indexOf("create policy name_comments_select_public_published");
  const authenticatedPolicyStart = publicPolicyMigration.indexOf("create policy name_comments_select_authenticated");
  const anonPolicy = publicPolicyMigration.slice(anonPolicyStart, authenticatedPolicyStart);

  assert.notEqual(anonPolicyStart, -1);
  assert.match(anonPolicy, /to anon[\s\S]*?status = 'published'/);
  assert.match(anonPolicy, /p\.status = 'publie'[\s\S]*?p\.published_at is not null/);
  assert.doesNotMatch(anonPolicy, /private\.admin_users/);
  assert.match(migration, /grant select \(id, name_id, body, status, created_at\)\s+on public\.name_comments to anon/);
  assert.doesNotMatch(migration, /grant select \([^)]*user_id[^)]*\)\s+on public\.name_comments to anon/);
  assert.match(migration, /and c\.user_id = \(select auth\.uid\(\)\)/);
});

test("les fonctions RPC sont limitées et les statistiques ne retournent que des agrégats", () => {
  assert.match(migration, /private\.get_my_name_comment[\s\S]*?security definer\s+set search_path = ''[\s\S]*?c\.user_id = \(select auth\.uid\(\)\)/);
  assert.match(migration, /private\.get_name_rating_summary[\s\S]*?security definer\s+set search_path = ''/);
  assert.match(migration, /private\.get_namesia_admin_analytics[\s\S]*?security definer\s+set search_path = ''[\s\S]*?if v_user_id is null or not exists/);
  assert.match(migration, /'topFavoritedNames'/);
  assert.match(migration, /'topRatedNames'/);
  assert.doesNotMatch(migration, /pageViews|ip_address|user_email/i);
});

test("la fiche prénom propose les interactions et masque les écritures hors production", () => {
  assert.match(profilePage, /NameCommunity nameId=\{name\.id\} name=\{name\.name\} slug=\{name\.slug\}/);
  assert.match(profilePage, /href="#communaute"/);
  assert.match(nameCommunity, /if \(!session \|\| !isProduction \|\| !personalDataLoaded\) return/);
  assert.match(nameCommunity, /supabase\.rpc\("get_my_name_comment"/);
  assert.match(nameCommunity, /supabase\.rpc\("get_name_rating_summary"/);
  assert.match(nameCommunity, /user_id: session\.user\.id/);
  assert.doesNotMatch(nameCommunity, /select\("[^"]*user_id/);
  assert.match(nameCommunity, /disabled=\{!session \|\| !isProduction \|\| !personalDataLoaded \|\| busy\}/);
});

test("l’export des commentaires reste limité au compte authentifié", () => {
  assert.match(exportMigration, /private\.get_my_name_comments\(\)[\s\S]*?security definer[\s\S]*?c\.user_id = \(select auth\.uid\(\)\)/);
  assert.match(exportMigration, /public\.get_my_name_comments\(\)[\s\S]*?security invoker/);
  assert.match(exportMigration, /grant execute on function public\.get_my_name_comments\(\) to authenticated/);
  assert.doesNotMatch(exportMigration, /grant execute on function public\.get_my_name_comments\(\) to anon/);
  assert.match(personalExportMigration, /private\.get_my_name_ratings\(\)[\s\S]*?r\.user_id = \(select auth\.uid\(\)\)/);
  assert.match(personalExportMigration, /private\.get_my_name_comment_reports\(\)[\s\S]*?r\.reporter_id = \(select auth\.uid\(\)\)/);
  assert.match(personalExportMigration, /public\.get_my_name_ratings\(\)[\s\S]*?security invoker/);
  assert.match(personalExportMigration, /public\.get_my_name_comment_reports\(\)[\s\S]*?security invoker/);
  assert.match(accountClient, /rpc\("get_my_name_ratings"/);
  assert.match(accountClient, /rpc\("get_my_name_comment_reports"/);
  assert.doesNotMatch(accountClient, /from\("name_ratings"\)|from\("name_comment_reports"\)/);
});

test("le rejet d’un commentaire signalé est atomique et réservé aux administrateurs", () => {
  const rejectStart = adminCommunityApi.indexOf('if (payload.kind === "report" && payload.action === "reject-comment") {');
  const nextActionStart = adminCommunityApi.indexOf('if (payload.kind === "report" && (payload.action === "review" || payload.action === "dismiss")) {', rejectStart);
  const rejectBranch = adminCommunityApi.slice(rejectStart, nextActionStart);

  assert.match(atomicModerationMigration, /function public\.reject_name_comment_report\(p_report_id uuid\)/);
  assert.match(atomicModerationMigration, /security invoker/i);
  assert.match(atomicModerationMigration, /set search_path = ''/);
  assert.match(atomicModerationMigration, /from public\.name_comment_reports r[\s\S]*?for update/);
  assert.match(atomicModerationMigration, /update public\.name_comments c[\s\S]*?status = 'rejected'/);
  assert.match(atomicModerationMigration, /update public\.name_comment_reports r[\s\S]*?status = 'reviewed'/);
  assert.match(atomicModerationMigration, /grant execute on function public\.reject_name_comment_report\(uuid\) to authenticated/);
  assert.match(atomicModerationHardeningMigration, /is distinct from true/);
  assert.match(rejectBranch, /rpc\("reject_name_comment_report"/);
  assert.match(rejectBranch, /data !== true/);
  assert.doesNotMatch(rejectBranch, /\.from\("name_comments"\)|\.from\("name_comment_reports"\)/);
});

test("les outils administrateur protègent la modération et les statistiques", () => {
  assert.match(adminAccessGate, /verifyAdminAccess\(\(\) => supabase\.rpc\("is_namesia_admin"\)\)/);
  assert.match(adminCommunityApi, /requireAdmin\(request\)/);
  assert.match(adminCommunityApi, /payload\.action === "publish" \|\| payload\.action === "reject"/);
  assert.match(adminCommunityApi, /payload\.action === "review" \|\| payload\.action === "dismiss"/);
  assert.match(adminCommunityApi, /payload\.action === "reject-comment"/);
  assert.match(adminAnalyticsApi, /requireAdmin\(request\)/);
  assert.match(adminAnalyticsApi, /rpc\("get_namesia_admin_analytics"\)/);
  assert.match(adminAnalyticsParser, /Number\.isSafeInteger/);
  assert.match(communityPage, /index: false, follow: false/);
  assert.match(analyticsPage, /index: false, follow: false/);
  assert.match(accountPage, /value === "\/admin\/community"/);
  assert.match(accountPage, /value === "\/admin\/analytics"/);
  assert.match(accountClient, /async function exportPersonalData/);
  assert.match(accountClient, /rpc\("get_my_name_comments"/);
  assert.match(accountClient, /name_favorites|user_favorites/);
  assert.match(accountClient, /name_comment_reports/);
  assert.match(accountClient, /Télécharger mes données/);
  assert.doesNotMatch(accountClient, /SUPABASE_SERVICE_ROLE_KEY|service_role/);
});

test("un membre peut retirer sa propre note depuis la fiche du prénom", () => {
  assert.match(migration, /create policy name_ratings_delete_own[\s\S]*?for delete[\s\S]*?user_id = \(select auth\.uid\(\)\)[\s\S]*?private\.is_namesia_production_origin\(\)/);
  assert.match(nameCommunity, /async function deleteOwnRating\(\)[\s\S]*?from\("name_ratings"\)[\s\S]*?\.delete\(\)[\s\S]*?\.eq\("name_id", nameId\)[\s\S]*?setOwnRating\(null\)/);
  assert.match(nameCommunity, /Retirer ma note/);
  assert.match(nameCommunity, /Confirmer le retrait/);
  assert.match(nameCommunity, /disabled=\{!session \|\| !isProduction \|\| !personalDataLoaded \|\| busy \|\| confirmRatingDelete\}/);
  assert.match(nameCommunity, /deletionConfirmed \? "warning" : "error"/);
  assert.match(nameCommunity, /Votre note a été retirée, mais la synthèse n'a pas pu être actualisée/);
});


test("la file de modération expose une pagination exhaustive et des compteurs exacts", () => {
  assert.match(adminCommunityApi, /searchParams\.get\("commentsOffset"\)/);
  assert.match(adminCommunityApi, /searchParams\.get\("reportsOffset"\)/);
  assert.match(adminCommunityApi, /count: "exact"/);
  assert.match(adminCommunityApi, /\.range\(commentsOffset, commentsOffset \+ moderationPageSize - 1\)/);
  assert.match(adminCommunityApi, /\.range\(reportsOffset, reportsOffset \+ moderationPageSize - 1\)/);
  assert.match(adminCommunityApi, /commentCount: commentsResult\.count/);
  assert.match(adminCommunityApi, /reportCount: reportsResult\.count/);
  assert.match(adminCommunityApi, /commentsOffset: commentsOffset \+ pendingComments\.length/);
  assert.match(adminCommunityApi, /reportsOffset: reportsOffset \+ pendingReports\.length/);
  assert.match(adminCommunityApi, /commentsResult\.count === null \|\| reportsResult\.count === null/);
  assert.match(adminCommunityParser, /commentCount: readCount\(value, "commentCount"\)/);
  assert.match(adminCommunityParser, /reportsOffset: readCount\(value, "reportsOffset"\)/);
  assert.match(adminCommunityClient, /Afficher les \$\{Math\.min\(100, queue\.commentCount - queue\.pendingComments\.length\)\} suivants/);
  assert.match(adminCommunityClient, /loadMore\("comments"\)/);
  assert.match(adminCommunityClient, /loadMore\("reports"\)/);
});
