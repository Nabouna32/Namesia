import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/cloudflare.yml", import.meta.url), "utf8");
const patternMatch = workflow.match(/SITE_PATH_PATTERN:\s*'([^']+)'/);

assert.ok(patternMatch, "The Cloudflare workflow must declare its site path pattern");

const sitePathPattern = new RegExp(patternMatch[1]);

test("Cloudflare Preview runs only when a pull request changes site inputs", () => {
  for (const path of [
    "app/compte/page.tsx",
    "components/features/account/AccountContributions.tsx",
    "lib/supabase/server.ts",
    "public/brand/logo.svg",
    "assets/brand/logo.svg",
    "schemas/account.ts",
    "styles/globals.css",
    "supabase/functions/delete-account/index.ts",
    "middleware.ts",
    "proxy.ts",
    "next.config.ts",
    "open-next.config.ts",
    "package.json",
    "package-lock.json",
    "wrangler.jsonc",
    ".github/workflows/cloudflare.yml",
    "scripts/verify-open-graph.mjs"
  ]) {
    assert.equal(sitePathPattern.test(path), true, `Site-affecting path was not detected: ${path}`);
  }

  for (const path of [
    "docs/PROJECT-STATUS.md",
    "docs/platform/GITHUB-ACTIONS.md",
    "README.md",
    "workers/namesia-mcp/src/index.ts",
    "tests/namesia-mcp-audit.test.mjs",
    ".github/workflows/mcp-runner.yml",
    ".github/workflows/ci.yml"
  ]) {
    assert.equal(sitePathPattern.test(path), false, `Non-site path should not trigger a web Preview: ${path}`);
  }
});

test("site path detection is lightweight and preserves the required workflow status", () => {
  assert.match(workflow, /pull-requests: read/);
  assert.match(workflow, /gh api --paginate/);
  assert.match(workflow, /needs: detect-site-changes/);
  assert.match(workflow, /if: always\(\) &&/);
  assert.match(workflow, /needs\.detect-site-changes\.outputs\.site == 'true'/);
});
