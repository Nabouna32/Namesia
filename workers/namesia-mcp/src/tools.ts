import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { getMcpAuthContext } from "agents/mcp/server";
import { z } from "zod";
import {
  dispatchWorkflow,
  downloadWorkflowArtifact,
  findWorkflowRun,
  getWorkflowLogs,
  getWorkflowRun,
  listWorkflowArtifacts
} from "./runner";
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
      description: "Exécute une requête REST sur api.github.com avec le PAT finement limité au dépôt Namesia. Aucun en-tête d'authentification n'est exposé ; les valeurs des variables Actions sont masquées à la lecture.",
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


  server.registerTool(
    "run_shell",
    {
      description: "Exécute une commande shell arbitraire sur un runner GitHub Actions éphémère. Le runner ne reçoit aucun secret du dépôt ; utilise les outils GitHub MCP pour les opérations authentifiées.",
      inputSchema: {
        command: z.string().min(1).max(10_000),
        ref: z.string().min(1).max(255).default("main"),
        working_directory: z.string().min(1).max(512).default("."),
        timeout_minutes: z.number().int().min(1).max(30).default(15),
        upload_workspace: z.boolean().default(false)
      }
    },
    async ({ command, ref, working_directory, timeout_minutes, upload_workspace }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await dispatchWorkflow(workerEnv, "mcp-runner.yml", ref, {
          command,
          ref,
          working_directory,
          timeout_minutes: String(timeout_minutes),
          upload_workspace: String(upload_workspace)
        }));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to dispatch shell runner"
        }, true);
      }
    }
  );

  server.registerTool(
    "run_playwright",
    {
      description: "Lance un script Playwright arbitraire sur un runner GitHub Actions éphémère et produit captures, vidéos et, sur demande, une trace. Aucun secret du dépôt n'est injecté dans le navigateur.",
      inputSchema: {
        url: z.string().url(),
        script: z.string().min(1).max(10_000),
        ref: z.string().min(1).max(255).default("main"),
        timeout_minutes: z.number().int().min(1).max(30).default(15),
        viewport_width: z.number().int().min(320).max(3840).default(1440),
        viewport_height: z.number().int().min(320).max(3840).default(900),
        include_trace: z.boolean().default(false)
      }
    },
    async ({ url, script, ref, timeout_minutes, viewport_width, viewport_height, include_trace }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await dispatchWorkflow(workerEnv, "mcp-playwright.yml", ref, {
          url,
          script,
          ref,
          timeout_minutes: String(timeout_minutes),
          viewport_json: JSON.stringify({ width: viewport_width, height: viewport_height }),
          include_trace: String(include_trace)
        }));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to dispatch Playwright runner"
        }, true);
      }
    }
  );

  server.registerTool(
    "find_workflow_run",
    {
      description: "Retrouve l'exécution d'un runner MCP à partir de son identifiant de requête. La branche de dispatch est généralement main.",
      inputSchema: {
        workflow: z.enum(["mcp-runner.yml", "mcp-playwright.yml"]),
        ref: z.string().min(1).max(255).default("main"),
        request_id: z.string().uuid()
      }
    },
    async ({ workflow, ref, request_id }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        const run = await findWorkflowRun(workerEnv, workflow, ref, request_id);
        return textResult(run ?? { found: false, request_id });
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to find workflow run"
        }, true);
      }
    }
  );

  server.registerTool(
    "get_workflow_run",
    {
      description: "Retourne l'état et l'URL d'une exécution GitHub Actions.",
      inputSchema: { run_id: z.number().int().positive() }
    },
    async ({ run_id }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await getWorkflowRun(workerEnv, run_id));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to retrieve workflow run"
        }, true);
      }
    }
  );

  server.registerTool(
    "get_workflow_logs",
    {
      description: "Télécharge les logs d'une exécution, extrait les fichiers texte et masque les formats de jetons connus avant de les retourner.",
      inputSchema: { run_id: z.number().int().positive() }
    },
    async ({ run_id }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await getWorkflowLogs(workerEnv, run_id));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to retrieve workflow logs"
        }, true);
      }
    }
  );

  server.registerTool(
    "list_workflow_artifacts",
    {
      description: "Liste les artefacts produits par une exécution GitHub Actions.",
      inputSchema: { run_id: z.number().int().positive() }
    },
    async ({ run_id }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        return textResult(await listWorkflowArtifacts(workerEnv, run_id));
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to list workflow artifacts"
        }, true);
      }
    }
  );

  server.registerTool(
    "download_workflow_artifact",
    {
      description: "Télécharge un artefact, renvoie les images et les fichiers texte directement et fournit une URL temporaire pour les fichiers binaires.",
      inputSchema: { artifact_id: z.number().int().positive() }
    },
    async ({ artifact_id }, context) => {
      const workerEnv = env as unknown as Env;
      const accessError = requireAccess(workerEnv, context, "mcp:runner");
      if (accessError) return textResult({ error: accessError }, true);

      try {
        const artifact = await downloadWorkflowArtifact(workerEnv, artifact_id);
        return { content: artifact.content };
      } catch (error) {
        return textResult({
          error: error instanceof Error ? error.message : "Unable to download workflow artifact"
        }, true);
      }
    }
  );

  return server;
}
