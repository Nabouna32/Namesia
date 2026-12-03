import assert from "node:assert/strict";
import test from "node:test";
import {
  createMcpAuditRecord,
  logMcpAuditRecord
} from "../workers/namesia-mcp/src/audit.ts";

const baseRecord = {
  timestamp: "2026-12-03T08:00:00.000Z",
  requestId: "7d3b1a3e-80f3-4f4c-9e0a-5e1b5b4f7c20",
  tool: "github_api_request",
  action: "github_api_request",
  method: "PUT",
  target: "/repos/Nabouna32/Namesia/contents/ghp_abcdefghijklmnopqrstuvwxyz123456?access_token=must-not-appear#section",
  actor: { githubLogin: "Nabouna32", githubUserId: 123456 },
  status: "success",
  durationMs: 125,
  httpStatus: 200,
  previousSha: "a".repeat(40),
  resultSha: "b".repeat(40),
  workflowRequestId: "e3f2a1b0-1234-4abc-8def-1234567890ab"
};

test("MCP audit records contain trace metadata without request payloads", () => {
  const record = createMcpAuditRecord({
    ...baseRecord,
    command: "echo secret-command",
    script: "page.fill('password', 'secret-value')",
    body: { token: "secret-token", content: "private-content" }
  });

  assert.equal(record.event, "namesia_mcp_audit");
  assert.equal(record.tool, "github_api_request");
  assert.equal(record.method, "PUT");
  assert.equal(record.target, "/repos/Nabouna32/Namesia/contents/[REDACTED_GITHUB_TOKEN]");
  assert.equal(record.actor.githubLogin, "Nabouna32");
  assert.equal(record.actor.githubUserId, 123456);
  assert.equal(record.previousSha, "a".repeat(40));
  assert.equal(record.resultSha, "b".repeat(40));
  assert.equal(record.workflowRequestId, baseRecord.workflowRequestId);
  assert.equal(record.httpStatus, 200);
  assert.equal("command" in record, false);
  assert.equal("script" in record, false);
  assert.equal("body" in record, false);
  assert.doesNotMatch(JSON.stringify(record), /must-not-appear|ghp_abcdefghijklmnopqrstuvwxyz123456|secret-command|secret-value|secret-token|private-content/);
});

test("MCP audit records reject malformed hashes and request identifiers", () => {
  const record = createMcpAuditRecord({
    ...baseRecord,
    previousSha: "not-a-sha",
    resultSha: "also-not-a-sha",
    workflowRequestId: "not-a-request-id",
    httpStatus: 999
  });

  assert.equal("previousSha" in record, false);
  assert.equal("resultSha" in record, false);
  assert.equal("workflowRequestId" in record, false);
  assert.equal("httpStatus" in record, false);
});

test("audit sink failures never block an MCP operation", () => {
  const record = createMcpAuditRecord(baseRecord);
  const originalInfo = console.info;
  console.info = () => {
    throw new Error("audit sink unavailable");
  };

  try {
    assert.doesNotThrow(() => logMcpAuditRecord(record));
  } finally {
    console.info = originalInfo;
  }
});
