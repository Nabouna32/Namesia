import { randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import * as z from "zod/v4";

function validateName(value) {
  if (!/^[a-z][a-z0-9-]{1,39}$/.test(value)) {
    throw new Error("Le nom du projet doit contenir 2 à 40 caractères en kebab-case ASCII.");
  }
  return value;
}

export async function registerTools(server, context) {
  const { initialWorkspaceRoot, getWorkspaceRoot, setWorkspaceRoot } = context;
  const configDirectory = process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA, "Namesia")
    : path.join(process.env.HOME, ".config", "Namesia");
  const configPath = path.join(configDirectory, "mcp-workspaces.json");
  await mkdir(configDirectory, { recursive: true });

  let registry;
  try {
    registry = JSON.parse(await readFile(configPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    registry = {
      version: 1,
      active: "namesia",
      workspaces: [{ name: "namesia", path: initialWorkspaceRoot }],
    };
    await persist();
  }

  if (registry.version !== 1 || !Array.isArray(registry.workspaces) || typeof registry.active !== "string") {
    throw new Error("Le registre des projets MCP est invalide : version ou structure non prise en charge.");
  }

  for (const workspace of registry.workspaces) {
    validateName(workspace.name);
    const canonicalPath = await realpath(workspace.path);
    const info = await stat(canonicalPath);
    if (!info.isDirectory()) throw new Error("Le projet enregistré n'est pas un dossier : " + workspace.name);
    workspace.path = canonicalPath;
  }

  const active = registry.workspaces.find((workspace) => workspace.name === registry.active);
  if (!active) throw new Error("Le projet actif du registre MCP n'existe pas : " + registry.active);
  setWorkspaceRoot(active.path);

  async function persist() {
    const temporaryPath = path.join(configDirectory, "mcp-workspaces." + randomUUID() + ".tmp");
    await writeFile(temporaryPath, JSON.stringify(registry, null, 2) + "\n", "utf8");
    await rename(temporaryPath, configPath);
  }

  server.registerTool("workspace_list", {
    description: "Liste les projets Windows explicitement enregistrés dans le MCP et indique le projet actif.",
    inputSchema: z.object({}),
  }, async () => context.structuredTextResult({
    active: registry.active,
    workspaces: registry.workspaces.map((workspace) => ({
      name: workspace.name,
      path: workspace.path,
      active: workspace.name === registry.active,
    })),
  }));

  server.registerTool("workspace_add", {
    description: "Ajoute un projet local existant au registre autorisé du MCP. Le chemin doit être absolu ; aucune exploration hors projets enregistrés n'est implicite.",
    inputSchema: z.object({
      name: z.string().min(2).max(40),
      path: z.string().min(1),
    }),
  }, async ({ name, path: requestedPath }) => {
    validateName(name);
    if (registry.workspaces.some((workspace) => workspace.name === name)) {
      throw new Error("Un projet porte déjà ce nom : " + name);
    }
    if (!path.isAbsolute(requestedPath)) throw new Error("Le chemin du projet doit être absolu.");
    const canonicalPath = await realpath(requestedPath);
    const info = await stat(canonicalPath);
    if (!info.isDirectory()) throw new Error("Le chemin du projet n'est pas un dossier.");
    if (registry.workspaces.some((workspace) => workspace.path.toLowerCase() === canonicalPath.toLowerCase())) {
      throw new Error("Ce dossier est déjà enregistré sous un autre nom.");
    }
    registry.workspaces.push({ name, path: canonicalPath });
    await persist();
    return context.structuredTextResult({ added: name, path: canonicalPath, count: registry.workspaces.length });
  });

  server.registerTool("workspace_select", {
    description: "Sélectionne le projet actif. Les outils fichiers, Git, commandes et diagnostics travaillent ensuite dans ce projet.",
    inputSchema: z.object({ name: z.string().min(2).max(40) }),
  }, async ({ name }) => {
    const workspace = registry.workspaces.find((item) => item.name === name);
    if (!workspace) throw new Error("Projet inconnu. Consulte workspace_list pour connaître les projets enregistrés.");
    setWorkspaceRoot(workspace.path);
    registry.active = workspace.name;
    await persist();
    return context.structuredTextResult({ active: workspace.name, path: workspace.path });
  });

  server.registerTool("workspace_remove", {
    description: "Retire un projet du registre MCP sans supprimer ses fichiers. Le projet actif doit d'abord être remplacé.",
    inputSchema: z.object({ name: z.string().min(2).max(40) }),
  }, async ({ name }) => {
    if (name === "namesia") throw new Error("Le projet Namesia est conservé comme espace de travail de référence.");
    if (name === registry.active) throw new Error("Impossible de retirer le projet actif. Sélectionne d'abord un autre projet.");
    const index = registry.workspaces.findIndex((workspace) => workspace.name === name);
    if (index < 0) throw new Error("Projet inconnu.");
    const [removed] = registry.workspaces.splice(index, 1);
    await persist();
    return context.structuredTextResult({ removed: removed.name, path: removed.path, filesDeleted: false });
  });

  return { getWorkspaceRoot };
}
