import { getMcpAuthContext } from "agents/mcp/server";
import {
  createMcpAuditRecord,
  logMcpAuditRecord,
  type McpAuditActor
} from "./audit";
import {
  buildGitHubApiUrl,
  redactActionVariableValues,
  normalizeGitHubApiPath,
  redactSensitiveText,
  truncateText,
  type GitHubMethod
} from "./core";

export interface GitHubApiResult {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: unknown;
}


function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getMcpAuditActor(): McpAuditActor {
  const props = getMcpAuthContext()?.props;
  return {
    githubLogin: isRecord(props) && typeof props.githubLogin === "string" ? props.githubLogin : null,
    githubUserId: isRecord(props) && typeof props.githubUserId === "number" ? props.githubUserId : null
  };
}

function readSha(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined;

  const candidates = [
    value.sha,
    isRecord(value.commit) ? value.commit.sha : undefined,
    isRecord(value.content) ? value.content.sha : undefined,
    isRecord(value.object) ? value.object.sha : undefined,
    isRecord(value.head) ? value.head.sha : undefined
  ];

  return candidates.find((candidate): candidate is string =>
    typeof candidate === "string" && /^[a-f0-9]{40}$/i.test(candidate)
  );
}

function readWorkflowRequestId(value: unknown): string | undefined {
  if (!isRecord(value) || !isRecord(value.inputs)) return undefined;
  const requestId = value.inputs.request_id;
  return typeof requestId === "string" ? requestId : undefined;
}

const SAFE_RESPONSE_HEADERS = [
  "content-type",
  "etag",
  "last-modified",
  "link",
  "x-github-request-id",
  "x-ratelimit-limit",
  "x-ratelimit-remaining",
  "x-ratelimit-reset"
] as const;

export async function githubApiRequest(
  env: Env,
  method: GitHubMethod,
  path: string,
  body?: unknown,
  toolName = "github_api_request"
): Promise<GitHubApiResult> {
  if (!env.NAMESIA_GITHUB_API_TOKEN) {
    throw new Error("The Namesia GitHub API token is not configured");
  }

  const url = buildGitHubApiUrl(path);
  const headers = new Headers({
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${env.NAMESIA_GITHUB_API_TOKEN}`,
    "User-Agent": "Namesia-MCP",
    "X-GitHub-Api-Version": "2022-11-28"
  });

  let requestBody: string | undefined;
  if (body !== undefined) {
    requestBody = typeof body === "string" ? body : JSON.stringify(body);
    headers.set("Content-Type", "application/json");
  }

  const auditRequestId = crypto.randomUUID();
  const startedAt = Date.now();
  const actor = getMcpAuditActor();
  let httpStatus: number | undefined;

  try {
    const response = await fetch(url, {
      method,
      headers,
      ...(requestBody === undefined ? {} : { body: requestBody }),
      signal: AbortSignal.timeout(30_000)
    });
    httpStatus = response.status;

    const rawBody = await response.text();
    let parsedBody: unknown = null;

    if (rawBody.length > 0) {
      try {
        parsedBody = JSON.parse(rawBody) as unknown;
      } catch {
        parsedBody = rawBody;
      }
    }

    const sanitizedBody = normalizeGitHubApiPath(url.pathname).includes("/variables")
      ? redactActionVariableValues(parsedBody)
      : parsedBody;
    let safeBody: unknown = sanitizedBody;
    if (typeof sanitizedBody === "string") {
      safeBody = truncateText(redactSensitiveText(sanitizedBody));
    } else if (sanitizedBody !== null) {
      const serialized = redactSensitiveText(JSON.stringify(sanitizedBody));
      if (serialized.length > 80_000) {
        safeBody = truncateText(serialized);
      } else {
        try {
          safeBody = JSON.parse(serialized) as unknown;
        } catch {
          safeBody = serialized;
        }
      }
    }

    const safeHeaders: Record<string, string> = {};
    for (const name of SAFE_RESPONSE_HEADERS) {
      const value = response.headers.get(name);
      if (value) safeHeaders[name] = value;
    }

    logMcpAuditRecord(createMcpAuditRecord({
      timestamp: new Date().toISOString(),
      requestId: auditRequestId,
      tool: toolName,
      action: "github_api_request",
      method,
      target: url.pathname,
      actor,
      status: response.ok ? "success" : "failure",
      durationMs: Date.now() - startedAt,
      httpStatus,
      previousSha: /\\/contents\\//.test(url.pathname) && (method === "PUT" || method === "DELETE")
        ? readSha(body)
        : undefined,
      resultSha: readSha(parsedBody),
      workflowRequestId: readWorkflowRequestId(body)
    }));

    return {
      status: response.status,
      ok: response.ok,
      headers: safeHeaders,
      body: safeBody
    };
  } catch (error) {
    logMcpAuditRecord(createMcpAuditRecord({
      timestamp: new Date().toISOString(),
      requestId: auditRequestId,
      tool: toolName,
      action: "github_api_request",
      method,
      target: url.pathname,
      actor,
      status: "failure",
      durationMs: Date.now() - startedAt,
      httpStatus,
      previousSha: /\\/contents\\//.test(url.pathname) && (method === "PUT" || method === "DELETE")
        ? readSha(body)
        : undefined,
      workflowRequestId: readWorkflowRequestId(body),
      errorType: error instanceof Error ? error.name : "UnknownError"
    }));
    throw error;
  }
}

export function namesiaRepositoryPath(env: Env): string {
  const repository = env.NAMESIA_GITHUB_REPOSITORY.trim();
  const segments = repository.split("/");
  if (
    segments.length !== 2 ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error("NAMESIA_GITHUB_REPOSITORY must be an owner/repository pair");
  }
  return `/repos/${segments[0]}/${segments[1]}`;
}
