import sodium from "libsodium-wrappers";
import { githubApiRequest, namesiaRepositoryPath } from "./github";

interface GitHubPublicKey {
  key: string;
  key_id: string;
}

interface GitHubSecretMetadata {
  name: string;
  created_at?: string;
  updated_at?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateSecretName(name: string): string {
  const normalized = name.trim();
  if (!/^[A-Z_][A-Z0-9_]{0,254}$/.test(normalized)) {
    throw new TypeError("GitHub Actions secret names must use uppercase letters, digits and underscores");
  }
  if (/^(GITHUB_|ACTIONS_|RUNNER_)/.test(normalized)) {
    throw new TypeError("This secret name uses a reserved GitHub Actions prefix");
  }
  return normalized;
}

function getSecretMetadata(value: unknown): GitHubSecretMetadata[] {
  if (!isRecord(value) || !Array.isArray(value.secrets)) return [];
  return value.secrets.flatMap((item) => {
    if (!isRecord(item) || typeof item.name !== "string") return [];
    return [{
      name: item.name,
      ...(typeof item.created_at === "string" ? { created_at: item.created_at } : {}),
      ...(typeof item.updated_at === "string" ? { updated_at: item.updated_at } : {})
    }];
  });
}

export async function listGitHubActionSecrets(env: Env): Promise<{
  total_count: number;
  secrets: GitHubSecretMetadata[];
}> {
  const response = await githubApiRequest(
    env,
    "GET",
    `${namesiaRepositoryPath(env)}/actions/secrets?per_page=100`,
    undefined,
    "github_list_action_secrets"
  );
  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} while listing Actions secrets`);
  }

  const secrets = getSecretMetadata(response.body);
  const totalCount =
    isRecord(response.body) && typeof response.body.total_count === "number"
      ? response.body.total_count
      : secrets.length;

  return { total_count: totalCount, secrets };
}

export async function setGitHubActionSecret(
  env: Env,
  name: string,
  value: string
): Promise<{ name: string; updated: true; status: number }> {
  const normalizedName = validateSecretName(name);
  if (!value) throw new TypeError("A non-empty secret value is required");
  if (new TextEncoder().encode(value).byteLength > 48 * 1024) {
    throw new RangeError("GitHub Actions secrets are limited to 48 KiB");
  }

  const keyResponse = await githubApiRequest(
    env,
    "GET",
    `${namesiaRepositoryPath(env)}/actions/secrets/public-key`,
    undefined,
    "github_set_action_secret"
  );
  if (!keyResponse.ok || !isRecord(keyResponse.body)) {
    throw new Error(`GitHub returned ${keyResponse.status} while retrieving the repository public key`);
  }

  const publicKey = keyResponse.body as unknown as GitHubPublicKey;
  if (typeof publicKey.key !== "string" || typeof publicKey.key_id !== "string") {
    throw new Error("GitHub returned an invalid repository public key");
  }

  await sodium.ready;
  const keyBytes = sodium.from_base64(publicKey.key, sodium.base64_variants.ORIGINAL);
  const messageBytes = sodium.from_string(value);
  let encryptedValue: string;
  try {
    const encryptedBytes = sodium.crypto_box_seal(messageBytes, keyBytes);
    encryptedValue = sodium.to_base64(
      encryptedBytes,
      sodium.base64_variants.ORIGINAL
    );
    sodium.memzero(encryptedBytes);
  } finally {
    sodium.memzero(messageBytes);
  }

  const response = await githubApiRequest(
    env,
    "PUT",
    `${namesiaRepositoryPath(env)}/actions/secrets/${encodeURIComponent(normalizedName)}`,
    {
      encrypted_value: encryptedValue,
      key_id: publicKey.key_id
    },
    "github_set_action_secret"
  );

  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} while updating the Actions secret`);
  }

  return { name: normalizedName, updated: true, status: response.status };
}

export async function deleteGitHubActionSecret(
  env: Env,
  name: string
): Promise<{ name: string; deleted: true; status: number }> {
  const normalizedName = validateSecretName(name);
  const response = await githubApiRequest(
    env,
    "DELETE",
    `${namesiaRepositoryPath(env)}/actions/secrets/${encodeURIComponent(normalizedName)}`,
    undefined,
    "github_delete_action_secret"
  );

  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} while deleting the Actions secret`);
  }

  return { name: normalizedName, deleted: true, status: response.status };
}
