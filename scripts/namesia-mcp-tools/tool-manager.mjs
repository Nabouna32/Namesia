import { randomUUID } from "node:crypto";
import { lstat, readFile, readdir, rm, writeFile } from "node:fs/promises";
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
const PROTECTED_MODULES = new Set([
  ...CORE_MODULES,
  ...BUILT_IN_MODULES.values(),
  ...[...BUILT_IN_MODULES.keys()].map((name) => name + ".mjs"),
]);
const BUILT_IN_TOOL_NAMES = {
  "file-editing.mjs": ["read_file_range", "replace_in_file", "apply_patch", "checkpoint_create", "checkpoint_seal", "checkpoint_restore", "checkpoint_redo", "checkpoint_list"],
  "tool-manager.mjs": ["tool_catalog", "tool_invoke", "tool_create", "tool_update", "tool_reload", "tool_remove"],
  "workspaces.mjs": ["workspace_list", "workspace_add", "workspace_select", "workspace_remove"],
  "browser.mjs": ["browser_list_devices", "browser_open", "browser_navigate", "browser_new_tab", "browser_list_tabs", "browser_select_tab", "browser_click", "browser_fill", "browser_select", "browser_press", "browser_hover", "browser_wait", "browser_evaluate", "browser_snapshot", "browser_screenshot", "browser_console", "browser_network", "browser_reload", "browser_back", "browser_forward", "browser_set_viewport", "browser_upload", "browser_downloads", "browser_accessibility_audit", "browser_performance", "browser_close"],
  "diagnostics.mjs": ["run_diagnostic"],
};
const MANAGER_TOOL_NAMES = BUILT_IN_TOOL_NAMES["tool-manager.mjs"];

