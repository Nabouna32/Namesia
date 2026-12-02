export const MCP_SCOPES = [
  "mcp:read",
  "mcp:write",
  "mcp:secrets",
  "mcp:runner"
] as const;

export type McpScope = (typeof MCP_SCOPES)[number];
export type GitHubMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export function parseAllowedGithubLogins(value: string): Set<string> {
  return new Set(
    value
      .split(",")
      .map((login) => login.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isAllowedGithubLogin(login: string, allowlist: string): boolean {
  if (!login.trim()) return false;
  return parseAllowedGithubLogins(allowlist).has(login.trim().toLowerCase());
}

/**
 * Accept relative GitHub API paths only. The origin is fixed so a caller cannot turn the
 * repository-scoped token into an SSRF credential for another host.
 */
export function buildGitHubApiUrl(path: string): URL {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new TypeError("GitHub API paths must be absolute paths on api.github.com");
  }

  const url = new URL(path, "https://api.github.com");
  if (
    url.origin !== "https://api.github.com" ||
    url.username.length > 0 ||
    url.password.length > 0 ||
    url.protocol !== "https:"
  ) {
    throw new TypeError("Only the GitHub REST API origin is allowed");
  }

  return url;
}

export function normalizeGitHubApiPath(path: string): string {
  let normalized = path.split("?", 1)[0];
  try {
    for (let pass = 0; pass < 3; pass += 1) {
      const decoded = decodeURIComponent(normalized);
      if (decoded === normalized) break;
      normalized = decoded;
    }
  } catch {
    throw new TypeError("GitHub API paths must use valid percent encoding");
  }
  return normalized.toLowerCase();
}

export function requiredScopeForGitHubRequest(method: GitHubMethod, path: string): McpScope {
  const pathname = normalizeGitHubApiPath(path);

  if (pathname.includes("/secrets") || pathname.includes("/variables")) {
    return "mcp:secrets";
  }

  if (
    pathname.includes("/actions/runs") ||
    pathname.includes("/actions/workflows") ||
    pathname.includes("/actions/artifacts") ||
    pathname.includes("/actions/caches")
  ) {
    return "mcp:runner";
  }

  return method === "GET" ? "mcp:read" : "mcp:write";
}

export function hasScope(scopes: readonly string[], required: McpScope): boolean {
  return scopes.includes(required);
}

export function truncateText(value: string, maxLength = 80_000): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength)}\n[contenu tronqué à ${maxLength} caractères]`;
}

/** Redact common credential formats before any log or artifact text reaches an MCP client. */
export function redactSensitiveText(value: string): string {
  return value
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[REDACTED_GITHUB_TOKEN]")
    .replace(/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g, "[REDACTED_SLACK_TOKEN]")
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, "Bearer [REDACTED]")
    .replace(/(["']?\b(?:authorization|cookie)["']?\s*[:=]\s*["']?)([^"'\r\n]+)(["']?)/gi, "$1[REDACTED]$3")
    .replace(/(["']?\b(?:access[_-]?token|refresh[_-]?token|client[_-]?secret|private[_-]?key|token|secret|password|api[_-]?key)["']?\s*[:=]\s*["']?)([^"',;\s}]+)(["']?)/gi, "$1[REDACTED]$3");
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
