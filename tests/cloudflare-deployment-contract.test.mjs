import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/cloudflare.yml", import.meta.url), "utf8");
const pullRequestTrigger = workflow.slice(workflow.indexOf("  pull_request:"), workflow.indexOf("  push:"));
const pushTrigger = workflow.slice(workflow.indexOf("  push:"), workflow.indexOf("  workflow_dispatch:"));

test("les modifications documentaires seules ne republient pas le Worker de production", () => {
  assert.match(pushTrigger, /branches:\s*\n\s*- main/);
  assert.match(pushTrigger, /paths-ignore:[\s\S]*?"docs\/\*\*"[\s\S]*?"\*\*\/\*\.md"/);
  assert.ok(pushTrigger.includes('".gitignore"'));
  assert.ok(pushTrigger.includes('"tests/**"'));
  assert.ok(pushTrigger.includes('".github/workflows/cloudflare.yml"'));
  assert.doesNotMatch(pullRequestTrigger, /paths-ignore/);
});

test("les PR documentaires conservent leurs vérifications et leur Preview", () => {
  assert.match(pullRequestTrigger, /types: \[opened, synchronize, reopened, labeled, closed\]/);
  assert.match(workflow, /github\.event_name == 'pull_request'/);
});
