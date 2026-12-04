import { randomUUID } from "node:crypto";
import { lstat, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";

const CORE_MODULES = new Set(["tool-manager.mjs", "workspaces.mjs"]);
const BUILT_IN_MODULES = new Map([
  ["editing", "file-editing.mjs"],
  ["browser", "browser.mjs"],
  ["diagnostics", "diagnostics.mjs"],
]);
const PROTECTED_MODULES = new Set([...CORE_MODULES, ...BUILT_IN_MODULES.values()]);
const BUILT_IN_TOOL_NAMES = {
  "file-editing.mjs": ["read_file_range", "replace_in_file", "apply_patch", "checkpoint_create", "checkpoint_seal", "checkpoint_restore", "checkpoint_redo", "checkpoint_list"],
  "tool-manager.mjs": ["tool_pack", "tool_create", "tool_update", "tool_reload", "tool_remove", "tool_list"],
  "workspaces.mjs": ["workspace_list", "workspace_add", "workspace_select", "workspace_remove"],
  "browser.mjs": ["browser_list_devices", "browser_open", "browser_navigate", "browser_new_tab", "browser_list_tabs", "browser_select_tab", "browser_click", "browser_fill", "browser_select", "browser_press", "browser_hover", "browser_wait", "browser_evaluate", "browser_snapshot", "browser_screenshot", "browser_console", "browser_network", "browser_reload", "browser_back", "browser_forward", "browser_set_viewport", "browser_upload", "browser_downloads", "browser_accessibility_audit", "browser_performance", "browser_close"],
  "diagnostics.mjs": ["run_diagnostic"],
};

export async function registerTools(server, context) {
  const { structuredTextResult, toolsDirectory, reservedToolNames } = context;
  const modules = new Map();
  const builtInToolNames = new Set(Object.values(BUILT_IN_TOOL_NAMES).flat());
  const knownToolNames = new Set([...reservedToolNames, ...BUILT_IN_TOOL_NAMES["tool-manager.mjs"]]);
  const reservedToolNamesSet = new Set([...knownToolNames, ...builtInToolNames]);

  async function importModule(filePath) {
    return await import(`${pathToFileURL(filePath).href}?revision=${randomUUID()}`);
  }

  async function captureRegistration(targetServer, register) {
    const handles = [];
    const original = targetServer.registerTool.bind(targetServer);
    targetServer.registerTool = (...args) => {
      const handle = original(...args);
      handles.push({ name: args[0], handle });
      return handle;
    };
    try {
      await register();
    } catch (error) {
      for (const item of handles.reverse()) item.handle.remove();
      throw error;
    } finally {
      targetServer.registerTool = original;
    }
    return handles;
  }

  async function validateModule(filePath) {
    const module = await importModule(filePath);
    if (typeof module.registerTools !== "function") {
      throw new Error("Le module doit exporter une fonction registerTools(server, context).");
    }
    const sandbox = new McpServer({ name: "namesia-module-validation", version: "1.0.0" });
    const handles = await captureRegistration(sandbox, () => module.registerTools(sandbox, context));
    if (handles.length === 0) throw new Error("Le module n'a enregistré aucun outil.");
    const names = handles.map((item) => item.name);
    if (new Set(names).size !== names.length) throw new Error("Le module déclare plusieurs fois le même nom d'outil.");
    return { module, names };
  }

  async function activateModule(moduleName, filePath, notify = true) {
    const { module, names } = await validateModule(filePath);
    const allowedBuiltInNames = new Set(BUILT_IN_TOOL_NAMES[path.basename(filePath)] ?? []);
    for (const name of names) {
      if (knownToolNames.has(name) || (reservedToolNamesSet.has(name) && !allowedBuiltInNames.has(name))) {
        throw new Error('Le nom d’outil ' + name + ' est déjà utilisé.');
      }
    }
    const liveHandles = await captureRegistration(server, () => module.registerTools(server, context));
    const toolNames = liveHandles.map((item) => item.name);
    for (const name of toolNames) knownToolNames.add(name);
    modules.set(moduleName, { filePath, handles: liveHandles, toolNames });
    if (notify) await server.sendToolListChanged();
    return modules.get(moduleName);
  }

  async function removeActiveModule(moduleName) {
    const active = modules.get(moduleName);
    if (!active) return;
    for (const item of active.handles) item.handle.remove();
    for (const name of active.toolNames) knownToolNames.delete(name);
    modules.delete(moduleName);
  }

  function modulePath(moduleName) {
    if (!/^[a-z][a-z0-9-]*$/.test(moduleName)) {
      throw new Error("Le nom du module doit être en kebab-case ASCII, sans chemin.");
    }
    return path.join(toolsDirectory, `${moduleName}.mjs`);
  }

  async function ensureOrdinaryModuleFile(filePath, allowMissing) {
    try {
      const info = await lstat(filePath);
      if (info.isSymbolicLink() || !info.isFile()) throw new Error("Le module doit être un fichier ordinaire, sans lien symbolique.");
    } catch (error) {
      if (error.code !== "ENOENT" || !allowMissing) throw error;
    }
  }

  async function replaceModule(moduleName, source, createOnly) {
    const filePath = modulePath(moduleName);
    await ensureOrdinaryModuleFile(filePath, createOnly);
    if (PROTECTED_MODULES.has(path.basename(filePath))) throw new Error("Un module intégré ne peut pas être remplacé par cet outil.");
    const existing = await readFile(filePath, "utf8").catch((error) => {
      if (error.code === "ENOENT" && createOnly) return null;
      throw error;
    });
    if (createOnly && existing !== null) throw new Error("Ce module existe déjà.");
    if (!createOnly && existing === null) throw new Error("Ce module n'existe pas.");
    const stagingPath = path.join(toolsDirectory, `.${moduleName}.${randomUUID()}.mjs`);
    await writeFile(stagingPath, source, "utf8");
    try {
      const staged = await validateModule(stagingPath);
      for (const name of staged.names) {
        if ((knownToolNames.has(name) || reservedToolNamesSet.has(name)) && !modules.get(moduleName)?.toolNames.includes(name)) {
          throw new Error(`Le nom d'outil ${name} est déjà utilisé.`);
        }
      }
      await rm(stagingPath, { force: true });
      if (existing !== null) await removeActiveModule(moduleName);
      await writeFile(filePath, source, "utf8");
      try {
        const active = await activateModule(moduleName, filePath);
        return { module: moduleName, tools: active.toolNames, created: existing === null, updated: existing !== null };
      } catch (error) {
        await rm(filePath, { force: true });
        if (existing !== null) {
          await writeFile(filePath, existing, "utf8");
          await activateModule(moduleName, filePath);
        }
        throw error;
      }
    } catch (error) {
      await rm(stagingPath, { force: true });
      throw error;
    }
  }

  async function reloadModule(moduleName) {
    const filePath = modulePath(moduleName);
    if (PROTECTED_MODULES.has(path.basename(filePath))) throw new Error("Un module intégré ne peut pas être rechargé par cet outil.");
    await ensureOrdinaryModuleFile(filePath, false);
    const { names } = await validateModule(filePath);
    for (const name of names) {
      if ((knownToolNames.has(name) || reservedToolNamesSet.has(name)) && !modules.get(moduleName)?.toolNames.includes(name)) {
        throw new Error(`Le nom d'outil ${name} est déjà utilisé.`);
      }
    }
    const previous = modules.get(moduleName);
    await removeActiveModule(moduleName);
    try {
      const active = await activateModule(moduleName, filePath);
      return { module: moduleName, tools: active.toolNames, reloaded: true };
    } catch (error) {
      if (previous) await activateModule(moduleName, filePath);
      throw error;
    }
  }

  server.registerTool("tool_pack", {
    description: "Liste ou active les packs `editing`, `browser` et `diagnostics`. Active le pack nécessaire avant d'appeler ses outils ; ils restent chargés jusqu'au redémarrage du serveur et le client reçoit une notification.",
    inputSchema: z.discriminatedUnion("action", [
      z.object({ action: z.literal("list") }),
      z.object({ action: z.literal("enable"), pack: z.enum(["editing", "browser", "diagnostics"]) }),
    ]),
  }, async ({ action, pack }) => {
    const packs = [...BUILT_IN_MODULES].map(([name, filename]) => ({
      name,
      active: modules.has(name),
      tools: BUILT_IN_TOOL_NAMES[filename],
    }));
    if (action === "list") return structuredTextResult({ packs });
    const filename = BUILT_IN_MODULES.get(pack);
    if (modules.has(pack)) {
      return structuredTextResult({ pack, active: true, loaded: false, tools: modules.get(pack).toolNames });
    }
    const active = await activateModule(pack, path.join(toolsDirectory, filename));
    return structuredTextResult({ pack, active: true, loaded: true, tools: active.toolNames });
  });

  server.registerTool("tool_create", {
    description: "Crée un module MCP JavaScript local, le valide dans un serveur de test puis active ses outils dans la session courante.",
    inputSchema: z.object({ module: z.string().min(1), source: z.string().min(1) }),
  }, async ({ module, source }) => structuredTextResult(await replaceModule(module, source, true)));

  server.registerTool("tool_update", {
    description: "Remplace le code d'un module MCP local après validation isolée, puis met à jour ses outils actifs.",
    inputSchema: z.object({ module: z.string().min(1), source: z.string().min(1) }),
  }, async ({ module, source }) => structuredTextResult(await replaceModule(module, source, false)));

  server.registerTool("tool_reload", {
    description: "Recharge un module MCP depuis son fichier local et notifie le client du changement d'inventaire.",
    inputSchema: z.object({ module: z.string().min(1) }),
  }, async ({ module }) => structuredTextResult(await reloadModule(module)));

  server.registerTool("tool_remove", {
    description: "Désactive les outils d'un module MCP et supprime son fichier source local.",
    inputSchema: z.object({ module: z.string().min(1) }),
  }, async ({ module }) => {
    const filePath = modulePath(module);
    if (PROTECTED_MODULES.has(path.basename(filePath))) throw new Error("Un module intégré ne peut pas être supprimé.");
    await ensureOrdinaryModuleFile(filePath, false);
    await removeActiveModule(module);
    await rm(filePath, { force: false });
    await server.sendToolListChanged();
    return structuredTextResult({ module, removed: true });
  });

  server.registerTool("tool_list", {
    description: "Liste les modules MCP locaux, leurs outils actifs et les fichiers disponibles.",
    inputSchema: z.object({}),
  }, async () => {
    const entries = await readdir(toolsDirectory, { withFileTypes: true });
    const available = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mjs")).map((entry) => entry.name).sort();
    return structuredTextResult({
      directory: toolsDirectory,
      modules: available.map((filename) => {
        const moduleName = filename.slice(0, -4);
        const packName = [...BUILT_IN_MODULES].find(([, builtInFilename]) => builtInFilename === filename)?.[0] ?? moduleName;
        const active = modules.get(packName);
        let toolNames = BUILT_IN_TOOL_NAMES[filename];
        if (active !== undefined) toolNames = active.toolNames;
        if (toolNames === undefined) toolNames = [];
        return {
          module: moduleName,
          builtIn: PROTECTED_MODULES.has(filename),
          active: active !== undefined || CORE_MODULES.has(filename),
          tools: toolNames,
        };
      }),
    });
  });

  const entries = await readdir(toolsDirectory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".mjs") || PROTECTED_MODULES.has(entry.name)) continue;
    const moduleName = entry.name.slice(0, -4);
    await activateModule(moduleName, path.join(toolsDirectory, entry.name), false);
  }
}