export async function registerTools(server, context) {
  const { structuredTextResult, toolsDirectory, reservedToolNames } = context;
  const modules = new Map();
  const knownToolNames = new Set([...reservedToolNames, ...MANAGER_TOOL_NAMES]);
  const reservedToolNamesSet = new Set([...knownToolNames, ...Object.values(BUILT_IN_TOOL_NAMES).flat()]);

  async function importModule(filePath) {
    return await import(pathToFileURL(filePath).href + "?revision=" + randomUUID());
  }

  async function captureRegistration(targetServer, register) {
    const registrations = [];
    const original = targetServer.registerTool.bind(targetServer);
    targetServer.registerTool = (...args) => {
      const handle = original(...args);
      registrations.push({
        name: args[0],
        config: args[1],
        handler: args[2],
        handle,
      });
      return handle;
    };
    try {
      await register();
    } catch (error) {
      for (const item of registrations.reverse()) item.handle.remove();
      throw error;
    } finally {
      targetServer.registerTool = original;
    }
    return registrations;
  }

  async function validateModule(filePath) {
    const module = await importModule(filePath);
    if (typeof module.registerTools !== "function") {
      throw new Error("Le module doit exporter une fonction registerTools(server, context).");
    }
    const sandbox = new McpServer({ name: "namesia-module-validation", version: "1.0.0" });
    const registrations = await captureRegistration(sandbox, () => module.registerTools(sandbox, context));
    if (registrations.length === 0) throw new Error("Le module n'a enregistré aucun outil.");

    const tools = registrations.map(({ name, config, handler }) => {
      if (typeof handler !== "function") throw new Error("Chaque outil du module doit avoir un gestionnaire.");
      if (typeof config?.inputSchema?.parse !== "function") {
        throw new Error("Chaque outil du module doit déclarer un schéma Zod exploitable.");
      }
      return { name, config, handler };
    });
    const names = tools.map((tool) => tool.name);
    if (new Set(names).size !== names.length) throw new Error("Le module déclare plusieurs fois le même nom d'outil.");
    return { module, tools };
  }

  function assertToolNamesAvailable(moduleName, filePath, tools) {
    const ownNames = new Set(modules.get(moduleName)?.toolNames ?? []);
    const allowedBuiltInNames = new Set(BUILT_IN_TOOL_NAMES[path.basename(filePath)] ?? []);
    for (const tool of tools) {
      if (
        (knownToolNames.has(tool.name) || reservedToolNamesSet.has(tool.name)) &&
        !ownNames.has(tool.name) &&
        !allowedBuiltInNames.has(tool.name)
      ) {
        throw new Error("Le nom d'outil " + tool.name + " est déjà utilisé.");
      }
    }
  }

  function storeModule(moduleName, filePath, validated) {
    assertToolNamesAvailable(moduleName, filePath, validated.tools);
    const toolNames = validated.tools.map((tool) => tool.name);
    for (const name of toolNames) knownToolNames.add(name);
    const active = {
      filePath,
      module: validated.module,
      tools: validated.tools,
      toolNames,
    };
    modules.set(moduleName, active);
    return active;
  }

  async function loadModule(moduleName, filePath) {
    const existing = modules.get(moduleName);
    if (existing !== undefined) return existing;
    await ensureOrdinaryModuleFile(filePath, false);
    return storeModule(moduleName, filePath, await validateModule(filePath));
  }

  function removeActiveModule(moduleName) {
    const active = modules.get(moduleName);
    if (active === undefined) return;
    for (const name of active.toolNames) knownToolNames.delete(name);
    modules.delete(moduleName);
  }

  function modulePath(moduleName) {
    if (!/^[a-z][a-z0-9-]*$/.test(moduleName)) {
      throw new Error("Le nom du module doit être en kebab-case ASCII, sans chemin.");
    }
    if (BUILT_IN_MODULES.has(moduleName) || PROTECTED_MODULES.has(moduleName + ".mjs")) {
      throw new Error("Ce nom est réservé à un module intégré.");
    }
    return path.join(toolsDirectory, moduleName + ".mjs");
  }

  function resolveModuleFile(moduleName) {
    const builtInFilename = BUILT_IN_MODULES.get(moduleName);
    if (builtInFilename !== undefined) return path.join(toolsDirectory, builtInFilename);
    return modulePath(moduleName);
  }

  async function ensureOrdinaryModuleFile(filePath, allowMissing) {
    try {
      const info = await lstat(filePath);
      if (info.isSymbolicLink() || !info.isFile()) {
        throw new Error("Le module doit être un fichier ordinaire, sans lien symbolique.");
      }
    } catch (error) {
      if (error.code !== "ENOENT" || !allowMissing) throw error;
    }
  }

  async function replaceModule(moduleName, source, createOnly) {
    const filePath = modulePath(moduleName);
    await ensureOrdinaryModuleFile(filePath, createOnly);
    if (PROTECTED_MODULES.has(path.basename(filePath))) {
      throw new Error("Un module intégré ne peut pas être remplacé par cet outil.");
    }
    const existing = await readFile(filePath, "utf8").catch((error) => {
      if (error.code === "ENOENT" && createOnly) return null;
      throw error;
    });
    if (createOnly && existing !== null) throw new Error("Ce module existe déjà.");
    if (!createOnly && existing === null) throw new Error("Ce module n'existe pas.");

    const stagingPath = path.join(toolsDirectory, "." + moduleName + "." + randomUUID() + ".mjs");
    await writeFile(stagingPath, source, "utf8");
    try {
      const staged = await validateModule(stagingPath);
      assertToolNamesAvailable(moduleName, filePath, staged.tools);
      await rm(stagingPath, { force: true });
      if (existing !== null) removeActiveModule(moduleName);
      await writeFile(filePath, source, "utf8");
      try {
        const active = await loadModule(moduleName, filePath);
        return { module: moduleName, tools: active.toolNames, created: existing === null, updated: existing !== null };
      } catch (error) {
        await rm(filePath, { force: true });
        if (existing !== null) {
          await writeFile(filePath, existing, "utf8");
          await loadModule(moduleName, filePath);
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
    await ensureOrdinaryModuleFile(filePath, false);
    const previous = modules.get(moduleName);
    const validated = await validateModule(filePath);
    assertToolNamesAvailable(moduleName, filePath, validated.tools);
    removeActiveModule(moduleName);
    try {
      const active = storeModule(moduleName, filePath, validated);
      return { module: moduleName, tools: active.toolNames, reloaded: true };
    } catch (error) {
      if (previous !== undefined) {
        modules.set(moduleName, previous);
        for (const name of previous.toolNames) knownToolNames.add(name);
      }
      throw error;
    }
  }

  async function listModules() {
    const entries = await readdir(toolsDirectory, { withFileTypes: true });
    const available = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".mjs")).map((entry) => entry.name).sort();
    const builtInFiles = new Set(BUILT_IN_MODULES.values());
    return available.filter((filename) => builtInFiles.has(filename) || !PROTECTED_MODULES.has(filename)).map((filename) => {
      const builtInEntry = [...BUILT_IN_MODULES].find(([, builtInFilename]) => builtInFilename === filename);
      const moduleName = builtInEntry?.[0] ?? filename.slice(0, -4);
      const active = modules.get(moduleName);
      return {
        module: moduleName,
        builtIn: PROTECTED_MODULES.has(filename),
        active: active !== undefined,
        tools: active?.toolNames ?? BUILT_IN_TOOL_NAMES[filename] ?? [],
      };
    });
  }

  server.registerTool("tool_catalog", {
    description: "Liste les modules disponibles. Avec module, retourne les outils et leurs descriptions ; avec module et tool, retourne le schéma exact à utiliser avec tool_invoke.",
    inputSchema: z.object({
      module: z.string().min(1).optional(),
      tool: z.string().min(1).optional(),
    }),
  }, async ({ module, tool }) => {
    if (module === undefined) {
      if (tool !== undefined) throw new Error("Le module doit être indiqué pour décrire un outil.");
      return structuredTextResult({ modules: await listModules() });
    }

    const filePath = resolveModuleFile(module);
    const active = await loadModule(module, filePath);
    if (tool === undefined) {
      return structuredTextResult({
        module,
        tools: active.tools.map((definition) => ({
          name: definition.name,
          description: definition.config.description,
        })),
      });
    }

    const definition = active.tools.find((candidate) => candidate.name === tool);
    if (definition === undefined) throw new Error("L'outil " + tool + " n'existe pas dans le module " + module + ".");
    return structuredTextResult({
      module,
      name: definition.name,
      description: definition.config.description,
      inputSchema: z.toJSONSchema(definition.config.inputSchema),
    });
  });

  server.registerTool("tool_invoke", {
    description: "Exécute un outil avancé d'un module. Consulte d'abord tool_catalog pour obtenir le nom exact et le schéma, puis transmets les arguments correspondants.",
    inputSchema: z.object({
      module: z.string().min(1),
      tool: z.string().min(1),
      arguments: z.record(z.string(), z.unknown()).default({}),
    }),
  }, async ({ module, tool, arguments: toolArguments }, extra) => {
    const active = await loadModule(module, resolveModuleFile(module));
    const definition = active.tools.find((candidate) => candidate.name === tool);
    if (definition === undefined) throw new Error("L'outil " + tool + " n'existe pas dans le module " + module + ".");
    const parsedArguments = definition.config.inputSchema.parse(toolArguments);
    return await definition.handler(parsedArguments, extra);
  });

  server.registerTool("tool_create", {
    description: "Crée un module MCP JavaScript local, le valide dans un serveur de test puis le rend disponible via tool_catalog et tool_invoke.",
    inputSchema: z.object({ module: z.string().min(1), source: z.string().min(1) }),
  }, async ({ module, source }) => structuredTextResult(await replaceModule(module, source, true)));

  server.registerTool("tool_update", {
    description: "Remplace le code d'un module MCP local après validation isolée, puis actualise ses outils dans le catalogue.",
    inputSchema: z.object({ module: z.string().min(1), source: z.string().min(1) }),
  }, async ({ module, source }) => structuredTextResult(await replaceModule(module, source, false)));

  server.registerTool("tool_reload", {
    description: "Recharge les définitions et gestionnaires d'un module MCP depuis son fichier local.",
    inputSchema: z.object({ module: z.string().min(1) }),
  }, async ({ module }) => structuredTextResult(await reloadModule(module)));

  server.registerTool("tool_remove", {
    description: "Retire un module MCP personnalisé du catalogue et supprime son fichier source local.",
    inputSchema: z.object({ module: z.string().min(1) }),
  }, async ({ module }) => {
    const filePath = modulePath(module);
    await ensureOrdinaryModuleFile(filePath, false);
    removeActiveModule(module);
    await rm(filePath, { force: false });
    return structuredTextResult({ module, removed: true });
  });

  const entries = await readdir(toolsDirectory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".mjs") || PROTECTED_MODULES.has(entry.name)) continue;
    const moduleName = entry.name.slice(0, -4);
    await loadModule(moduleName, path.join(toolsDirectory, entry.name));
  }
}
