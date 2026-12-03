import { strFromU8, unzipSync } from "fflate";
import {
  buildGitHubApiUrl,
  redactSensitiveText,
  truncateText
} from "./core";
import { githubApiRequest, getMcpAuditActor, namesiaRepositoryPath } from "./github";
import { createMcpAuditRecord, logMcpAuditRecord } from "./audit";

interface WorkflowRunSummary {
  id: number;
  name?: string;
  display_title?: string;
  html_url: string;
  status: string;
  conclusion: string | null;
  run_number: number;
  head_branch: string;
  created_at: string;
  updated_at: string;
}

interface ArtifactMetadata {
  id: number;
  name: string;
  size_in_bytes: number;
  expired: boolean;
  expires_at?: string;
}

interface ArtifactListResponse {
  total_count?: number;
  artifacts?: ArtifactMetadata[];
}

export type McpArtifactContentBlock =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mimeType: string };

const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 60 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getWorkflowRuns(value: unknown): WorkflowRunSummary[] {
  if (!isRecord(value) || !Array.isArray(value.workflow_runs)) return [];
  return value.workflow_runs.filter((run): run is WorkflowRunSummary =>
    isRecord(run) &&
    typeof run.id === "number" &&
    typeof run.html_url === "string" &&
    typeof run.status === "string" &&
    typeof run.run_number === "number" &&
    typeof run.head_branch === "string" &&
    typeof run.created_at === "string" &&
    typeof run.updated_at === "string"
  );
}

function requestHeaders(env: Env): Headers {
  if (!env.NAMESIA_GITHUB_API_TOKEN) {
    throw new Error("The Namesia GitHub API token is not configured");
  }
  return new Headers({
    Accept: "application/vnd.github+json",
    Authorization: "Bearer " + env.NAMESIA_GITHUB_API_TOKEN,
    "User-Agent": "Namesia-MCP",
    "X-GitHub-Api-Version": "2022-11-28"
  });
}

async function downloadGitHubZip(env: Env, path: string, toolName: string): Promise<{
  bytes: Uint8Array | null;
  downloadUrl: string;
}> {
  const url = buildGitHubApiUrl(path);
  const auditRequestId = crypto.randomUUID();
  const startedAt = Date.now();
  const actor = getMcpAuditActor();
  let httpStatus: number | undefined;

  try {
    const response = await fetch(url, {
      headers: requestHeaders(env),
      redirect: "follow",
      signal: AbortSignal.timeout(60_000)
    });
    httpStatus = response.status;

    if (!response.ok) {
      throw new Error("GitHub archive download failed with HTTP " + response.status);
    }

    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength > MAX_ARCHIVE_BYTES) {
      logMcpAuditRecord(createMcpAuditRecord({
        timestamp: new Date().toISOString(),
        requestId: auditRequestId,
        tool: toolName,
        action: "download_archive",
        method: "GET",
        target: url.pathname,
        actor,
        status: "success",
        durationMs: Date.now() - startedAt,
        httpStatus
      }));
      return { bytes: null, downloadUrl: response.url };
    }

    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength > MAX_ARCHIVE_BYTES) {
      logMcpAuditRecord(createMcpAuditRecord({
        timestamp: new Date().toISOString(),
        requestId: auditRequestId,
        tool: toolName,
        action: "download_archive",
        method: "GET",
        target: url.pathname,
        actor,
        status: "success",
        durationMs: Date.now() - startedAt,
        httpStatus
      }));
      return { bytes: null, downloadUrl: response.url };
    }

    logMcpAuditRecord(createMcpAuditRecord({
      timestamp: new Date().toISOString(),
      requestId: auditRequestId,
      tool: toolName,
      action: "download_archive",
      method: "GET",
      target: url.pathname,
      actor,
      status: "success",
      durationMs: Date.now() - startedAt,
      httpStatus
    }));

    return { bytes, downloadUrl: response.url };
  } catch (error) {
    logMcpAuditRecord(createMcpAuditRecord({
      timestamp: new Date().toISOString(),
      requestId: auditRequestId,
      tool: toolName,
      action: "download_archive",
      method: "GET",
      target: url.pathname,
      actor,
      status: "failure",
      durationMs: Date.now() - startedAt,
      httpStatus,
      errorType: error instanceof Error ? error.name : "UnknownError"
    }));
    throw error;
  }
}

