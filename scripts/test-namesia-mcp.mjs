import assert from "node:assert/strict";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import path from "node:path";

const workspace = process.cwd();
const client = new Client({ name: "namesia-mcp-integration-test", version: "1.0.0" });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.resolve("scripts/namesia-local-mcp.mjs")],
  cwd: workspace,
});

const results = [];
const testPath = "scripts/.namesia-mcp-integration-test";
const movedPath = "docs/.namesia-mcp-integration-test-moved";
const imagePath = "test-results/.namesia-mcp-image-test.png";
const largePath = `${testPath}/large.txt`;
let processId;

function record(name, detail = "OK") {
  results.push({ name, detail });
  console.log(`OK ${name}`);
}

async function call(name, args = {}) {
  const result = await client.callTool({ name, arguments: args });
  if (result.isError) {
    throw new Error(`${name}: ${result.content?.map((item) => item.text ?? "").join("\\n")}`);
  }
  return result;
}

try {
  await client.connect(transport);

  const listedTools = await client.listTools();
  const expectedTools = [
    "server_info", "list_files", "read_file", "write_file", "delete_file",
    "delete_path", "move_path", "create_directory", "search_files", "run_powershell",
    "git_status", "git_diff", "git_log", "git_branch", "git_remote", "git_show",
    "git_command", "github_command", "run_command", "start_process", "list_processes",
    "read_process_output", "stop_process", "forget_process", "npm_command",
    "wrangler_command", "deno_command", "supabase_command", "playwright_run", "read_image",
  ];
  const availableTools = new Set(listedTools.tools.map((tool) => tool.name));
  for (const name of expectedTools) assert(availableTools.has(name), `Missing tool: ${name}`);
  record(`Découverte des ${expectedTools.length} outils MCP`);

  const serverInfo = await call("server_info");
  assert.ok(serverInfo.content[0].text.includes('"version": "0.4.0"'));
  record("server_info");

  await call("list_files", { path: "scripts", maxDepth: 1 });
  record("list_files");

  await call("create_directory", { path: `${testPath}/nested` });
  const largeContent = "Namesia MCP large-file validation ".repeat(10000);
  await call("write_file", { path: largePath, content: largeContent });
  const largeRead = await call("read_file", { path: largePath });
  assert.equal(largeRead.structuredContent.content, largeContent);
  assert.ok(largeRead.structuredContent.size > 262144);
  record("create_directory, write_file et read_file sans plafond de taille");

  await call("search_files", { query: "Namesia MCP large-file validation", path: testPath });
  record("search_files");

  await call("move_path", { source: testPath, destination: movedPath });
  const movedRead = await call("read_file", { path: `${movedPath}/large.txt` });
  assert.equal(movedRead.structuredContent.content, largeContent);
  record("move_path sur dossier et conservation du contenu");

  await call("delete_path", { path: movedPath });
  record("delete_path récursif");

  await call("create_directory", { path: testPath });
  await call("write_file", { path: `${testPath}/delete-file.txt`, content: "delete" });
  await call("delete_file", { path: `${testPath}/delete-file.txt` });
  await call("delete_path", { path: testPath });
  record("delete_file");

  const powershell = await call("run_powershell", {
    command: "Write-Output ('p' * 300000)",
  });
  assert.ok(powershell.structuredContent.stdout.length > 262144);
  assert.equal(powershell.structuredContent.exitCode, 0);
  record("run_powershell sans plafond de sortie");

  const command = await call("run_command", {
    executable: process.execPath,
    arguments: ["--version"],
  });
  assert.equal(command.structuredContent.exitCode, 0);
  record("run_command");

  for (const [name, args] of [
    ["git_status", {}],
    ["git_diff", {}],
    ["git_log", {}],
    ["git_branch", {}],
    ["git_remote", {}],
    ["git_show", { reference: "HEAD:README.md" }],
    ["git_command", { arguments: ["status", "--short", "--branch"] }],
  ]) {
    await call(name, args);
    record(name);
  }

  const github = await call("github_command", { arguments: ["auth", "status"] });
  assert.match(github.content.map((item) => item.text ?? "").join("\\n"), /Logged in to github.com account Nabouna32/);
  record("github_command authentifié sans exposer le jeton");

  const githubApi = await call("github_command", {
    arguments: ["api", "repos/Nabouna32/Namesia", "--jq", ".default_branch"],
  });
  assert.equal(githubApi.structuredContent.exitCode, 0);
  assert.match(githubApi.structuredContent.stdout, /main/);
  record("gh api");

  const playwright = await call("playwright_run", { arguments: ["--version"] });
  assert.equal(playwright.structuredContent.exitCode, 0);
  record("playwright_run");

  for (const [name, args] of [["npm_command", ["--version"]], ["wrangler_command", ["--version"]], ["deno_command", ["--version"]], ["supabase_command", ["--version"]]]) {
    const result = await call(name, { arguments: args });
    assert.equal(result.structuredContent.exitCode, 0, `${name}: ${result.structuredContent.stderr}`);
    record(name);
  }

  await mkdir("test-results", { recursive: true });
  await writeFile(imagePath, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=", "base64"));
  const image = await call("read_image", { path: imagePath });
  assert.equal(image.content[0].type, "image");
  assert.equal(image.content[0].mimeType, "image/png");
  await rm(imagePath, { force: true });
  record("read_image");

  const processSession = await call("start_process", {
    executable: "pwsh.exe",
    arguments: ["-NoLogo", "-NoProfile", "-Command", "Write-Output 'namesia-process-ready'; Start-Sleep -Seconds 30"],
  });
  processId = processSession.structuredContent.id;
  await new Promise((resolve) => setTimeout(resolve, 300));
  const processOutput = await call("read_process_output", { id: processId });
  assert.match(processOutput.structuredContent.output, /namesia-process-ready/);
  await call("list_processes");
  await call("stop_process", { id: processId });
  await new Promise((resolve) => setTimeout(resolve, 300));
  await call("forget_process", { id: processId });
  processId = undefined;
  record("start_process, list_processes, read_process_output, stop_process et forget_process");

  console.log(`\n${results.length} vérifications réussies.`);
} finally {
  await rm(testPath, { recursive: true, force: true });
  await rm(movedPath, { recursive: true, force: true });
  await rm(imagePath, { force: true });
  if (processId) {
    await client.callTool({ name: "stop_process", arguments: { id: processId } });
  }
  await client.close();
}
