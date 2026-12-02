import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { handleDefaultRequest } from "./oauth";
import { createNamesiaMcpServer } from "./tools";

const mcpHandler = createMcpHandler(createNamesiaMcpServer);

const oauthProvider = new OAuthProvider<Env>({
  authorizeEndpoint: "/authorize",
  tokenEndpoint: "/oauth/token",
  clientRegistrationEndpoint: "/oauth/register",
  apiRoute: "/mcp",
  apiHandler: {
    fetch(request: Request, workerEnv: Env, ctx: ExecutionContext) {
      return mcpHandler(request, workerEnv, ctx);
    }
  },
  defaultHandler: {
    fetch(request: Request, workerEnv: Env) {
      return handleDefaultRequest(request, workerEnv);
    }
  },
  resourceMetadata: {
    resource: env.MCP_RESOURCE,
    authorization_servers: [env.MCP_ISSUER],
    resource_name: "Namesia MCP"
  },
  requiredScopes: ["mcp:read"],
  scopesSupported: [
    "mcp:read",
    "mcp:write",
    "mcp:secrets",
    "mcp:runner"
  ],
  accessTokenTTL: 60 * 60,
  refreshTokenTTL: 30 * 24 * 60 * 60,
  onError: ({ code, status }) => {
    // Never log tokens, client props, authorization codes or request bodies.
    console.error("Namesia MCP OAuth error", { code, status });
  }
});

function missingConfiguration(workerEnv: Env): string[] {
  const required: Array<[string, unknown]> = [
    ["OAUTH_KV", workerEnv.OAUTH_KV],
    ["NAMESIA_GITHUB_API_TOKEN", workerEnv.NAMESIA_GITHUB_API_TOKEN],
    ["NAMESIA_GITHUB_OAUTH_CLIENT_ID", workerEnv.NAMESIA_GITHUB_OAUTH_CLIENT_ID],
    ["NAMESIA_GITHUB_OAUTH_CLIENT_SECRET", workerEnv.NAMESIA_GITHUB_OAUTH_CLIENT_SECRET],
    ["MCP_RESOURCE", workerEnv.MCP_RESOURCE],
    ["MCP_OAUTH_CALLBACK_URL", workerEnv.MCP_OAUTH_CALLBACK_URL],
    ["MCP_ALLOWED_GITHUB_LOGIN", workerEnv.MCP_ALLOWED_GITHUB_LOGIN],
    ["NAMESIA_GITHUB_REPOSITORY", workerEnv.NAMESIA_GITHUB_REPOSITORY]
  ];

  return required
    .filter(([, value]) => value == null || (typeof value === "string" && value.trim() === ""))
    .map(([name]) => name);
}

const disabledResponseHeaders = {
  "Cache-Control": "no-store",
  "Content-Type": "application/json; charset=utf-8"
};

export default {
  async fetch(request: Request, workerEnv: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const missing = missingConfiguration(workerEnv);
    const enabled = workerEnv.MCP_ENABLED === "true";

    if (url.pathname === "/health") {
      return Response.json({
        service: "Namesia MCP",
        status: enabled && missing.length === 0 ? "ready" : "disabled",
        enabled,
        configured: missing.length === 0,
        missing
      }, { headers: disabledResponseHeaders });
    }

    if (!enabled || missing.length > 0) {
      return Response.json({
        error: "Namesia MCP is not configured",
        missing
      }, { status: 503, headers: disabledResponseHeaders });
    }

    return oauthProvider.fetch(request, workerEnv, ctx);
  },

  async scheduled(_controller: ScheduledController, workerEnv: Env): Promise<void> {
    if (workerEnv.MCP_ENABLED === "true" && missingConfiguration(workerEnv).length === 0) {
      await oauthProvider.purgeExpiredData(workerEnv);
    }
  }
} satisfies ExportedHandler<Env>;
