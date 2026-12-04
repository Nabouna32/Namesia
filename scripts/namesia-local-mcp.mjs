import { McpServer } from "@modelcontextprotocol/server";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { lstat, mkdir, readdir, readFile, realpath, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as z from "zod/v4";
import { registerTools as registerFileEditingTools } from "./namesia-mcp-tools/file-editing.mjs";
import { registerTools as registerToolManagerTools } from "./namesia-mcp-tools/tool-manager.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE_ROOT = await realpath(path.resolve(SCRIPT_DIRECTORY, ".."));

const EXCLUDED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  ".next",
  ".vercel",
  ".wrangler",
  "coverage",
  "playwright-report",
  "test-results",
]);

const PROCESS_LOG_DIRECTORY = path.join(tmpdir(), "namesia-mcp-processes");
const GITHUB_CLI_EXECUTABLE = path.join(process.env.ProgramFiles ?? "C:\\Program Files", "GitHub CLI", "gh.exe");
const DENO_EXECUTABLE = path.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "WinGet", "Links", "deno.exe");
const NPM_CLI_PATH = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
const processSessions = new Map();
const BUILTIN_TOOL_NAMES = ["server_info", "list_files", "read_file", "write_file", "delete_file", "delete_path", "move_path", "create_directory", "search_files", "run_powershell", "git_status", "git_diff", "git_log", "git_branch", "git_remote", "git_show", "git_command", "github_command", "run_command", "start_process", "list_processes", "read_process_output", "stop_process", "forget_process", "npm_command", "wrangler_command", "deno_command", "supabase_command", "playwright_run", "read_image", "read_file_range", "replace_in_file", "apply_patch", "checkpoint_create", "checkpoint_seal", "checkpoint_restore", "checkpoint_redo", "checkpoint_list", "tool_create", "tool_update", "tool_reload", "tool_remove", "tool_list"];
const EXTENSION_TOOL_NAMES = ["run_diagnostic", "browser_open", "browser_navigate", "browser_new_tab", "browser_list_tabs", "browser_select_tab", "browser_click", "browser_fill", "browser_select", "browser_press", "browser_hover", "browser_wait", "browser_evaluate", "browser_snapshot", "browser_screenshot", "browser_console", "browser_network", "browser_reload", "browser_back", "browser_forward", "browser_set_viewport", "browser_upload", "browser_downloads", "browser_accessibility_audit", "browser_close"];

await mkdir(PROCESS_LOG_DIRECTORY, { recursive: true });

function isInsideWorkspace(candidate) {
  const relative = path.relative(WORKSPACE_ROOT, candidate);

  return relative === "" ||
    (!relative.startsWith(`..${path.sep}`) &&
      relative !== ".." &&
      !path.isAbsolute(relative));
}

function isSensitivePath(relativePath) {
  const segments = relativePath.split(/[\\/]/);
  const lastSegment = segments.at(-1);
  const filename = lastSegment === undefined ? "" : lastSegment.toLowerCase();

  if (segments.some((segment) => EXCLUDED_DIRECTORIES.has(segment.toLowerCase()))) {
    return true;
  }

  if (segments.some((segment) => /^\.env(?:\.|$)/i.test(segment))) {
    return true;
  }

  if (
    filename === ".npmrc" ||
    filename === ".git-credentials" ||
    filename === "id_rsa" ||
    filename === "id_ed25519" ||
    /^credentials(?:\.|$)/i.test(filename) ||
    /^secrets(?:\.|$)/i.test(filename) ||
    /\.(?:pem|key|p12|pfx)$/i.test(filename)
  ) {
    return true;
  }

  return false;
}

function resolveWorkspacePath(relativePath) {
  if (
    typeof relativePath !== "string" ||
    relativePath.length === 0 ||
    relativePath.includes("\0") ||
    relativePath.includes(":") ||
    path.isAbsolute(relativePath) ||
    /^[a-zA-Z]:/.test(relativePath)
  ) {
    throw new Error("Chemin relatif au dépôt invalide.");
  }

  const segments = relativePath.split(/[\\/]/);

  if (segments.some((segment) => segment === "..")) {
    throw new Error("Les chemins contenant '..' sont interdits.");
  }

  const candidate = path.resolve(WORKSPACE_ROOT, relativePath);

  if (!isInsideWorkspace(candidate)) {
    throw new Error("Le chemin sort du dépôt Namesia.");
  }

  if (isSensitivePath(path.relative(WORKSPACE_ROOT, candidate))) {
    throw new Error("Ce chemin est protégé et ne peut pas être consulté.");
  }

  return candidate;
}

