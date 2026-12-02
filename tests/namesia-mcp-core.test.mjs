import assert from "node:assert/strict";
import { test } from "node:test";
import { redactActionVariableValues } from "../workers/namesia-mcp/src/github.ts";
import {
  buildGitHubApiUrl,
  hasScope,
  isAllowedGithubLogin,
  normalizeGitHubApiPath,
  parseAllowedGithubLogins,
  redactSensitiveText,
  requiredScopeForGitHubRequest,
  truncateText
} from "../workers/namesia-mcp/src/core.ts";

test("Namesia MCP GitHub allowlist is exact and case-insensitive", () => {
  assert.equal(isAllowedGithubLogin("Nabouna32", "Nabouna32"), true);
  assert.equal(isAllowedGithubLogin("nabouna32", "Nabouna32"), true);
  assert.equal(isAllowedGithubLogin("another-user", "Nabouna32"), false);
  assert.equal(isAllowedGithubLogin("Nabouna32-extra", "Nabouna32"), false);
  assert.deepEqual(
    [...parseAllowedGithubLogins(" Nabouna32, OtherUser, ")],
    ["nabouna32", "otheruser"]
  );
});

test("GitHub API requests are pinned to api.github.com without a path allowlist", () => {
  assert.equal(
    buildGitHubApiUrl("/repos/Nabouna32/Namesia/issues?state=open").toString(),
    "https://api.github.com/repos/Nabouna32/Namesia/issues?state=open"
  );
  assert.throws(() => buildGitHubApiUrl("https://example.com/steal-token"));
  assert.throws(() => buildGitHubApiUrl("//example.com/steal-token"));
  assert.throws(() => buildGitHubApiUrl("repos/Nabouna32/Namesia"));
});

test("GitHub API operations require the least scope that matches the operation", () => {
  assert.equal(requiredScopeForGitHubRequest("GET", "/repos/Nabouna32/Namesia/issues"), "mcp:read");
  assert.equal(requiredScopeForGitHubRequest("POST", "/repos/Nabouna32/Namesia/issues"), "mcp:write");
  assert.equal(requiredScopeForGitHubRequest("PUT", "/repos/Nabouna32/Namesia/actions/secrets/DEPLOY_KEY"), "mcp:secrets");
  assert.equal(requiredScopeForGitHubRequest("PUT", "/repos/Nabouna32/Namesia/environments/production/secrets/DEPLOY_KEY"), "mcp:secrets");
  assert.equal(requiredScopeForGitHubRequest("GET", "/repos/Nabouna32/Namesia/environments/production/variables"), "mcp:secrets");
  assert.equal(requiredScopeForGitHubRequest("GET", "/repos/Nabouna32/Namesia/%61ctions/%73ecrets"), "mcp:secrets");
  assert.equal(normalizeGitHubApiPath("/repos/%4eabouna32/Namesia/actions%2Fvariables"), "/repos/nabouna32/namesia/actions/variables");
  assert.throws(() => normalizeGitHubApiPath("/repos/%ZZ/secrets"));
  assert.equal(requiredScopeForGitHubRequest("GET", "/repos/Nabouna32/Namesia/actions/runs"), "mcp:runner");
  assert.equal(requiredScopeForGitHubRequest("POST", "/repos/Nabouna32/Namesia/actions/workflows/mcp-runner.yml/dispatches"), "mcp:runner");
  assert.equal(requiredScopeForGitHubRequest("POST", "/repos/Nabouna32/Namesia/actions/runs/123/force-cancel"), "mcp:runner");
  assert.equal(requiredScopeForGitHubRequest("PUT", "/repos/Nabouna32/Namesia/actions/workflows/main.yml/disable"), "mcp:runner");
  assert.equal(requiredScopeForGitHubRequest("DELETE", "/repos/Nabouna32/Namesia/actions/artifacts/123"), "mcp:runner");
  assert.equal(hasScope(["mcp:read", "mcp:write"], "mcp:write"), true);
  assert.equal(hasScope(["mcp:read"], "mcp:secrets"), false);
});

test("MCP log output redacts common credential formats", () => {
  const input = [
    "token=ghp_abcdefghijklmnopqrstuvwxyz1234567890",
    "Authorization: Bearer abcdefghijklmnopqrstuvwxyz.1234567890",
    "password=hunter2"
  ].join("\n");
  const safe = redactSensitiveText(input);
  assert.equal(safe.includes("ghp_abcdefghijklmnopqrstuvwxyz1234567890"), false);
  assert.equal(safe.includes("Bearer abcdefghijklmnopqrstuvwxyz.1234567890"), false);
  assert.equal(safe.includes("hunter2"), false);
  assert.match(safe, /REDACTED/);
  const jsonSafe = redactSensitiveText('{"token":"opaque-value","password":"secret-value"}');
  assert.equal(jsonSafe.includes("opaque-value"), false);
  assert.equal(jsonSafe.includes("secret-value"), false);
  const oauthSafe = redactSensitiveText('{"client_secret":"oauth-secret","access_token":"access-secret","cookie":"sid=abc; foo=bar"}');
  for (const secret of ["oauth-secret", "access-secret", "sid=abc", "foo=bar"]) {
    assert.equal(oauthSafe.includes(secret), false);
  }
  const variables = redactActionVariableValues({
    variables: [{ name: "PUBLIC_SETTING", value: "private-value" }]
  });
  assert.equal(JSON.stringify(variables).includes("private-value"), false);
  assert.equal(JSON.stringify(variables).includes("[REDACTED]"), true);
});

test("MCP text output is bounded before returning it to a client", () => {
  assert.equal(truncateText("short", 10), "short");
  assert.match(truncateText("0123456789", 5), /contenu tronqué à 5 caractères/);
});
