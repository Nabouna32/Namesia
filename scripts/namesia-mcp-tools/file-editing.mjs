import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import * as z from "zod/v4";

const HISTORY_DIRECTORY = path.join(tmpdir(), "namesia-mcp-checkpoints");

function hashContent(content) {
  return createHash("sha256").update(content).digest("hex");
}

async function validateOrdinaryPath(target, workspaceRoot, allowMissing = true) {
  const relative = path.relative(workspaceRoot, target);
  const segments = path.dirname(relative).split(path.sep).filter(Boolean);
  let current = workspaceRoot;
  for (const segment of segments) {
    current = path.join(current, segment);
    const parentInfo = await lstat(current);
    if (parentInfo.isSymbolicLink() || !parentInfo.isDirectory()) throw new Error("Un dossier parent est invalide ou symbolique.");
  }
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink() || !info.isFile()) throw new Error("La cible doit être un fichier ordinaire, sans lien symbolique.");
  } catch (error) {
    if (error.code !== "ENOENT" || !allowMissing) throw error;
  }
}

function normalizeRelativePath(value) {
  return value.replaceAll(path.sep, "/");
}

async function readSnapshotFile(filePath) {
  try {
    const content = await readFile(filePath, "utf8");
    if (content.includes("\0")) throw new Error("Les checkpoints textuels ne prennent pas en charge les fichiers binaires.");
    return content;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function loadCheckpoint(id) {
  const filePath = path.join(HISTORY_DIRECTORY, `${id}.json`);
  const checkpoint = JSON.parse(await readFile(filePath, "utf8"));
  if (checkpoint.id !== id) throw new Error("Identifiant de checkpoint incohérent.");
  return { filePath, checkpoint };
}

async function saveCheckpoint(filePath, checkpoint) {
  await writeFile(filePath, JSON.stringify(checkpoint, null, 2), "utf8");
}

export async function registerTools(server, context) {
  const { resolveWorkspacePath, resolveExistingPath, structuredTextResult, runExecutable, getWorkspaceRoot } = context;
  await mkdir(HISTORY_DIRECTORY, { recursive: true });

  server.registerTool("read_file_range", {
    description: "Lit une plage de lignes d'un fichier texte du workspace actif, sans charger tout le fichier dans la réponse.",
    inputSchema: z.object({
      path: z.string().min(1),
      startLine: z.number().int().positive().default(1),
      endLine: z.number().int().positive().optional(),
    }),
  }, async ({ path: relativePath, startLine, endLine }) => {
    const target = resolveWorkspacePath(relativePath);
    await validateOrdinaryPath(target, getWorkspaceRoot(), false);
    const filePath = await realpath(target);
    const content = await readFile(filePath, "utf8");
    if (content.includes("\0")) throw new Error("Le fichier semble être binaire.");
    const lines = content.split(/\r?\n/);
    const finalLine = endLine === undefined ? lines.length : endLine;
    if (finalLine < startLine) throw new Error("endLine doit être supérieur ou égal à startLine.");
    return structuredTextResult({
      path: normalizeRelativePath(path.relative(getWorkspaceRoot(), filePath)),
      startLine,
      endLine: Math.min(finalLine, lines.length),
      totalLines: lines.length,
      content: lines.slice(startLine - 1, finalLine).join("\n"),
    });
  });

  server.registerTool("replace_in_file", {
    description: "Remplace un texte exact dans un fichier. Échoue si le nombre de correspondances ne correspond pas à expectedMatches.",
    inputSchema: z.object({
      path: z.string().min(1),
      search: z.string().min(1),
      replacement: z.string(),
      expectedMatches: z.number().int().positive().default(1),
    }),
  }, async ({ path: relativePath, search, replacement, expectedMatches }) => {
    const target = resolveWorkspacePath(relativePath);
    await validateOrdinaryPath(target, getWorkspaceRoot(), false);
    const filePath = await realpath(target);
    const original = await readFile(filePath, "utf8");
    if (original.includes("\0")) throw new Error("Le fichier semble être binaire.");
    const matches = original.split(search).length - 1;
    if (matches !== expectedMatches) {
      throw new Error(`Remplacement refusé : ${matches} correspondance(s), ${expectedMatches} attendue(s).`);
    }
    const updated = original.split(search).join(replacement);
    await writeFile(filePath, updated, "utf8");
    return structuredTextResult({
      path: normalizeRelativePath(path.relative(getWorkspaceRoot(), filePath)),
      replacements: matches,
      previousHash: hashContent(original),
      currentHash: hashContent(updated),
      size: Buffer.byteLength(updated, "utf8"),
    });
  });

  server.registerTool("apply_patch", {
    description: "Applique un patch unifié Git au workspace actif. Chaque chemin modifié est validé ; git apply --check vérifie le patch avant application.",
    inputSchema: z.object({ patch: z.string().min(1) }),
  }, async ({ patch }) => {
    const changedPaths = new Set();
    for (const line of patch.split(/\r?\n/)) {
      if (!line.startsWith("+++ ") && !line.startsWith("--- ")) continue;
      const value = line.slice(4).split("\t", 1)[0];
      if (value === "/dev/null") continue;
      const relative = value.replace(/^[ab]\//, "");
      const target = resolveWorkspacePath(relative);
      await validateOrdinaryPath(target, getWorkspaceRoot(), true);
      changedPaths.add(relative);
    }
    if (changedPaths.size === 0) throw new Error("Le patch ne contient aucun chemin de fichier reconnu.");
    const temporaryPath = path.join(tmpdir(), `namesia-mcp-patch-${randomUUID()}.patch`);
    await writeFile(temporaryPath, patch, "utf8");
    try {
      const validation = await runExecutable("git.exe", ["apply", "--check", "--", temporaryPath], { cwd: getWorkspaceRoot() });
      if (validation.exitCode !== 0) {
        const details = validation.stderr.length > 0 ? validation.stderr : validation.stdout;
        throw new Error(`Le patch ne s'applique pas proprement : ${details}`);
      }
      const result = await runExecutable("git.exe", ["apply", "--", temporaryPath], { cwd: getWorkspaceRoot() });
      if (result.exitCode !== 0) {
        const details = result.stderr.length > 0 ? result.stderr : result.stdout;
        throw new Error(`Échec d'application du patch : ${details}`);
      }
      return structuredTextResult({ applied: true, files: [...changedPaths], output: result.stdout });
    } finally {
      await rm(temporaryPath, { force: true });
    }
  });

  server.registerTool("checkpoint_create", {
    description: "Crée un checkpoint persistant de fichiers avant une modification. Les contenus sont stockés hors du dépôt.",
    inputSchema: z.object({
      paths: z.array(z.string().min(1)).min(1),
      label: z.string().default("Checkpoint"),
    }),
  }, async ({ paths, label }) => {
    const entries = [];
    for (const relativePath of paths) {
      const target = resolveWorkspacePath(relativePath);
      await validateOrdinaryPath(target, getWorkspaceRoot(), true);
      const parentRelative = path.relative(getWorkspaceRoot(), path.dirname(target));
      const parent = await resolveExistingPath(parentRelative.length === 0 ? "." : parentRelative);
      const parentInfo = await stat(parent);
      if (!parentInfo.isDirectory()) throw new Error(`Le dossier parent est invalide pour ${relativePath}.`);
      const current = await readSnapshotFile(target);
      entries.push({
        path: normalizeRelativePath(path.relative(getWorkspaceRoot(), target)),
        existed: current !== null,
        before: current,
        beforeHash: current === null ? null : hashContent(current),
        after: null,
        afterHash: null,
      });
    }
    const id = randomUUID();
    const checkpoint = { id, label, workspaceRoot: getWorkspaceRoot(), createdAt: new Date().toISOString(), sealedAt: null, entries };
    const filePath = path.join(HISTORY_DIRECTORY, `${id}.json`);
    await saveCheckpoint(filePath, checkpoint);
    return structuredTextResult({ id, label, files: entries.map((entry) => entry.path), status: "open", storage: HISTORY_DIRECTORY });
  });

  server.registerTool("checkpoint_seal", {
    description: "Enregistre l'état après modification d'un checkpoint et prépare sa restauration/réapplication vérifiée.",
    inputSchema: z.object({ id: z.string().uuid() }),
  }, async ({ id }) => {
    const { filePath, checkpoint } = await loadCheckpoint(id);
    if (checkpoint.sealedAt !== null) throw new Error("Ce checkpoint est déjà scellé.");
    for (const entry of checkpoint.entries) {
      const target = resolveWorkspacePath(entry.path);
      await validateOrdinaryPath(target, getWorkspaceRoot(), true);
      const current = await readSnapshotFile(target);
      entry.after = current;
      entry.afterHash = current === null ? null : hashContent(current);
    }
    checkpoint.sealedAt = new Date().toISOString();
    await saveCheckpoint(filePath, checkpoint);
    return structuredTextResult({
      id,
      sealedAt: checkpoint.sealedAt,
      files: checkpoint.entries.map((entry) => ({ path: entry.path, beforeHash: entry.beforeHash, afterHash: entry.afterHash })),
    });
  });

  async function restoreCheckpoint(id, direction) {
    const { checkpoint } = await loadCheckpoint(id);
    if (checkpoint.workspaceRoot !== getWorkspaceRoot()) throw new Error("Ce checkpoint appartient à un autre projet ; sélectionne son projet d’origine avant restauration.");
    if (checkpoint.sealedAt === null) throw new Error("Le checkpoint doit être scellé avant restauration.");
    const sourceKey = direction === "undo" ? "after" : "before";
    const sourceHashKey = direction === "undo" ? "afterHash" : "beforeHash";
    const targetKey = direction === "undo" ? "before" : "after";
    const targetHashKey = direction === "undo" ? "beforeHash" : "afterHash";
    const currentEntries = [];

    for (const entry of checkpoint.entries) {
      const target = resolveWorkspacePath(entry.path);
      const current = await readSnapshotFile(target);
      const currentHash = current === null ? null : hashContent(current);
      if (currentHash !== entry[sourceHashKey]) {
        throw new Error(`Restauration refusée pour ${entry.path} : le fichier a changé depuis le dernier état connu.`);
      }
      currentEntries.push({ entry, target });
    }

    for (const { entry, target } of currentEntries) {
      const content = entry[targetKey];
      if (content === null) await rm(target, { force: true });
      else await writeFile(target, content, "utf8");
    }

    return {
      id,
      direction,
      restored: currentEntries.map(({ entry }) => ({ path: entry.path, restoredHash: entry[targetHashKey] })),
    };
  }

  server.registerTool("checkpoint_restore", {
    description: "Annule les modifications d'un checkpoint scellé. Refuse si un fichier a changé depuis le dernier état connu.",
    inputSchema: z.object({ id: z.string().uuid() }),
  }, async ({ id }) => structuredTextResult(await restoreCheckpoint(id, "undo")));

  server.registerTool("checkpoint_redo", {
    description: "Rétablit les modifications d'un checkpoint précédemment restauré, avec vérification des empreintes.",
    inputSchema: z.object({ id: z.string().uuid() }),
  }, async ({ id }) => structuredTextResult(await restoreCheckpoint(id, "redo")));

  server.registerTool("checkpoint_list", {
    description: "Liste les checkpoints persistants disponibles.",
    inputSchema: z.object({}),
  }, async () => {
    const entries = await readdir(HISTORY_DIRECTORY, { withFileTypes: true });
    const checkpoints = [];
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const checkpoint = JSON.parse(await readFile(path.join(HISTORY_DIRECTORY, entry.name), "utf8"));
      checkpoints.push({
        id: checkpoint.id,
        label: checkpoint.label,
        createdAt: checkpoint.createdAt,
        sealedAt: checkpoint.sealedAt,
        files: checkpoint.entries.map((item) => item.path),
      });
    }
    return structuredTextResult(checkpoints);
  });
}