async function resolveExistingPath(relativePath) {
  const candidate = resolveWorkspacePath(relativePath);
  const canonicalPath = await realpath(candidate);

  if (!isInsideWorkspace(canonicalPath)) {
    throw new Error("Le chemin réel sort du dépôt Namesia.");
  }

  if (isSensitivePath(path.relative(WORKSPACE_ROOT, canonicalPath))) {
    throw new Error("La cible réelle est protégée.");
  }

  return canonicalPath;
}

function textResult(value) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
  };
}

function structuredTextResult(value) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }],
    structuredContent: value,
  };
}

async function runExecutable(executable, args, { timeoutMs = 0, cwd = WORKSPACE_ROOT, env = process.env, shell = false } = {}) {
  return await new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd,
      env,
      shell,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    const stdoutChunks = [];
    const stderrChunks = [];
    let timedOut = false;
    let settled = false;
    let timeout;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      resolve({
        ...result,
        stdout: Buffer.concat(stdoutChunks).toString("utf8"),
        stderr: Buffer.concat(stderrChunks).toString("utf8"),
        timedOut,
      });
    };

    child.stdout.on("data", (chunk) => stdoutChunks.push(chunk));
    child.stderr.on("data", (chunk) => stderrChunks.push(chunk));

    if (timeoutMs > 0) {
      timeout = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, timeoutMs);
    }

    child.once("error", (error) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      reject(error);
    });

    child.once("close", (code, signal) => {
      finish({ exitCode: code, signal });
    });
  });
}

const server = new McpServer({
  name: "namesia-local",
  version: "0.9.0",
});

const registerTool = server.registerTool.bind(server);
server.registerTool = (name, config, handler) => registerTool(name, config, async (args, extra) => {
  const startedAt = Date.now();
  const timestamp = () => {
    const now = new Date();
    const clock = now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    return `${clock}.${String(now.getMilliseconds()).padStart(3, "0")}`;
  };
  process.stderr.write(`[${timestamp()}] MCP  → ${name}\n`);
  try {
    const result = await handler(args, extra);
    process.stderr.write(`[${timestamp()}] MCP  ✓ ${name} (${Date.now() - startedAt} ms)\n`);
    return result;
  } catch (error) {
    process.stderr.write(`[${timestamp()}] MCP  ✗ ${name} (${Date.now() - startedAt} ms)\n`);
    throw error;
  }
});

server.registerTool(
  "server_info",
  {
    description: "Informations sur le serveur MCP local et son dépôt Namesia.",
    inputSchema: z.object({}),
  },
  async () => textResult({
    name: "namesia-local",
    version: "0.9.0",
    workspace: WORKSPACE_ROOT,
    capabilities: [...BUILTIN_TOOL_NAMES, ...EXTENSION_TOOL_NAMES],
    access: "full-local-command-execution",
  }),
);

server.registerTool(
  "list_files",
  {
    description: "Liste récursivement les fichiers du dépôt par défaut, sans parcourir les dossiers protégés.",
    inputSchema: z.object({
      path: z.string().default("."),
      maxDepth: z.number().int().min(0).default(Number.MAX_SAFE_INTEGER),
    }),
  },
  async ({ path: relativePath, maxDepth }) => {
    const directory = await resolveExistingPath(relativePath);
    const directoryInfo = await stat(directory);

    if (!directoryInfo.isDirectory()) {
      throw new Error("Le chemin demandé n'est pas un dossier.");
    }

    const files = [];
    async function walk(currentDirectory, depth) {

      const entries = await readdir(currentDirectory, { withFileTypes: true });

      for (const entry of entries) {
        const absolutePath = path.join(currentDirectory, entry.name);
        const relative = path.relative(WORKSPACE_ROOT, absolutePath);

        if (isSensitivePath(relative) || entry.isSymbolicLink()) {
          continue;
        }

        if (entry.isDirectory()) {
          if (depth < maxDepth) {
            await walk(absolutePath, depth + 1);
          }
          continue;
        }

        if (entry.isFile()) {
          files.push(relative.replaceAll(path.sep, "/"));
        }
      }
    }

    await walk(directory, 0);

    return textResult({
      directory: path.relative(WORKSPACE_ROOT, directory) || ".",
      count: files.length,
      files,
    });
  },
);

