import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const fromTest = (path) => new URL("../" + path, import.meta.url);
const read = (path) => readFile(fromTest(path), "utf8");

test("MCP Worker remains disabled and contains no provisioned credentials", async () => {
  const config = JSON.parse(await read("workers/namesia-mcp/wrangler.jsonc"));
  assert.equal(config.name, "namesia-mcp");
  assert.equal(config.vars.MCP_ENABLED, "false");
  assert.equal(config.kv_namespaces[0].binding, "OAUTH_KV");
  assert.match(config.kv_namespaces[0].id, /^0{32}$/);
  assert.equal(config.vars.MCP_ALLOWED_GITHUB_LOGIN, "Nabouna32");
  assert.equal(config.vars.NAMESIA_GITHUB_REPOSITORY, "Nabouna32/Namesia");
  assert.equal("NAMESIA_GITHUB_API_TOKEN" in config.vars, false);
  assert.equal("NAMESIA_GITHUB_OAUTH_CLIENT_SECRET" in config.vars, false);
});

test("OAuth flow uses PKCE, explicit consent and a strict GitHub login allowlist", async () => {
  const [index, oauth, core] = await Promise.all([
    read("workers/namesia-mcp/src/index.ts"),
    read("workers/namesia-mcp/src/oauth.ts"),
    read("workers/namesia-mcp/src/core.ts")
  ]);

  assert.match(index, /new OAuthProvider/);
  assert.match(index, /createMcpHandler/);
  assert.match(index, /requiredScopes:\s*\["mcp:read"\]/);
  assert.match(oauth, /beginConsent/);
  assert.match(oauth, /approveConsent/);
  assert.match(oauth, /beginUpstream/);
  assert.match(oauth, /finishUpstream/);
  assert.match(oauth, /completeAuthorization/);
  assert.match(oauth, /code_challenge_method/);
  assert.match(oauth, /authorizationErrorRedirect/);
  assert.match(oauth, /isAllowedGithubLogin/);
  assert.match(core, /parseAllowedGithubLogins/);
});

test("GitHub API origin is fixed and sensitive operations require dedicated scopes", async () => {
  const core = await read("workers/namesia-mcp/src/core.ts");
  const tools = await read("workers/namesia-mcp/src/tools.ts");
  const secrets = await read("workers/namesia-mcp/src/secrets.ts");

  assert.match(core, /https:\/\/api\.github\.com/);
  assert.match(core, /mcp:secrets/);
  assert.match(core, /mcp:runner/);
  assert.match(tools, /github_api_request/);
  assert.match(tools, /github_set_action_secret/);
  assert.match(tools, /run_shell/);
  assert.match(tools, /run_playwright/);
  assert.match(tools, /download_workflow_artifact/);
  assert.match(secrets, /crypto_box_seal/);
  assert.match(secrets, /listGitHubActionSecrets/);
  assert.match(secrets, /deleteGitHubActionSecret/);
  assert.doesNotMatch(secrets, /return\s+\{[^}]*value\s*:/);
});

test("arbitrary runners do not receive repository secrets", async () => {
  const [shell, playwright, mcpWorkflow, audit] = await Promise.all([
    read(".github/workflows/mcp-runner.yml"),
    read(".github/workflows/mcp-playwright.yml"),
    read(".github/workflows/namesia-mcp.yml"),
    read("workers/namesia-mcp/src/audit.ts")
  ]);

  for (const workflow of [shell, playwright]) {
    assert.match(workflow, /workflow_dispatch/);
    assert.match(workflow, /persist-credentials:\s*false/);
    assert.doesNotMatch(workflow, /toJSON\(secrets\)/);
    assert.doesNotMatch(workflow, /secrets\.[A-Z0-9_]+/);
  }

  assert.match(mcpWorkflow, /vars\.NAMESIA_MCP_DEPLOY_ENABLED == 'true'/);
  assert.match(mcpWorkflow, /MCP_ENABLED = "false"/);
  assert.match(mcpWorkflow, /MCP_ENABLED = "true"/);
  assert.match(shell, /:\(exclude,glob\)\*\*\/\.env\*/);
  assert.match(shell, /--exclude='\*\/\.env\*'/);
  assert.match(shell, /--exclude='\*\/\.ssh\/\*\*'/);
  assert.match(shell, /--exclude='\*\/\.aws\/\*\*'/);
  assert.match(audit, /namesia_mcp_audit/);
  assert.match(audit, /logMcpAuditRecord/);
  assert.doesNotMatch(audit, /command\?:|script\?:|secretValue\?:/);
});

test("MCP-only changes do not trigger the web build or production deployment", async () => {
  const [ci, cloudflare, mcpWorkflow, packageJson, docs] = await Promise.all([
    read(".github/workflows/ci.yml"),
    read(".github/workflows/cloudflare.yml"),
    read(".github/workflows/namesia-mcp.yml"),
    read("workers/namesia-mcp/package.json"),
    read("docs/platform/NAMESIA-MCP.md")
  ]);

  assert.match(ci, /workers\/namesia-mcp\/\*\*/);
  assert.match(cloudflare, /workers\/namesia-mcp\/\*\*/);
  const mcpPullRequestTrigger = mcpWorkflow.slice(mcpWorkflow.indexOf("  pull_request:"), mcpWorkflow.indexOf("  workflow_dispatch:"));
  assert.match(mcpPullRequestTrigger, /workers\/namesia-mcp\/\*\*/);
  assert.match(mcpPullRequestTrigger, /tests\/namesia-mcp-\*\.test\.mjs/);
  assert.match(mcpPullRequestTrigger, /\.github\/workflows\/mcp-\*\.yml/);
  assert.doesNotMatch(mcpPullRequestTrigger, /docs\/|README\.md|tests\/\*\*/);
  const pullRequestTrigger = cloudflare.slice(cloudflare.indexOf("  pull_request:"), cloudflare.indexOf("  push:"));
  assert.doesNotMatch(pullRequestTrigger, /paths-ignore/);
  assert.match(packageJson, /"name": "namesia-mcp"/);
  assert.match(docs, /n'injectent aucun secret du dépôt/);
  assert.match(docs, /Journal d'audit/);
  assert.match(docs, /namesia_mcp_audit/);
  assert.match(docs, /non bloquante/);
});
