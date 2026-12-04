import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import path from "node:path";

test("l'inventaire MCP expose une mesure reproductible des définitions d'outils", async () => {
  const client = new Client({ name: "namesia-mcp-inventory-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.resolve("scripts/namesia-local-mcp.mjs")],
    cwd: process.cwd(),
  });

  try {
    await client.connect(transport);
    const { tools } = await client.listTools();

    assert.equal(tools.length, 74, "Le nombre d'outils doit être mis à jour avec toute évolution volontaire de l'inventaire.");
    assert.equal(new Set(tools.map((tool) => tool.name)).size, tools.length, "Chaque outil doit avoir un nom unique.");

    const serializedDefinitions = JSON.stringify(tools);
    const characters = serializedDefinitions.length;
    const utf8Bytes = Buffer.byteLength(serializedDefinitions, "utf8");

    const metrics = {
      toolCount: tools.length,
      serializedCharacters: characters,
      serializedUtf8Bytes: utf8Bytes,
      estimatedTokens: {
        charactersDiv4: Math.ceil(characters / 4),
        charactersDiv3_5: Math.ceil(characters / 3.5),
      },
    };

    console.log(`MCP_TOOL_METRICS ${JSON.stringify(metrics)}`);
  } finally {
    await client.close();
  }
});