server.registerTool(
  "read_file",
  {
    description: "Lit un fichier texte non sensible du dépôt Namesia.",
    inputSchema: z.object({
      path: z.string().min(1),
    }),
    outputSchema: z.object({
      path: z.string(),
      size: z.number(),
      content: z.string(),
    }),
  },
  async ({ path: relativePath }) => {
    const filePath = await resolveExistingPath(relativePath);
    const info = await stat(filePath);

    if (!info.isFile()) {
      throw new Error("Le chemin demandé n'est pas un fichier.");
    }

    const content = await readFile(filePath, "utf8");

    if (content.includes("\0")) {
      throw new Error("Le fichier semble être binaire.");
    }

    return structuredTextResult({
      path: path.relative(WORKSPACE_ROOT, filePath).replaceAll(path.sep, "/"),
      size: info.size,
      content,
    });
  },
);

server.registerTool(
  "write_file",
  {
    description: "Crée ou modifie un fichier texte non sensible du dépôt Namesia.",
    inputSchema: z.object({
      path: z.string().min(1),
      content: z.string(),
    }),
    outputSchema: z.object({
      path: z.string(),
      size: z.number(),
      created: z.boolean(),
    }),
  },
  async ({ path: relativePath, content }) => {
    const filePath = resolveWorkspacePath(relativePath);
    const relative = path.relative(WORKSPACE_ROOT, filePath);
    const segments = relative.split(path.sep);
    let current = WORKSPACE_ROOT;

    for (const segment of segments.slice(0, -1)) {
      current = path.join(current, segment);
      const info = await lstat(current);

      if (info.isSymbolicLink() || !info.isDirectory()) {
        throw new Error("Le dossier parent est invalide ou symbolique.");
      }
    }

    let created = false;

    try {
      const existing = await lstat(filePath);

      if (existing.isSymbolicLink() || !existing.isFile()) {
        throw new Error("La cible doit être un fichier ordinaire, sans lien symbolique.");
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      created = true;
    }

    await writeFile(filePath, content, {
      encoding: "utf8",
      flag: "w",
    });

    const info = await stat(filePath);

    return structuredTextResult({
      path: relative.replaceAll(path.sep, "/"),
      size: info.size,
      created,
    });
  },
);
server.registerTool(
  "delete_file",
  {
    description: "Supprime un fichier ordinaire non sensible du dépôt Namesia.",
    inputSchema: z.object({
      path: z.string().min(1),
    }),
    outputSchema: z.object({
      path: z.string(),
      size: z.number(),
      deleted: z.boolean(),
    }),
  },
  async ({ path: relativePath }) => {
    const filePath = resolveWorkspacePath(relativePath);
    const relative = path.relative(WORKSPACE_ROOT, filePath);
    const segments = relative.split(path.sep);
    let current = WORKSPACE_ROOT;

    for (const segment of segments.slice(0, -1)) {
      current = path.join(current, segment);
      const parentInfo = await lstat(current);

      if (parentInfo.isSymbolicLink() || !parentInfo.isDirectory()) {
        throw new Error("Le dossier parent est invalide ou symbolique.");
      }
    }

    const info = await lstat(filePath);

    if (info.isSymbolicLink() || !info.isFile()) {
      throw new Error("La cible doit être un fichier ordinaire, sans lien symbolique.");
    }

    await unlink(filePath);

    return structuredTextResult({
      path: relative.replaceAll(path.sep, "/"),
      size: info.size,
      deleted: true,
    });
  },
);

server.registerTool(
  "delete_path",
  {
    description: "Supprime un fichier ou un dossier ordinaire du dépôt Namesia, avec son contenu.",
    inputSchema: z.object({
      path: z.string().min(1),
    }),
    outputSchema: z.object({
      path: z.string(),
      type: z.enum(["file", "directory"]),
      deleted: z.boolean(),
    }),
  },
  async ({ path: relativePath }) => {
    const targetPath = resolveWorkspacePath(relativePath);
    const relative = path.relative(WORKSPACE_ROOT, targetPath);

    if (relative === "") {
      throw new Error("La racine du dépôt ne peut pas être supprimée.");
    }

    async function validateTree(candidate) {
      const info = await lstat(candidate);

      if (info.isSymbolicLink()) {
        throw new Error("La suppression d'un arbre contenant un lien symbolique est interdite.");
      }

      if (info.isDirectory()) {
        const entries = await readdir(candidate, { withFileTypes: true });

        for (const entry of entries) {
          const childPath = path.join(candidate, entry.name);
          const childRelative = path.relative(WORKSPACE_ROOT, childPath);

          if (isSensitivePath(childRelative)) {
            throw new Error("Le dossier contient un chemin protégé ; aucune suppression effectuée.");
          }

          await validateTree(childPath);
        }

        return "directory";
      }

      if (info.isFile()) return "file";

      throw new Error("Type de fichier non pris en charge ; aucune suppression effectuée.");
    }

    const type = await validateTree(targetPath);

    await rm(targetPath, {
      recursive: true,
      force: false,
      maxRetries: 0,
    });

    return structuredTextResult({
      path: relative.replaceAll(path.sep, "/"),
      type,
      deleted: true,
    });
  },
);

server.registerTool(
  "move_path",
  {
    description: "Déplace ou renomme un fichier ou un dossier dans le dépôt Namesia.",
    inputSchema: z.object({
      source: z.string().min(1),
      destination: z.string().min(1),
    }),
    outputSchema: z.object({
      source: z.string(),
      destination: z.string(),
      type: z.enum(["file", "directory"]),
      moved: z.boolean(),
    }),
  },
  async ({ source: sourceRelative, destination: destinationRelative }) => {
    const sourcePath = resolveWorkspacePath(sourceRelative);
    const destinationPath = resolveWorkspacePath(destinationRelative);
    const sourceName = path.relative(WORKSPACE_ROOT, sourcePath);
    const destinationName = path.relative(WORKSPACE_ROOT, destinationPath);

    if (sourceName === "" || destinationName === "") {
      throw new Error("La racine du dépôt ne peut pas être déplacée ni remplacée.");
    }

    async function validateParents(candidate) {
      const segments = path.relative(WORKSPACE_ROOT, path.dirname(candidate)).split(path.sep);
      let current = WORKSPACE_ROOT;

      for (const segment of segments) {
        if (!segment || segment === ".") continue;
        current = path.join(current, segment);
        const info = await lstat(current);

        if (info.isSymbolicLink() || !info.isDirectory()) {
          throw new Error("Un dossier parent est invalide ou symbolique.");
        }
      }
    }

    await validateParents(sourcePath);
    await validateParents(destinationPath);

    async function validateTree(candidate) {
      const relative = path.relative(WORKSPACE_ROOT, candidate);

      if (isSensitivePath(relative)) {
        throw new Error("L'arbre contient un chemin protégé.");
      }

      const info = await lstat(candidate);

      if (info.isSymbolicLink()) {
        throw new Error("Les arbres contenant des liens symboliques ne peuvent pas être déplacés.");
      }

      if (info.isDirectory()) {
        const entries = await readdir(candidate, { withFileTypes: true });

        for (const entry of entries) {
          await validateTree(path.join(candidate, entry.name));
        }

        return "directory";
      }

      if (info.isFile()) return "file";

      throw new Error("Type de fichier non pris en charge.");
    }

    const type = await validateTree(sourcePath);
    const destinationParent = path.dirname(destinationPath);
    const destinationBase = path.basename(destinationPath);
    const destinationEntries = await readdir(destinationParent);
    const destinationExists = destinationEntries.some((entry) =>
      process.platform === "win32"
        ? entry.toLowerCase() === destinationBase.toLowerCase()
        : entry === destinationBase
    );

    if (destinationExists) {
      throw new Error("La destination existe déjà ; aucun remplacement automatique.");
    }

    const relativeSourceToDestination = path.relative(sourcePath, destinationPath);

    if (type === "directory" &&
      relativeSourceToDestination !== "" &&
      !relativeSourceToDestination.startsWith(`..${path.sep}`) &&
      relativeSourceToDestination !== ".." &&
      !path.isAbsolute(relativeSourceToDestination)) {
      throw new Error("Un dossier ne peut pas être déplacé à l'intérieur de lui-même.");
    }

    await rename(sourcePath, destinationPath);

    return structuredTextResult({
      source: sourceName.replaceAll(path.sep, "/"),
      destination: destinationName.replaceAll(path.sep, "/"),
      type,
      moved: true,
    });
  },
);

server.registerTool(
  "create_directory",
  {
    description: "Crée un dossier et ses parents manquants dans le dépôt Namesia.",
    inputSchema: z.object({
      path: z.string().min(1),
    }),
    outputSchema: z.object({
      path: z.string(),
      created: z.boolean(),
    }),
  },
  async ({ path: relativePath }) => {
    const targetPath = resolveWorkspacePath(relativePath);
    const relative = path.relative(WORKSPACE_ROOT, targetPath);

    if (relative === "") {
      throw new Error("La racine du dépôt existe déjà.");
    }

    let current = WORKSPACE_ROOT;
    let created = false;

    for (const segment of relative.split(path.sep)) {
      current = path.join(current, segment);

      try {
        const info = await lstat(current);

        if (info.isSymbolicLink() || !info.isDirectory()) {
          throw new Error("Un élément du chemin existe mais n'est pas un dossier ordinaire.");
        }
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        await mkdir(current);
        created = true;
      }
    }

    return structuredTextResult({
      path: relative.replaceAll(path.sep, "/"),
      created,
    });
  },
);

server.registerTool(
  "run_powershell",
  {
    description: "Exécute librement une commande PowerShell 7 sur cette machine, depuis la racine du dépôt Namesia. Aucun délai ni plafond de sortie par défaut. Les commandes peuvent accéder à l'ensemble de la machine.",
    inputSchema: z.object({
      command: z.string().min(1),
      timeoutMs: z.number().int().positive().optional(),
    }),
  },
  async ({ command, timeoutMs }) => {
    const args = ["-NoLogo", "-NoProfile", "-NonInteractive", "-Command", command];
    const options = timeoutMs === undefined ? {} : { timeoutMs };
    const result = await runExecutable("pwsh.exe", args, options);
    return structuredTextResult(result);
  },
);

server.registerTool(
  "git_status",
  {
    description: "Affiche l'état complet du dépôt Git Namesia.",
    inputSchema: z.object({}),
  },
  async () => structuredTextResult(await runExecutable(
    "git.exe",
    ["status", "--short", "--branch", "--untracked-files=all"],
  )),
);

server.registerTool(
  "git_diff",
  {
    description: "Affiche les différences Git, indexées ou non, sans limite locale de sortie.",
    inputSchema: z.object({
      staged: z.boolean().default(false),
      path: z.string().optional(),
    }),
  },
  async ({ staged, path: relativePath }) => {
    const args = ["diff", "--no-ext-diff", "--no-textconv", "--no-color"];
    if (staged) args.push("--cached");
    args.push("--");
    if (relativePath !== undefined) {
      const targetPath = resolveWorkspacePath(relativePath);
      args.push(path.relative(WORKSPACE_ROOT, targetPath) || ".");
    }
    return structuredTextResult(await runExecutable("git.exe", args));
  },
);

server.registerTool(
  "git_log",
  {
    description: "Consulte l'historique Git avec les options natives de Git.",
    inputSchema: z.object({
      arguments: z.array(z.string()).default(["-20", "--oneline", "--decorate"]),
    }),
  },
  async ({ arguments: gitArguments }) => structuredTextResult(await runExecutable(
    "git.exe",
    ["log", ...gitArguments],
  )),
);

server.registerTool(
  "git_branch",
  {
    description: "Liste les branches Git locales et distantes.",
    inputSchema: z.object({}),
  },
  async () => structuredTextResult(await runExecutable(
    "git.exe",
    ["branch", "--all", "--verbose", "--no-abbrev"],
  )),
);

server.registerTool(
  "git_remote",
  {
    description: "Affiche les dépôts distants Git configurés.",
    inputSchema: z.object({}),
  },
  async () => structuredTextResult(await runExecutable(
    "git.exe",
    ["remote", "--verbose"],
  )),
);

server.registerTool(
  "git_show",
  {
    description: "Affiche un commit, un objet ou un contenu Git via git show.",
    inputSchema: z.object({
      reference: z.string().min(1),
      path: z.string().optional(),
    }),
  },
  async ({ reference, path: relativePath }) => {
    const args = ["show", "--no-ext-diff", "--no-color", reference];
    if (relativePath !== undefined) {
      const targetPath = resolveWorkspacePath(relativePath);
      args.push("--", path.relative(WORKSPACE_ROOT, targetPath) || ".");
    }
    return structuredTextResult(await runExecutable("git.exe", args));
  },
);

server.registerTool(
  "run_command",
  {
    description: "Exécute un programme local avec ses arguments, sans shell intermédiaire ni limite de durée ou de sortie par défaut.",
    inputSchema: z.object({
      executable: z.string().min(1),
      arguments: z.array(z.string()).default([]),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
      timeoutMs: z.number().int().positive().optional(),
    }),
  },
  async ({ executable, arguments: commandArguments, workingDirectory, environment, timeoutMs }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    const info = await stat(cwd);
    if (!info.isDirectory()) throw new Error("Le répertoire de travail doit être un dossier.");
    return structuredTextResult(await runExecutable(executable, commandArguments, {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
      ...(timeoutMs === undefined ? {} : { timeoutMs }),
    }));
  },
);

server.registerTool(
  "git_command",
  {
    description: "Exécute toute commande Git dans le dépôt Namesia. Couvre branches, tags, refs, commits, stash, rebase, cherry-pick, push, pull, fetch et opérations avancées.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
    }),
  },
  async ({ arguments: gitArguments, workingDirectory }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    return structuredTextResult(await runExecutable("git.exe", gitArguments, { cwd }));
  },
);

