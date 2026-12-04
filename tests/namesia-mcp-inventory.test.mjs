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

test("le MCP charge ses outils avancés à la demande et mesure leur coût", async () => {
  const client = new Client({ name: "namesia-mcp-inventory-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.resolve("scripts/namesia-local-mcp.mjs")],
    cwd: process.cwd(),
  });

  try {
    await client.connect(transport);
    const initial = await client.listTools();

    assert.equal(initial.tools.length, 40, "L'inventaire initial ne doit charger que les outils essentiels.");
    assert.equal(new Set(initial.tools.map((tool) => tool.name)).size, initial.tools.length);
    assert.ok(initial.tools.some((tool) => tool.name === "tool_pack"));
    assert.ok(!initial.tools.some((tool) => tool.name === "browser_open"));
    assert.ok(!initial.tools.some((tool) => tool.name === "read_file_range"));
    assert.ok(!initial.tools.some((tool) => tool.name === "run_diagnostic"));

    const serverInfo = await client.callTool({ name: "server_info", arguments: {} });
    assert.ok(!serverInfo.isError);
    assert.equal(serverInfo.structuredContent.version, "0.12.0");

    const initialModules = await client.callTool({ name: "tool_list", arguments: {} });
    const initialBrowserModule = initialModules.structuredContent.modules.find((module) => module.module === "browser");
    assert.equal(initialBrowserModule.builtIn, true);
    assert.equal(initialBrowserModule.active, false);

    const packsResult = await client.callTool({ name: "tool_pack", arguments: { action: "list" } });
    assert.ok(!packsResult.isError);
    assert.deepEqual(
      packsResult.structuredContent.packs.map((pack) => pack.name),
      ["editing", "browser", "diagnostics"],
    );

    for (const pack of ["editing", "browser", "diagnostics"]) {
      const enabled = await client.callTool({ name: "tool_pack", arguments: { action: "enable", pack } });
      assert.ok(!enabled.isError, `Le pack ${pack} doit pouvoir être chargé.`);
    }

    const complete = await client.listTools();
    const completeNames = new Set(complete.tools.map((tool) => tool.name));
    assert.equal(complete.tools.length, 75, "Les trois packs doivent restaurer toutes les capacités.");
    assert.equal(completeNames.size, complete.tools.length);
    assert.ok(completeNames.has("browser_open"));
    assert.ok(completeNames.has("read_file_range"));
    assert.ok(completeNames.has("run_diagnostic"));

    const activeModules = await client.callTool({ name: "tool_list", arguments: {} });
    const moduleNames = { editing: "file-editing", browser: "browser", diagnostics: "diagnostics" };
    for (const pack of packsResult.structuredContent.packs) {
      const module = activeModules.structuredContent.modules.find((entry) => entry.module === moduleNames[pack.name]);
      assert.equal(module.active, true);
      assert.deepEqual([...module.tools].sort(), [...pack.tools].sort(), `La liste déclarée du pack ${pack.name} doit correspondre aux outils réellement enregistrés.`);
    }

    console.log(`MCP_TOOL_METRICS ${JSON.stringify(measureTools(initial.tools))}`);
    console.log(`MCP_TOOL_FULL_METRICS ${JSON.stringify(measureTools(complete.tools))}`);
  } finally {
    await client.close();
  }
});
