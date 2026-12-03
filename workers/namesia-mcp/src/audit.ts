export interface McpAuditActor {
  githubLogin: string | null;
  githubUserId: number | null;
}

export interface McpAuditRecordInput {
  timestamp: string;
  requestId: string;
  tool: string;
  action: string;
  method?: string;
  target: string;
  actor: McpAuditActor;
  status: "success" | "failure";
  durationMs: number;
  httpStatus?: number;
  previousSha?: string;
  resultSha?: string;
  workflowRequestId?: string;
  errorType?: string;
}

export interface McpAuditRecord {
  event: "namesia_mcp_audit";
  timestamp: string;
  requestId: string;
  tool: string;
  action: string;
  method?: string;
  target: string;
  actor: McpAuditActor;
  status: "success" | "failure";
  durationMs: number;
  httpStatus?: number;
  previousSha?: string;
  resultSha?: string;
  workflowRequestId?: string;
  errorType?: string;
}

function safeText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .slice(0, maxLength);
}

function redactTarget(value: string): string {
  return value
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[REDACTED_GITHUB_TOKEN]")
    .replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, "[REDACTED_SLACK_TOKEN]")
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, "Bearer [REDACTED]");
}

function safeSha(value: string | undefined): string | undefined {
  return value && /^[a-f0-9]{40}$/i.test(value) ? value.toLowerCase() : undefined;
}

function safeWorkflowRequestId(value: string | undefined): string | undefined {
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ? value
    : undefined;
}

export function createMcpAuditRecord(input: McpAuditRecordInput): McpAuditRecord {
  const record: McpAuditRecord = {
    event: "namesia_mcp_audit",
    timestamp: input.timestamp,
    requestId: input.requestId,
    tool: safeText(input.tool, 80),
    action: safeText(input.action, 80),
    ...(input.method ? { method: safeText(input.method, 12).toUpperCase() } : {}),
    target: safeText(redactTarget(input.target.split(/[?#]/, 1)[0]), 512),
    actor: {
      githubLogin: input.actor.githubLogin === null
        ? null
        : safeText(input.actor.githubLogin, 39),
      githubUserId: Number.isSafeInteger(input.actor.githubUserId)
        ? input.actor.githubUserId
        : null
    },
    status: input.status,
    durationMs: Math.max(0, Math.round(input.durationMs))
  };

  if (typeof input.httpStatus === "number" && Number.isInteger(input.httpStatus) && input.httpStatus >= 100 && input.httpStatus <= 599) {
    record.httpStatus = input.httpStatus;
  }

  const previousSha = safeSha(input.previousSha);
  if (previousSha) record.previousSha = previousSha;

  const resultSha = safeSha(input.resultSha);
  if (resultSha) record.resultSha = resultSha;

  const workflowRequestId = safeWorkflowRequestId(input.workflowRequestId);
  if (workflowRequestId) record.workflowRequestId = workflowRequestId;

  if (input.errorType) record.errorType = safeText(input.errorType, 64);

  return record;
}

/** Audit logging is best-effort by contract and must never block a tool action. */
export function logMcpAuditRecord(record: McpAuditRecord): void {
  try {
    console.info("Namesia MCP audit", record);
  } catch {
    // The audit sink must not change the result of the requested operation.
  }
}
