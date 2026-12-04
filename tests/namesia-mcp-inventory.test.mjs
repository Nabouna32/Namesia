import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import path from "node:path";

function measureTools(tools) {
  const serializedDefinitions = JSON.stringify(tools);
  const characters = serializedDefinitions.length;
  return {
    toolCount: tools.length,
    serializedCharacters: characters,
    serializedUtf8Bytes: Buffer.byteLength(serializedDefinitions, "utf8"),
    estimatedTokens: {
      charactersDiv4: Math.ceil(characters / 4),
      charactersDiv3_5: Math.ceil(characters / 3.5),
    },
  };
}

test("le MCP conserve un catalogue statique et invoque les modules à la demande", async () => {
  const client = new Client({ name: "namesia-mcp-inventory-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.resolve("scripts/namesia-local-mcp.mjs")],
    cwd: process.cwd(),
  });

  try {
    await client.connect(transport);
    const initial = await client.listTools();

    assert.equal(initial.tools.length, 40, "Le catalogue MCP publié doit rester stable à 40 outils.");
    assert.equal(new Set(initial.tools.map((tool) => tool.name)).size, initial.tools.length);
    assert.ok(initial.tools.some((tool) => tool.name === "tool_catalog"));
    assert.ok(initial.tools.some((tool) => tool.name === "tool_invoke"));
    const listFilesTool = initial.tools.find((tool) => tool.name === "list_files");
    assert.ok(listFilesTool.description.includes("workspace actif"));
    assert.ok(!listFilesTool.description.includes("Namesia"));
    assert.ok(!initial.tools.some((tool) => tool.name === "browser_open"));
    assert.ok(!initial.tools.some((tool) => tool.name === "read_file_range"));
    assert.ok(!initial.tools.some((tool) => tool.name === "run_diagnostic"));

    const serverInfo = await client.callTool({ name: "server_info", arguments: {} });
    assert.ok(!serverInfo.isError);
    assert.equal(serverInfo.structuredContent.name, "Nabouna-MCP");
    assert.equal(serverInfo.structuredContent.version, "0.14.0");

    const catalog = await client.callTool({ name: "tool_catalog", arguments: {} });
    assert.ok(!catalog.isError);
    const moduleNames = new Set(catalog.structuredContent.modules.map((module) => module.module));
    assert.ok(moduleNames.has("editing"));
    assert.ok(moduleNames.has("browser"));
    assert.ok(moduleNames.has("diagnostics"));

    const builtInModuleNames = ["editing", "browser", "diagnostics"];
    for (const moduleName of builtInModuleNames) {
      const actualCatalog = await client.callTool({ name: "tool_catalog", arguments: { module: moduleName } });
      const declaredNames = catalog.structuredContent.modules.find((module) => module.module === moduleName).tools;
      const actualNames = actualCatalog.structuredContent.tools.map((tool) => tool.name);
      assert.deepEqual([...actualNames].sort(), [...declaredNames].sort());
    }

    const editingCatalog = await client.callTool({ name: "tool_catalog", arguments: { module: "editing" } });
    const readRangeTool = editingCatalog.structuredContent.tools.find((tool) => tool.name === "read_file_range");
    assert.ok(readRangeTool.description.includes("workspace actif"));
    const editingSchema = await client.callTool({
      name: "tool_catalog",
      arguments: { module: "editing", tool: "read_file_range" },
    });
    assert.ok(editingSchema.structuredContent.inputSchema.properties.path);

    const range = await client.callTool({
      name: "tool_invoke",
      arguments: {
        module: "editing",
        tool: "read_file_range",
        arguments: { path: "tests/namesia-mcp-inventory.test.mjs", startLine: 1, endLine: 2 },
      },
    });
    assert.ok(!range.isError);
    assert.ok(range.structuredContent.content.includes('import assert from "node:assert/strict"'));

    const browserCatalog = await client.callTool({ name: "tool_catalog", arguments: { module: "browser" } });
    const browserUploadTool = browserCatalog.structuredContent.tools.find((tool) => tool.name === "browser_upload");
    assert.ok(browserUploadTool.description.includes("workspace associé à la session"));
    const browserScreenshotTool = browserCatalog.structuredContent.tools.find((tool) => tool.name === "browser_screenshot");
    assert.ok(browserScreenshotTool.description.includes("workspace associé à la session"));
    assert.ok(browserCatalog.structuredContent.tools.some((tool) => tool.name === "browser_open"));
    const browserSchema = await client.callTool({
      name: "tool_catalog",
      arguments: { module: "browser", tool: "browser_open" },
    });
    assert.equal(browserSchema.structuredContent.inputSchema.type, "object");
    assert.ok(Object.keys(browserSchema.structuredContent.inputSchema.properties).length > 0);

    const diagnosticsCatalog = await client.callTool({ name: "tool_catalog", arguments: { module: "diagnostics" } });
    assert.ok(diagnosticsCatalog.structuredContent.tools.some((tool) => tool.name === "run_diagnostic"));
    const diagnosticsSchema = await client.callTool({
      name: "tool_catalog",
      arguments: { module: "diagnostics", tool: "run_diagnostic" },
    });
    assert.equal(diagnosticsSchema.structuredContent.inputSchema.type, "object");
    assert.ok(Object.keys(diagnosticsSchema.structuredContent.inputSchema.properties).length > 0);

    const afterCatalog = await client.listTools();
    assert.equal(afterCatalog.tools.length, 40, "La découverte et l'invocation ne doivent pas modifier tools/list.");
    assert.ok(!afterCatalog.tools.some((tool) => tool.name === "browser_open"));

    console.log(`MCP_TOOL_METRICS ${JSON.stringify(measureTools(initial.tools))}`);
  } finally {
    await client.close();
  }
});
