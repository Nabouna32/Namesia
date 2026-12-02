import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { getMcpAuthContext } from "agents/mcp/server";
import { z } from "zod";
import {
  hasScope,
  isAllowedGithubLogin,
  requiredScopeForGitHubRequest,
  type GitHubMethod,
  type McpScope
} from "./core";
import { githubApiRequest } from "./github";
import {
  deleteGitHubActionSecret,
  listGitHubActionSecrets,
  setGitHubActionSecret
} from "./secrets";

interface ToolRequestContext {
  http?: {
    authInfo?: {
      clientId?: string;
      scopes?: string[];
    };
  };
}

interface AuthenticatedGithubUser {
  githubLogin: string;
  githubUserId: number;
}

function textResult(value: unknown, isError = false) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
    ...(isError ? { isError: true } : {})
  };
}

function getAuthenticatedUser(env: Env): AuthenticatedGithubUser | null {
  const props = getMcpAuthContext()?.props;
  if (
    !props ||
    typeof props.githubLogin !== "string" ||
    typeof props.githubUserId !== "number" ||
    !isAllowedGithubLogin(props.githubLogin, env.MCP_ALLOWED_GITHUB_LOGIN)
  ) {
    return null;
  }

  return {
    githubLogin: props.githubLogin,
    githubUserId: props.githubUserId
  };
}

function getScopes(context: ToolRequestContext): string[] {
  return Array.isArray(context.http?.authInfo?.scopes)
    ? context.http.authInfo.scopes
    : [];
}

function requireAccess(
  env: Env,
  context: ToolRequestContext,
  required: McpScope
): string | null {
  if (!getAuthenticatedUser(env)) {
    return "Accès refusé : le compte GitHub authentifié n'est pas autorisé.";
  }
  if (!hasScope(getScopes(context), required)) {
    return "Autorisation insuffisante : reconnecte le client MCP en accordant le scope " + required + ".";
  }
  return null;
}

export function createNamesiaMcpServer(): McpServer {
  const server = new McpServer({
    name: "Namesia MCP",
    version: "1.0.0"
  });

  server.registerTool(
    "namesia_whoami",
    {
      description: "Retourne l'identité GitHub authentifiée et les scopes accordés, sans révéler de jeton.",
      inputSchema: {}
    },
    async (_input, context) => {
      const auth = getAuthenticatedUser(env as unknown as Env);
      if (!auth) return textResult({ error: "Compte GitHub non autorisé" }, true);

      return textResult({
        githubLogin: auth.githubLogin,
        githubUserId: auth.githubUserId,
        clientId: context.http?.authInfo?.clientId ?? null,
        scopes: getScopes(context)
      });
    }
  );

  server.registerTool(
    "github_api_request",
    {
      description: "Exécute une requête REST sur api.github.com avec le PAT finement limité au dépôt Namesia. Aucun en-tête d'authentification n'est exposé.",
      inputSchema: {
        method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
        path: z.string().min(1).max(4_000),
        body: z.unknown().optional()
      }
    },
    async ({ method, path, body }, context) => {
      const workerEnv = env as unknown as Env;
      const required = requiredScopeForGitHubRequest(method as GitHubMethod, path);
      const accessError = requireAccess(workerEnv, context, required);
      if (accessError) return textResult({ error: accessError }, true);

      try {
        const result = await githubApiRequest(workerEnv, method as GitHubMethod, path, body);
        return textResult(result, !result.ok);
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "GitHub API request failed"
        }, true);
      }
    }
  );

  server.registerTool(
    "github_list_action_secrets",
    {
      description: "Liste uniquement les noms et dates des secrets Actions du dépôt ; les valeurs ne sont jamais lisibles via l'API GitHub.",
      inputSchema: {}
    },
    async (_input, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:secrets");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await listGitHubActionSecrets(workerEnv));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to list Actions secrets"
        }, true);
      }
    }
  );

  server.registerTool(
    "github_set_action_secret",
    {
      description: "Crée ou remplace un secret Actions avec le chiffrement sealed-box exigé par GitHub. La valeur n'est jamais renvoyée.",
      inputSchema: {
        name: z.string().min(1).max(256),
        value: z.string().min(1).max(48 * 1024)
      }
    },
    async ({ name, value }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:secrets");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await setGitHubActionSecret(workerEnv, name, value));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to update Actions secret"
        }, true);
      }
    }
  );

  server.registerTool(
    "github_delete_action_secret",
    {
      description: "Supprime un secret Actions du dépôt Namesia par son nom.",
      inputSchema: {
        name: z.string().min(1).max(256)
      }
    },
    async ({ name }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:secrets");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await deleteGitHubActionSecret(workerEnv, name));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to delete Actions secret"
        }, true);
      }
    }
  );

  return server;
}
