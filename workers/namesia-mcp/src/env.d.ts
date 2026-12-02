import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

declare global {
  interface Env {
    OAUTH_PROVIDER: OAuthHelpers;
    MCP_ENABLED: string;
    MCP_RESOURCE: string;
    MCP_ISSUER: string;
    MCP_OAUTH_CALLBACK_URL: string;
    MCP_ALLOWED_GITHUB_LOGIN: string;
    NAMESIA_GITHUB_REPOSITORY: string;
    NAMESIA_GITHUB_API_TOKEN: string;
    NAMESIA_GITHUB_OAUTH_CLIENT_ID: string;
    NAMESIA_GITHUB_OAUTH_CLIENT_SECRET: string;
  }
}

export {};