server.registerTool(
  "github_command",
  {
    description: "Exécute GitHub CLI authentifié. Donne accès aux PR, issues, branches distantes, releases, Actions, secrets/variables autorisés, paramètres du dépôt et à l'API via gh api, selon les permissions du compte.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
    }),
  },
  async ({ arguments: ghArguments, workingDirectory }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    return structuredTextResult(await runExecutable(GITHUB_CLI_EXECUTABLE, ghArguments, { cwd }));
  },
);

server.registerTool(
  "start_process",
  {
    description: "Démarre un processus local persistant (serveur Next.js, Wrangler, tests, watchers) et conserve ses sorties dans un journal consultable.",
    inputSchema: z.object({
      executable: z.string().min(1),
      arguments: z.array(z.string()).default([]),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ executable, arguments: commandArguments, workingDirectory, environment }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    const info = await stat(cwd);
    if (!info.isDirectory()) throw new Error("Le répertoire de travail doit être un dossier.");
    const id = randomUUID();
    const logPath = path.join(PROCESS_LOG_DIRECTORY, `${id}.log`);
    await writeFile(logPath, "");
    const child = spawn(executable, commandArguments, {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const logStream = createWriteStream(logPath, { flags: "a" });
    child.stdout.pipe(logStream, { end: false });
    child.stderr.pipe(logStream, { end: false });
    const session = {
      id,
      executable,
      arguments: commandArguments,
      cwd,
      pid: child.pid ?? null,
      child,
      logPath,
      startedAt: new Date().toISOString(),
      exitCode: null,
      signal: null,
      error: null,
    };
    processSessions.set(id, session);
    child.once("error", (error) => {
      session.error = error.message;
      logStream.end();
    });
    child.once("close", (code, signal) => {
      session.exitCode = code;
      session.signal = signal;
      logStream.end();
    });
    return structuredTextResult({
      id,
      pid: session.pid,
      executable,
      arguments: commandArguments,
      workingDirectory: path.relative(WORKSPACE_ROOT, cwd) || ".",
      logAvailable: true,
    });
  },
);

server.registerTool(
  "list_processes",
  {
    description: "Liste les processus persistants démarrés par le MCP, leur état et leur PID.",
    inputSchema: z.object({}),
  },
  async () => structuredTextResult([...processSessions.values()].map((session) => ({
    id: session.id,
    executable: session.executable,
    arguments: session.arguments,
    workingDirectory: path.relative(WORKSPACE_ROOT, session.cwd) || ".",
    pid: session.pid,
    running: session.exitCode === null && session.error === null,
    exitCode: session.exitCode,
    signal: session.signal,
    error: session.error,
    startedAt: session.startedAt,
  }))),
);

server.registerTool(
  "read_process_output",
  {
    description: "Lit sans plafond le journal stdout/stderr d'un processus MCP ; peut vider le journal après lecture.",
    inputSchema: z.object({
      id: z.string().uuid(),
      clear: z.boolean().default(false),
    }),
  },
  async ({ id, clear }) => {
    const session = processSessions.get(id);
    if (!session) throw new Error("Session de processus inconnue.");
    const output = await readFile(session.logPath, "utf8");
    if (clear) await writeFile(session.logPath, "");
    return structuredTextResult({ id, output, cleared: clear });
  },
);

server.registerTool(
  "stop_process",
  {
    description: "Arrête un processus MCP et son arbre de processus, notamment les serveurs et watchers persistants.",
    inputSchema: z.object({
      id: z.string().uuid(),
    }),
  },
  async ({ id }) => {
    const session = processSessions.get(id);
    if (!session) throw new Error("Session de processus inconnue.");
    if (session.exitCode !== null || session.error !== null) {
      return structuredTextResult({ id, stopped: false, exitCode: session.exitCode, error: session.error });
    }
    if (process.platform === "win32" && session.pid !== null) {
      const result = await runExecutable("taskkill.exe", ["/PID", String(session.pid), "/T", "/F"]);
      if (result.exitCode !== 0) throw new Error(result.stderr || result.stdout || "Échec de l'arrêt de l'arbre de processus.");
    } else {
      session.child.kill("SIGTERM");
    }
    return structuredTextResult({ id, stopped: true, pid: session.pid });
  },
);


server.registerTool(
  "forget_process",
  {
    description: "Supprime une session de processus terminée et son journal temporaire.",
    inputSchema: z.object({
      id: z.string().uuid(),
    }),
  },
  async ({ id }) => {
    const session = processSessions.get(id);
    if (!session) throw new Error("Session de processus inconnue.");
    if (session.exitCode === null && session.error === null) {
      throw new Error("Le processus tourne encore ; arrête-le avant de supprimer sa session.");
    }
    await rm(session.logPath, { force: false });
    processSessions.delete(id);
    return structuredTextResult({ id, forgotten: true });
  },
);

server.registerTool(
  "npm_command",
  {
    description: "Exécute npm dans le dépôt : scripts, dépendances, audit, mises à jour et commandes npm avancées.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ arguments: npmArguments, workingDirectory, environment }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    return structuredTextResult(await runExecutable(process.execPath, [NPM_CLI_PATH, ...npmArguments], {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
    }));
  },
);

