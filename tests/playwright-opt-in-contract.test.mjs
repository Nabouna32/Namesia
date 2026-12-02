import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/cloudflare.yml", import.meta.url), "utf8");
const testingGuide = await readFile(new URL("../docs/TESTING-AND-VALIDATION.md", import.meta.url), "utf8");
const actionsGuide = await readFile(new URL("../docs/platform/GITHUB-ACTIONS.md", import.meta.url), "utf8");

test("les contrôles HTTP de Preview restent systématiques", () => {
  assert.match(workflow, /- name: Vérifier la Preview Cloudflare/);
  assert.match(workflow, /curl --fail --show-error --silent --location.*\$PREVIEW_URL\//);
  assert.match(workflow, /preview_get_status/);
  assert.match(workflow, /preview_post_with_origin_status/);
});

test("Chromium et Playwright ne s’exécutent que sur demande explicite", () => {
  const diagnosticCondition = /if: steps\.preview\.outputs\.preview_url != '' && contains\(github\.event\.pull_request\.labels\.\*\.name, 'diagnostic-playwright'\)/g;
  assert.equal([...workflow.matchAll(diagnosticCondition)].length, 3);
  assert.equal(workflow.split("npx playwright install --with-deps chromium").length - 1, 1);
  assert.match(workflow, /github\.event\.label\.name == 'diagnostic-playwright'/);
  assert.match(testingGuide, /Sans ce label, Chromium n'est ni installé ni lancé/);
  assert.match(actionsGuide, /Sans ce label, Chromium n'est pas installé dans le job Preview/);
});
