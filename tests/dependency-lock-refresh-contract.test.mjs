import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/refresh-dependency-lock.yml", import.meta.url), "utf8");

test("le lockfile est régénéré et vérifié uniquement dans GitHub Actions", () => {
  assert.match(workflow, /npm install --package-lock-only --ignore-scripts/);
  assert.match(workflow, /npm ci --ignore-scripts/);
  assert.match(workflow, /actions\/upload-artifact@/);
  assert.match(workflow, /name: dependency-lockfile/);
  assert.match(workflow, /retention-days: 1/);
  assert.match(workflow, /concurrency:/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /contents: write/);
  assert.match(workflow, /actions: write/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /git -c http\.extraheader=.*push origin/);
  assert.match(workflow, /actions\/workflows\/ci\.yml\/dispatches/);
  assert.match(workflow, /startsWith\(github\.ref, 'refs\/heads\/chore\/refresh-'\)/);
  assert.match(workflow, /startsWith\(github\.ref, 'refs\/heads\/chore\/deps-'\)/);
});
