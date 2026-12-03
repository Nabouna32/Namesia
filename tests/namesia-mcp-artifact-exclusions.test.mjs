import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const workflow = readFileSync(new URL("../.github/workflows/mcp-runner.yml", import.meta.url), "utf8");
const tarCommand = workflow.match(/tar -czf artifacts\\/workspace\\.tar\\.gz \\\\\n([\\s\\S]*?)\\n\\s+\\./);

assert.ok(tarCommand, "The runner workflow must define a workspace archive command");

const excludePatterns = [...tarCommand[1].matchAll(/--exclude='([^']+)'/g)].map((match) => match[1]);

test("MCP workspace archives exclude nested credential files and directories", () => {
  const root = mkdtempSync(join(tmpdir(), "namesia-mcp-artifact-"));
  const workspace = join(root, "workspace");
  const archive = join(root, "workspace.tar.gz");
  const secretFiles = [
    ".env",
    ".env.local",
    "nested/.env.production",
    ".npmrc",
    "nested/.npmrc",
    ".pypirc",
    "nested/.pypirc",
    ".netrc",
    "nested/.netrc",
    ".git-credentials",
    "nested/.git-credentials",
    ".ssh/id_rsa",
    "nested/.ssh/id_ed25519",
    ".aws/credentials",
    "nested/.aws/config",
    ".kube/config",
    "nested/.kube/config",
    ".azure/credentials",
    "nested/.azure/credentials",
    ".docker/config.json",
    "nested/.docker/config.json",
    ".config/gcloud/application_default_credentials.json",
    "nested/.config/gcloud/credentials.json",
    ".terraform.d/credentials.tfrc.json",
    "nested/.terraform.d/credentials.tfrc.json",
    "credentials",
    "nested/credentials",
    "credentials.json",
    "nested/credentials.json",
    "id_rsa",
    "nested/id_rsa",
    "id_ed25519",
    "nested/id_ed25519",
    "nested/private.pem",
    "nested/private.key",
    "nested/certificate.p12",
    "nested/certificate.pfx",
    "nested/certificate.jks",
    "nested/certificate.keystore",
    "nested/terraform.tfstate"
  ];

  try {
    mkdirSync(workspace, { recursive: true });
    for (const relativePath of [...secretFiles, "src/index.ts"]) {
      const filePath = join(workspace, relativePath);
      mkdirSync(join(filePath, ".."), { recursive: true });
      writeFileSync(filePath, "fixture");
    }

    execFileSync("tar", [
      "-czf",
      archive,
      ...excludePatterns.flatMap((pattern) => ["--exclude", pattern]),
      "-C",
      workspace,
      "."
    ]);

    const entries = execFileSync("tar", ["-tzf", archive], { encoding: "utf8" })
      .split("\n")
      .map((entry) => entry.replace(/^\\.\\//, ""))
      .filter(Boolean);

    for (const secretPath of secretFiles) {
      assert.equal(entries.includes(secretPath), false, `Sensitive path was archived: ${secretPath}`);
    }

    assert.ok(entries.includes("src/index.ts"), "Ordinary workspace files must remain available");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