function unpackArchive(bytes: Uint8Array): Record<string, Uint8Array> {
  const files = unzipSync(bytes);
  const totalBytes = Object.values(files).reduce((total, file) => total + file.byteLength, 0);
  if (totalBytes > MAX_UNCOMPRESSED_BYTES) {
    throw new RangeError("The expanded archive exceeds the 60 MiB MCP limit");
  }
  return files;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function mimeTypeForFile(name: string): string | null {
  const extension = name.toLowerCase().split(".").pop();
  switch (extension) {
    case "png": return "image/png";
    case "jpg":
    case "jpeg": return "image/jpeg";
    case "webp": return "image/webp";
    case "gif": return "image/gif";
    default: return null;
  }
}

function isTextFile(name: string): boolean {
  return /\.(txt|log|json|md|csv|html|xml|ya?ml|js|mjs|cjs|ts|tsx|jsx|css|patch|diff)$/i.test(name);
}

export async function dispatchWorkflow(
  env: Env,
  workflowFile: "mcp-runner.yml" | "mcp-playwright.yml",
  ref: string,
  inputs: Record<string, string>
): Promise<{
  requestId: string;
  workflow: string;
  ref: string;
  dispatchRef: string;
  runId: number | null;
  runUrl: string | null;
  workflowRunsUrl: string;
}> {
  const requestId = crypto.randomUUID();
  const repoPath = namesiaRepositoryPath(env);
  const dispatchRef = "main";
  const toolName = workflowFile === "mcp-runner.yml" ? "run_shell" : "run_playwright";
  const dispatch = await githubApiRequest(
    env,
    "POST",
    repoPath + "/actions/workflows/" + encodeURIComponent(workflowFile) + "/dispatches",
    { ref: dispatchRef, inputs: { ...inputs, ref, request_id: requestId } },
    toolName
  );

  if (!dispatch.ok) {
    throw new Error("GitHub workflow dispatch failed with HTTP " + dispatch.status);
  }

  const workflowRunsUrl =
    "https://github.com/" + env.NAMESIA_GITHUB_REPOSITORY +
    "/actions/workflows/" + encodeURIComponent(workflowFile);

  const run = await findWorkflowRun(env, workflowFile, dispatchRef, requestId, toolName);
  return {
    requestId,
    workflow: workflowFile,
    ref,
    dispatchRef,
    runId: run?.id ?? null,
    runUrl: run?.html_url ?? null,
    workflowRunsUrl
  };
}

export async function findWorkflowRun(
  env: Env,
  workflowFile: string,
  ref: string,
  requestId: string,
  toolName = "find_workflow_run"
): Promise<WorkflowRunSummary | null> {
  const repoPath = namesiaRepositoryPath(env);
  const query = new URLSearchParams({
    event: "workflow_dispatch",
    branch: ref,
    per_page: "20"
  });
  const result = await githubApiRequest(
    env,
    "GET",
    repoPath + "/actions/workflows/" + encodeURIComponent(workflowFile) + "/runs?" + query.toString(),
    undefined,
    toolName
  );
  if (!result.ok) return null;

  const run = getWorkflowRuns(result.body).find((candidate) =>
    (candidate.display_title ?? candidate.name ?? "").includes(requestId)
  );
  return run ?? null;
}

export async function getWorkflowRun(env: Env, runId: number): Promise<unknown> {
  const result = await githubApiRequest(
    env,
    "GET",
    namesiaRepositoryPath(env) + "/actions/runs/" + runId,
    undefined,
    "get_workflow_run"
  );
  if (!result.ok) throw new Error("GitHub returned HTTP " + result.status + " for workflow run");
  if (!isRecord(result.body)) return result.body;
  const run = result.body;
  return {
    id: run.id,
    name: run.name,
    display_title: run.display_title,
    url: run.html_url,
    status: run.status,
    conclusion: run.conclusion,
    run_number: run.run_number,
    branch: run.head_branch,
    event: run.event,
    created_at: run.created_at,
    updated_at: run.updated_at,
    run_started_at: run.run_started_at
  };
}

export async function getWorkflowLogs(env: Env, runId: number): Promise<{
  runId: number;
  files: number;
  logs: string;
}> {
  const archive = await downloadGitHubZip(
    env,
    namesiaRepositoryPath(env) + "/actions/runs/" + runId + "/logs",
    "get_workflow_logs"
  );
  if (!archive.bytes) {
    throw new RangeError("The workflow log archive exceeds the 25 MiB MCP limit; open the GitHub Actions run page to inspect it.");
  }
  const files = unpackArchive(archive.bytes);
  const logEntries = Object.entries(files)
    .filter(([name]) => name.toLowerCase().endsWith(".txt"))
    .sort(([left], [right]) => left.localeCompare(right));

  const combined = logEntries
    .map(([name, bytes]) => "===== " + name + " =====\n" + strFromU8(bytes))
    .join("\n\n");

  return {
    runId,
    files: logEntries.length,
    logs: truncateText(redactSensitiveText(combined), 100_000)
  };
}

export async function listWorkflowArtifacts(env: Env, runId: number): Promise<{
  total_count: number;
  artifacts: Array<{
    id: number;
    name: string;
    size_in_bytes: number;
    expired: boolean;
    expires_at?: string;
  }>;
}> {
  const result = await githubApiRequest(
    env,
    "GET",
    namesiaRepositoryPath(env) + "/actions/runs/" + runId + "/artifacts?per_page=100",
    undefined,
    "list_workflow_artifacts"
  );
  if (!result.ok) throw new Error("GitHub returned HTTP " + result.status + " while listing artifacts");

  const response = result.body as ArtifactListResponse;
  const artifacts = Array.isArray(response?.artifacts)
    ? response.artifacts
        .filter((artifact) =>
          typeof artifact.id === "number" &&
          typeof artifact.name === "string" &&
          typeof artifact.size_in_bytes === "number" &&
          typeof artifact.expired === "boolean"
        )
        .map((artifact) => ({
          id: artifact.id,
          name: artifact.name,
          size_in_bytes: artifact.size_in_bytes,
          expired: artifact.expired,
          ...(artifact.expires_at ? { expires_at: artifact.expires_at } : {})
        }))
    : [];

  return {
    total_count: typeof response?.total_count === "number" ? response.total_count : artifacts.length,
    artifacts
  };
}

export async function downloadWorkflowArtifact(env: Env, artifactId: number): Promise<{
  artifactId: number;
  archiveUrl: string;
  files: Array<{ name: string; size: number; mimeType: string | null }>;
  content: McpArtifactContentBlock[];
}> {
  const archive = await downloadGitHubZip(
    env,
    namesiaRepositoryPath(env) + "/actions/artifacts/" + artifactId + "/zip",
    "download_workflow_artifact"
  );
  if (!archive.bytes) {
    const content: McpArtifactContentBlock[] = [{
      type: "text",
      text: JSON.stringify({
        artifactId,
        archiveUrl: archive.downloadUrl,
        note: "Archive trop volumineuse pour être intégrée à la réponse MCP. Utilise cette URL temporaire pour télécharger l'archive."
      }, null, 2)
    }];
    return { artifactId, archiveUrl: archive.downloadUrl, files: [], content };
  }

  const entries = Object.entries(unpackArchive(archive.bytes)).slice(0, 20);
  const content: McpArtifactContentBlock[] = [];
  const files = entries.map(([name, bytes]) => {
    const mimeType = mimeTypeForFile(name);
    if (mimeType && bytes.byteLength <= 4 * 1024 * 1024) {
      content.push({ type: "image", data: toBase64(bytes), mimeType });
    } else if (isTextFile(name) && bytes.byteLength <= 250 * 1024) {
      const text = truncateText(redactSensitiveText(strFromU8(bytes)), 30_000);
      content.push({ type: "text", text: "===== " + name + " =====\n" + text });
    } else {
      content.push({
        type: "text",
        text: "Fichier binaire ou volumineux : " + name + " (" + bytes.byteLength + " octets). Utilise l'URL d'archive temporaire pour le récupérer."
      });
    }

    return {
      name,
      size: bytes.byteLength,
      mimeType
    };
  });

  content.unshift({
    type: "text",
    text: JSON.stringify({
      artifactId,
      archiveUrl: archive.downloadUrl,
      files
    }, null, 2)
  });

  return { artifactId, archiveUrl: archive.downloadUrl, files, content };
}
