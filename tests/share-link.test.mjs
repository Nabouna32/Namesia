import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const share = await readFile(new URL("../components/features/sharing/ShareLink.tsx", import.meta.url), "utf8");

test("le partage utilise exclusivement l'API native Web Share et expose ses erreurs", () => {
  assert.match(share, /navigator\.share\(/);
  assert.match(share, /typeof navigator\.share !== "function"/);
  assert.match(share, /Le partage n’est pas disponible sur cet appareil/);
  assert.match(share, /Le partage n’a pas abouti/);
  assert.match(share, /cause instanceof DOMException && cause\.name === "AbortError"/);
  assert.doesNotMatch(share, /navigator\.clipboard|writeText|clipboard/);
  assert.match(share, /<IconButton label=\{label\}/);
  assert.match(share, /<Icon name="share" size=\{24\}/);
});
