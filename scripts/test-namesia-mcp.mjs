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
const dynamicModuleName = "integration-dynamic-" + process.pid;
const testPath = "scripts/.namesia-mcp-integration-test";
const movedPath = "docs/.namesia-mcp-integration-test-moved";
const imagePath = "test-results/.namesia-mcp-image-test.png";
const largePath = `${testPath}/large.txt`;
let processId;
let browserSessionId;
let webkitSessionId;
let browserScreenshotPath;
let browserVideoPaths = [];
let browserTracePath;
let browserDownloadPaths = [];

function record(name, detail = "OK") {
  results.push({ name, detail });
  console.log(`OK ${name}`);
}

const ADVANCED_TOOL_MODULES = new Map([
  ...["read_file_range", "replace_in_file", "apply_patch", "checkpoint_create", "checkpoint_seal", "checkpoint_restore", "checkpoint_redo", "checkpoint_list"].map((name) => [name, "editing"]),
  ...["browser_list_devices", "browser_open", "browser_navigate", "browser_new_tab", "browser_list_tabs", "browser_select_tab", "browser_click", "browser_fill", "browser_select", "browser_press", "browser_hover", "browser_wait", "browser_evaluate", "browser_snapshot", "browser_screenshot", "browser_console", "browser_network", "browser_reload", "browser_back", "browser_forward", "browser_set_viewport", "browser_upload", "browser_downloads", "browser_accessibility_audit", "browser_performance", "browser_close"].map((name) => [name, "browser"]),
  ["run_diagnostic", "diagnostics"],
]);
const cataloguedModuleTools = new Set();

async function callModule(module, tool, args = {}) {
  const key = module + ":" + tool;
  if (!cataloguedModuleTools.has(key)) {
    const schema = await client.callTool({ name: "tool_catalog", arguments: { module, tool } });
    if (schema.isError) {
      throw new Error("tool_catalog(" + module + ", " + tool + "): " + schema.content?.map((item) => item.text ?? "").join("\n"));
    }
    cataloguedModuleTools.add(key);
  }
  const result = await client.callTool({
    name: "tool_invoke",
    arguments: { module, tool, arguments: args },
  });
  if (result.isError) {
    throw new Error("tool_invoke(" + module + ", " + tool + "): " + result.content?.map((item) => item.text ?? "").join("\n"));
  }
  return result;
}

async function call(name, args = {}) {
  const module = ADVANCED_TOOL_MODULES.get(name);
  if (module !== undefined) return callModule(module, name, args);
  const result = await client.callTool({ name, arguments: args });
  if (result.isError) {
    throw new Error(`${name}: ${result.content?.map((item) => item.text ?? "").join("\n")}`);
  }
  return result;
}