server.registerTool(
  "wrangler_command",
  {
    description: "Exécute la version locale épinglée de Wrangler du projet Namesia pour le développement et les diagnostics Cloudflare.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ arguments: wranglerArguments, workingDirectory, environment }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    const cliPath = path.join(WORKSPACE_ROOT, "node_modules", "wrangler", "bin", "wrangler.js");
    return structuredTextResult(await runExecutable(process.execPath, [cliPath, ...wranglerArguments], {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
    }));
  },
);

server.registerTool(
  "deno_command",
  {
    description: "Exécute Deno pour vérifier, formater et tester les Edge Functions et scripts Deno du projet.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ arguments: denoArguments, workingDirectory, environment }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    return structuredTextResult(await runExecutable(DENO_EXECUTABLE, denoArguments, {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
    }));
  },
);


server.registerTool(
  "supabase_command",
  {
    description: "Exécute la version exacte du Supabase CLI épinglée dans package.json pour les migrations, types, fonctions Edge, diagnostics et opérations distantes autorisées.",
    inputSchema: z.object({
      arguments: z.array(z.string()).min(1),
      workingDirectory: z.string().default("."),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ arguments: supabaseArguments, workingDirectory, environment }) => {
    const cwd = await resolveExistingPath(workingDirectory);
    const cliPath = path.join(WORKSPACE_ROOT, "node_modules", "supabase", "dist", "supabase.js");
    return structuredTextResult(await runExecutable(process.execPath, [cliPath, ...supabaseArguments], {
      cwd,
      env: environment === undefined ? process.env : { ...process.env, ...environment },
    }));
  },
);

server.registerTool(
  "playwright_run",
  {
    description: "Exécute le Playwright installé dans le projet Namesia, avec les arguments et variables d'environnement fournis.",
    inputSchema: z.object({
      arguments: z.array(z.string()).default(["--version"]),
      environment: z.record(z.string(), z.string()).optional(),
    }),
  },
  async ({ arguments: playwrightArguments, environment }) => {
    const cliPath = path.join(WORKSPACE_ROOT, "node_modules", "@playwright", "test", "cli.js");
    return structuredTextResult(await runExecutable(process.execPath, [cliPath, ...playwrightArguments], {
      env: environment === undefined ? process.env : { ...process.env, ...environment },
    }));
  },
);

server.registerTool(
  "read_image",
  {
    description: "Retourne une capture ou image produite par les outils du projet sous forme d'image affichable dans ChatGPT.",
    inputSchema: z.object({
      path: z.string().min(1),
    }),
  },
  async ({ path: relativePath }) => {
    const targetPath = path.resolve(WORKSPACE_ROOT, relativePath);
    if (!isInsideWorkspace(targetPath)) throw new Error("L'image doit se trouver dans le dépôt Namesia.");
    const relative = path.relative(WORKSPACE_ROOT, targetPath);
    const artifactDirectory = relative.split(path.sep)[0]?.toLowerCase();
    if (!["test-results", "playwright-report", "artifacts", "screenshots"].includes(artifactDirectory)) {
      throw new Error("Les images doivent provenir de test-results, playwright-report, artifacts ou screenshots.");
    }
    const targetInfo = await lstat(targetPath);
    if (targetInfo.isSymbolicLink() || !targetInfo.isFile()) throw new Error("La cible doit être un fichier image ordinaire, sans lien symbolique.");
    const canonicalPath = await realpath(targetPath);
    if (!isInsideWorkspace(canonicalPath)) throw new Error("Le chemin réel de l'image sort du dépôt.");
    const extension = path.extname(canonicalPath).toLowerCase();
    const mimeType = ({ ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" })[extension];
    if (!mimeType) throw new Error("Format d'image non pris en charge.");
    const data = (await readFile(canonicalPath)).toString("base64");
    return { content: [{ type: "image", data, mimeType }] };
  },
);

server.registerTool(
  "search_files",
  {
    description: "Recherche un texte littéral dans les fichiers du dépôt.",
    inputSchema: z.object({
      query: z.string().min(1),
      path: z.string().default("."),
    }),
  },
  async ({ query, path: relativePath }) => {
    const directory = await resolveExistingPath(relativePath);
    const directoryInfo = await stat(directory);

    if (!directoryInfo.isDirectory()) {
      throw new Error("Le chemin de recherche n'est pas un dossier.");
    }

    const matches = [];
    let scannedFiles = 0;
    const needle = query.toLocaleLowerCase();

    async function walk(currentDirectory) {
      const entries = await readdir(currentDirectory, { withFileTypes: true });

      for (const entry of entries) {
        const absolutePath = path.join(currentDirectory, entry.name);
        const relative = path.relative(WORKSPACE_ROOT, absolutePath);

        if (isSensitivePath(relative) || entry.isSymbolicLink()) {
          continue;
        }

        if (entry.isDirectory()) {
          await walk(absolutePath);
          continue;
        }

        if (!entry.isFile()) continue;

        scannedFiles += 1;

        const content = await readFile(absolutePath, "utf8");

        if (content.includes("\0")) continue;

        const lines = content.split(/\r?\n/);

        for (let index = 0; index < lines.length; index += 1) {
          if (lines[index].toLocaleLowerCase().includes(needle)) {
            matches.push({
              path: relative.replaceAll(path.sep, "/"),
              line: index + 1,
              text: lines[index],
            });
          }
        }
      }
    }

    await walk(directory);

    return textResult({
      query,
      scannedFiles,
      count: matches.length,
      matches,
    });
  },
);

await registerFileEditingTools(server, {
  resolveWorkspacePath,
  resolveExistingPath,
  structuredTextResult,
  runExecutable,
  workspaceRoot: WORKSPACE_ROOT,
});
await registerToolManagerTools(server, {
  resolveWorkspacePath,
  resolveExistingPath,
  structuredTextResult,
  runExecutable,
  workspaceRoot: WORKSPACE_ROOT,
  toolsDirectory: path.join(SCRIPT_DIRECTORY, "namesia-mcp-tools"),
  reservedToolNames: [...BUILTIN_TOOL_NAMES],
});

const transport = new StdioServerTransport();
await server.connect(transport);
