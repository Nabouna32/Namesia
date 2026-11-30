import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const wrangler = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
const adminAuth = await readFile(new URL("../lib/admin-auth.ts", import.meta.url), "utf8");
const adminPage = await readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8");
const adminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const sessionClient = await readFile(new URL("../lib/supabase/session.ts", import.meta.url), "utf8");
const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
const workflow = await readFile(new URL("../.github/workflows/cloudflare.yml", import.meta.url), "utf8");

test("les previews Cloudflare ont un environnement distinct de la production", () => {
  assert.equal(wrangler.vars.NAMESIA_DEPLOYMENT_ENVIRONMENT, "production");
  assert.equal(wrangler.previews.vars.NAMESIA_DEPLOYMENT_ENVIRONMENT, "preview");
  assert.deepEqual(Object.keys(wrangler.previews).sort(), ["observability", "vars"]);
});

test("les previews utilisent les comptes et l'administration avec les protections de production", () => {
  assert.match(adminAuth, /NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview"/);
  assert.match(adminAuth, /mode lecture seule/);
  assert.ok(sessionClient.includes("Origin: origin"));
  assert.doesNotMatch(adminPage, /Administration indisponible/);
  assert.doesNotMatch(accountPage, /Comptes indisponibles/);
  assert.doesNotMatch(adminPage, /Supabase|Preview|Attention/);
  assert.match(adminPage, /AdminClient readOnly=\{readOnly\}/);
  assert.match(adminClient, /<Switch/);
  assert.match(adminClient, /Lecture seule/);
  assert.match(adminClient, /readOnly \|\| busy/);
  assert.doesNotMatch(accountPage, /NAMESIA_DEPLOYMENT_ENVIRONMENT|Preview/);
  assert.match(accountPage, /Mon compte/);
  assert.match(adminPage, /dynamic = "force-dynamic"/);
  assert.ok(adminAuth.includes("origin !== new URL(request.url).origin"));
  assert.ok(adminAuth.includes("auth.getUser()"));
  assert.match(adminAuth, /is_namesia_admin/);
});

test("les previews sont déployées uniquement pour les PR internes humaines et supprimées à leur fermeture", () => {
  assert.match(workflow, /pull_request:\n    types: \[opened, synchronize, reopened, labeled, closed\]/);
  assert.match(workflow, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
  assert.equal(workflow.split("github.event.pull_request.user.login != 'dependabot[bot]'").length - 1, 2);
  assert.match(workflow, /github\.event\.action != 'labeled' \|\| github\.event\.label\.name == 'diagnostic-playwright'/);
  assert.match(workflow, /wrangler preview --name "pr-/);
  assert.match(workflow, /wrangler preview delete --name "pr-/);
  assert.match(workflow, /x-robots-tag:.*noindex/);
  assert.match(workflow, /sed -n '\/\^\{/);
  assert.ok(workflow.includes("$PREVIEW_URL/compte"));
  assert.match(workflow, /Votre compte/);
  assert.match(workflow, /grep -q 'Administration'/);
  assert.match(workflow, /Supabase\\|Preview\\|Attention/);
  assert.match(workflow, /test "\$preview_get_status" = "401"/);
  assert.match(workflow, /test "\$preview_post_without_origin_status" = "403"/);
  assert.match(workflow, /test "\$preview_post_with_origin_status" = "401"/);
  assert.match(workflow, /pull-requests: write/);\n  assert.doesNotMatch(workflow, /issues: write/);
  assert.match(workflow, /gh api --paginate "repos\/\$GITHUB_REPOSITORY\/issues\/\$PR_NUMBER\/comments\?per_page=100"/);
  assert.match(workflow, /\.user\.login == "github-actions\[bot\]"/);
  assert.match(workflow, /startswith\("Preview Cloudflare —"\)/);
  assert.match(workflow, /gh api --method POST .*issues\/\$PR_NUMBER\/comments/);
  assert.match(workflow, /gh api --method PATCH .*issues\/comments\/\$canonical_id/);
  assert.match(workflow, /gh api --method DELETE .*issues\/comments\/\$duplicate_id/);
  assert.match(workflow, /namesia-cloudflare-preview/);
  assert.doesNotMatch(workflow, /gh pr comment/);
});

test("la production vérifie SSR, catalogue, SEO, Open Graph et refuse l'administration sans jeton", () => {
  assert.match(workflow, /Vérifier les parcours publics et la frontière administrateur/);
  assert.match(workflow, /check_html "\/prenoms"/);
  assert.match(workflow, /check_html "\/prenoms\/alice"/);
  assert.match(workflow, /\$SITE_URL\/robots\.txt/);
  assert.match(workflow, /\$SITE_URL\/sitemap\.xml/);
  assert.match(workflow, /api\/prenoms\?slug=alice&slug=emma/);
  assert.match(workflow, /auth\/v1\/settings/);
  assert.match(workflow, /\.external\.email == true/);
  assert.match(workflow, /node scripts\/verify-open-graph\.mjs/);
  assert.match(workflow, /profile_og_response/);
  assert.match(workflow, /200 image\/png/);
  assert.match(workflow, /test "\$get_status" = "401"/);
  assert.match(workflow, /test "\$post_without_origin_status" = "403"/);
  assert.match(workflow, /Origin: \$SITE_URL/);
  assert.match(workflow, /test "\$post_with_origin_status" = "401"/);
});