try {
  await client.connect(transport);


  const listedTools = await client.listTools();
  const expectedTools = [
    "server_info", "workspace_list", "workspace_add", "workspace_select", "workspace_remove",
    "list_files", "read_file", "write_file", "delete_file", "delete_path", "move_path", "create_directory", "search_files", "run_powershell",
    "git_status", "git_diff", "git_log", "git_branch", "git_remote", "git_show", "git_command", "github_command", "run_command",
    "start_process", "list_processes", "read_process_output", "stop_process", "forget_process", "npm_command", "wrangler_command",
    "deno_command", "supabase_command", "playwright_run", "read_image",
    "tool_catalog", "tool_invoke", "tool_create", "tool_update", "tool_reload", "tool_remove",
  ];
  const availableTools = new Set(listedTools.tools.map((tool) => tool.name));
  for (const name of expectedTools) assert(availableTools.has(name), `Missing tool: ${name}`);
  record(`Découverte des ${expectedTools.length} outils MCP`);

  const serverInfo = await call("server_info");
  assert.ok(serverInfo.content[0].text.includes('"version": "0.13.0"'));
  await call("workspace_select", { name: "namesia" });
  const temporaryWorkspace = path.resolve("scripts/.namesia-mcp-workspace-test");
  await mkdir(temporaryWorkspace, { recursive: true });
  await call("workspace_add", { name: "mcp-test", path: temporaryWorkspace });
  await call("workspace_select", { name: "mcp-test" });
  const selectedWorkspace = await call("server_info");
  assert.equal(selectedWorkspace.structuredContent.workspace, temporaryWorkspace);
  await call("workspace_select", { name: "namesia" });
  await call("workspace_remove", { name: "mcp-test" });
  await rm(temporaryWorkspace, { recursive: true, force: true });
  record("registre persistant et sélection multi-projets");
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

  const range = await call("read_file_range", { path: largePath, startLine: 1, endLine: 1 });
  assert.equal(range.structuredContent.totalLines, 1);
  assert.equal(range.structuredContent.content, largeContent);
  record("read_file_range");

  const editPath = `${testPath}/editing.txt`;
  await call("write_file", { path: editPath, content: "avant\n" });
  const checkpoint = await call("checkpoint_create", { paths: [editPath], label: "Test undo/redo" });
  const checkpointId = checkpoint.structuredContent.id;
  await call("replace_in_file", { path: editPath, search: "avant", replacement: "après", expectedMatches: 1 });
  await call("checkpoint_seal", { id: checkpointId });
  const undone = await call("checkpoint_restore", { id: checkpointId });
  assert.equal(undone.structuredContent.direction, "undo");
  assert.equal((await call("read_file", { path: editPath })).structuredContent.content, "avant\n");
  const redone = await call("checkpoint_redo", { id: checkpointId });
  assert.equal(redone.structuredContent.direction, "redo");
  assert.equal((await call("read_file", { path: editPath })).structuredContent.content, "après\n");
  await call("checkpoint_list");
  record("replace_in_file, checkpoint_create/seal/restore/redo/list");
  await call("write_file", { path: editPath, content: "modification externe\n" });
  await assert.rejects(call("checkpoint_restore", { id: checkpointId }), /Restauration refusée/);
  assert.equal((await call("read_file", { path: editPath })).structuredContent.content, "modification externe\n");
  record("checkpoint refuse d'écraser une modification externe");

  const patchPath = `${testPath}/patch.txt`;
  await call("write_file", { path: patchPath, content: "alpha\nbeta\n" });
  const patch = [
    "diff --git a/" + patchPath + " b/" + patchPath,
    "--- a/" + patchPath,
    "+++ b/" + patchPath,
    "@@ -1,2 +1,2 @@",
    " alpha",
    "-beta",
    "+gamma",
    "",
  ].join("\n");
  const applied = await call("apply_patch", { patch });
  assert.equal(applied.structuredContent.applied, true);
  assert.equal((await call("read_file", { path: patchPath })).structuredContent.content.replaceAll("\r\n", "\n"), "alpha\ngamma\n");
  record("apply_patch avec validation préalable");

  const dynamicModuleSource = `import * as z from "zod/v4";
export async function registerTools(server, context) {
  server.registerTool("dynamic_echo", {
    description: "Outil temporaire de test du système de modules.",
    inputSchema: z.object({ value: z.string() }),
  }, async ({ value }) => context.structuredTextResult({ value, revision: "v1" }));
}`;
  const createdModule = await call("tool_create", { module: dynamicModuleName, source: dynamicModuleSource });
  assert.ok(createdModule.structuredContent.tools.includes("dynamic_echo"));
  const toolsAfterCreate = await call("tool_catalog");
  const createdModuleInfo = toolsAfterCreate.structuredContent.modules.find((module) => module.module === dynamicModuleName);
  assert.ok(createdModuleInfo.tools.includes("dynamic_echo"));
  const dynamicResult = await callModule(dynamicModuleName, "dynamic_echo", { value: "Namesia" });
  assert.equal(dynamicResult.structuredContent.revision, "v1");
  const updatedModuleSource = dynamicModuleSource.replace('"v1"', '"v2"');
  await call("tool_update", { module: dynamicModuleName, source: updatedModuleSource });
  cataloguedModuleTools.delete(dynamicModuleName + ":dynamic_echo");
  const updatedDynamicResult = await callModule(dynamicModuleName, "dynamic_echo", { value: "Namesia" });
  assert.equal(updatedDynamicResult.structuredContent.revision, "v2");
  await call("tool_reload", { module: dynamicModuleName });
  await call("tool_catalog");
  await call("tool_remove", { module: dynamicModuleName });
  const toolsAfterRemove = await call("tool_catalog");
  assert.ok(!toolsAfterRemove.structuredContent.modules.some((module) => module.module === dynamicModuleName));
  record("tool_create/update/reload/remove via le catalogue statique");

  const diagnostic = await call("run_diagnostic", {
    executable: "pwsh.exe",
    arguments: ["-NoLogo", "-NoProfile", "-Command", "Write-Output 'src/example.ts(3,4): error TS1234: diagnostic test'"],
    parser: "tsc",
  });
  assert.equal(diagnostic.structuredContent.exitCode, 0);
  assert.equal(diagnostic.structuredContent.diagnostics[0].code, "TS1234");
  record("run_diagnostic avec extraction TypeScript");

  const jsonDiagnostic = await call("run_diagnostic", {
    executable: "node.exe",
    arguments: ["-e", "process.stdout.write(JSON.stringify([{file:'src/app.ts',line:7,column:2,severity:'error',code:'E_TEST',message:'test JSON'}]))"],
    parser: "json",
  });
  assert.equal(jsonDiagnostic.structuredContent.diagnostics[0].code, "E_TEST");
  const junitDiagnostic = await call("run_diagnostic", {
    executable: "pwsh.exe",
    arguments: ["-NoLogo", "-NoProfile", "-Command", "Write-Output '<testsuite><testcase classname=\"suite\" name=\"cas\"><failure message=\"echec\">trace</failure></testcase></testsuite>'"],
    parser: "junit",
  });
  assert.equal(junitDiagnostic.structuredContent.diagnostics[0].message, "echec");
  record("run_diagnostic JSON et JUnit");
  const playwrightDiagnostic = await call("run_diagnostic", {
    executable: "node.exe",
    arguments: ["-e", "process.stdout.write(JSON.stringify({suites:[{file:'tests/sample.spec.js',specs:[{title:'test cassé',line:9,tests:[{status:'unexpected',results:[{error:{message:'assertion failed'}}]}]}]}]}))"],
    parser: "auto",
  });
  assert.equal(playwrightDiagnostic.structuredContent.parser, "playwright");
  assert.equal(playwrightDiagnostic.structuredContent.diagnostics[0].message, "assertion failed");
  record("run_diagnostic avec extraction Playwright");

  const browserHtml = "<!doctype html><html lang='fr'><head><meta name='viewport' content='width=device-width, initial-scale=1'><title>Namesia Browser Test</title></head><body><main><label for='name'>Nom</label><input id='name'><button id='submit'>Valider</button><output id='result' aria-live='polite'></output><label for='file'>Fichier</label><input id='file' type='file'><a id='download' href='data:text/plain,Namesia' download='namesia.txt'>Télécharger</a></main><script>document.querySelector('#submit').addEventListener('click',()=>{document.querySelector('#result').textContent=document.querySelector('#name').value;console.log('browser-clicked')})</script></body></html>";
  const availableDevices = await call("browser_list_devices");
  assert.ok(availableDevices.structuredContent.devices.some((device) => device.name === "Pixel 7" && device.engine === "chromium"));
  assert.ok(availableDevices.structuredContent.devices.some((device) => device.name === "iPhone 13" && device.engine === "webkit"));
  const browser = await call("browser_open", { url: "data:text/html;charset=utf-8," + encodeURIComponent(browserHtml), recordVideo: true, recordTrace: true, device: "Pixel 7", collectWebVitals: true });
  browserSessionId = browser.structuredContent.sessionId;
  const deviceState = await call("browser_evaluate", { sessionId: browserSessionId, script: "({ width: window.innerWidth, maxTouchPoints: navigator.maxTouchPoints })" });
  assert.equal(deviceState.structuredContent.value.width, 412);
  assert.ok(deviceState.structuredContent.value.maxTouchPoints > 0);
  const performance = await call("browser_performance", { sessionId: browserSessionId });
  assert.ok(performance.structuredContent.navigation);
  assert.ok(performance.structuredContent.observedMetrics);
  assert.ok(Object.hasOwn(performance.structuredContent.observedMetrics, "cumulativeLayoutShiftScore"));
  record("émulation mobile Pixel 7 et mesures de performance navigateur");

  const webkitUrl = "data:text/html;charset=utf-8," + encodeURIComponent("<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>Namesia WebKit Test</title></head><body>Namesia</body></html>");
  const webkitBrowser = await call("browser_open", { url: webkitUrl, device: "iPhone 13" });
  webkitSessionId = webkitBrowser.structuredContent.sessionId;
  assert.equal(webkitBrowser.structuredContent.engine, "webkit");
  const webkitState = await call("browser_evaluate", { sessionId: webkitSessionId, script: "({ width: window.innerWidth, height: window.innerHeight, maxTouchPoints: navigator.maxTouchPoints })" });
  assert.equal(webkitState.structuredContent.value.width, 390);
  assert.equal(webkitState.structuredContent.value.height, 664);
  assert.equal(webkitBrowser.structuredContent.device, "iPhone 13");
  await call("browser_close", { sessionId: webkitSessionId });
  webkitSessionId = undefined;
  record("émulation iPhone 13 avec WebKit");
  const snapshot = await call("browser_snapshot", { sessionId: browserSessionId });
  assert.match(snapshot.structuredContent.text, /Valider/);
  const accessibility = await call("browser_accessibility_audit", { sessionId: browserSessionId });
  assert.equal(accessibility.structuredContent.violations.length, 0);
  await call("browser_fill", { sessionId: browserSessionId, selector: "#name", value: "Namesia" });
  await call("browser_upload", { sessionId: browserSessionId, selector: "#file", path: largePath });
  const uploaded = await call("browser_evaluate", { sessionId: browserSessionId, script: "document.querySelector('#file').files[0].name" });
  assert.equal(uploaded.structuredContent.value, "large.txt");
  await call("browser_click", { sessionId: browserSessionId, selector: "#submit" });
  const evaluated = await call("browser_evaluate", { sessionId: browserSessionId, script: "document.querySelector('#result').textContent" });
  assert.equal(evaluated.structuredContent.value, "Namesia");
  const consoleEvents = await call("browser_console", { sessionId: browserSessionId });
  assert.ok(consoleEvents.structuredContent.events.some((event) => event.text.includes("browser-clicked")));
  await call("browser_click", { sessionId: browserSessionId, selector: "#download" });
  const downloads = await call("browser_downloads", { sessionId: browserSessionId });
  assert.equal(downloads.structuredContent.count, 1);
  assert.equal(downloads.structuredContent.downloads[0].saved, true);
  assert.ok(downloads.structuredContent.downloads[0].size > 0);
  const screenshot = await call("browser_screenshot", { sessionId: browserSessionId });
  browserScreenshotPath = screenshot.structuredContent.path;
  const browserImage = await call("read_image", { path: browserScreenshotPath });
  assert.equal(browserImage.content[0].type, "image");
  const tab = await call("browser_new_tab", { sessionId: browserSessionId, url: "data:text/html,<title>Second Tab</title>" });
  await call("browser_list_tabs", { sessionId: browserSessionId });
  await call("browser_select_tab", { sessionId: browserSessionId, pageId: tab.structuredContent.pageId });
  await call("browser_set_viewport", { sessionId: browserSessionId, width: 390, height: 844 });
  const browserClosed = await call("browser_close", { sessionId: browserSessionId });
  browserVideoPaths = browserClosed.structuredContent.videos.map((video) => video.path);
  browserTracePath = browserClosed.structuredContent.trace.path;
  browserDownloadPaths = browserClosed.structuredContent.downloads.map((download) => download.path);
  assert.ok(browserVideoPaths.length >= 1);
  assert.ok(browserTracePath);
  assert.ok(browserClosed.structuredContent.trace.size > 0);
  assert.equal(browserClosed.structuredContent.downloads[0].saved, true);
  browserSessionId = undefined;
  record("navigateur Playwright : interaction, upload, download, axe-core, vidéo et trace");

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
  assert.match(github.content.map((item) => item.text ?? "").join("\n"), /Logged in to github.com account Nabouna32/);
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
  await rm(path.resolve("scripts/.namesia-mcp-workspace-test"), { recursive: true, force: true });
  await rm(movedPath, { recursive: true, force: true });
  await rm(imagePath, { force: true });
  if (browserSessionId) {
    await client.callTool({ name: "tool_invoke", arguments: { module: "browser", tool: "browser_close", arguments: { sessionId: browserSessionId } } });
  }
  if (webkitSessionId) await client.callTool({ name: "tool_invoke", arguments: { module: "browser", tool: "browser_close", arguments: { sessionId: webkitSessionId } } });
  if (browserScreenshotPath) await rm(browserScreenshotPath, { force: true });
  for (const videoPath of browserVideoPaths) await rm(videoPath, { force: true });
  if (browserTracePath) await rm(browserTracePath, { force: true });
  for (const downloadPath of browserDownloadPaths) await rm(downloadPath, { force: true });
  if (processId) {
    await client.callTool({ name: "stop_process", arguments: { id: processId } });
  }
  await client.close();
  await rm(path.resolve("scripts/namesia-mcp-tools", dynamicModuleName + ".mjs"), { force: true });
}
