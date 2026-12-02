import {
  buildGitHubApiUrl,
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

export function redactActionVariableValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactActionVariableValues);
  if (!isRecord(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [
    key,
    key === "value" ? "[REDACTED]" : redactActionVariableValues(item)
  ]));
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
  body?: unknown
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

  const response = await fetch(url, {
    method,
    headers,
    ...(requestBody === undefined ? {} : { body: requestBody }),
    signal: AbortSignal.timeout(30_000)
  });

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

  return {
    status: response.status,
    ok: response.ok,
    headers: safeHeaders,
    body: safeBody
  };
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
