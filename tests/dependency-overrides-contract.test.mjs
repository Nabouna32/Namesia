import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
const lockfile = JSON.parse(await readFile(new URL("../package-lock.json", import.meta.url), "utf8"));

test("les overrides de sécurité correspondent exactement au lockfile npm", () => {
  for (const name of ["terser", "ws"]) {
    const version = packageJson.overrides[name];
    const entry = lockfile.packages[`node_modules/${name}`];
    assert.ok(version, `override ${name} manquant`);
    assert.equal(entry?.version, version, `version lockfile incohérente pour ${name}`);
    assert.equal(entry?.resolved, `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`);
    assert.match(entry?.integrity ?? "", /^sha512-/);
  }
  assert.equal(lockfile.lockfileVersion, 3);
});
