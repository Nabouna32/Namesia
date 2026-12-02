export type AdminBatchImportResult = {
  profileId: string;
  version: number;
  slug: string;
  displayName: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function parseAdminBatchImportResult(value: unknown, expectedCount: number): AdminBatchImportResult[] {
  if (!Number.isSafeInteger(expectedCount) || expectedCount < 1 || expectedCount > 20) {
    throw new Error("Le nombre de fiches attendu pour l'import est invalide.");
  }

  if (!isRecord(value) || !Array.isArray(value.imports) || value.imports.length !== expectedCount) {
    throw new Error("La réponse de l'import par lot est incomplète.");
  }

  return value.imports.map((entry, index) => {
    if (!isRecord(entry)
      || !isNonEmptyString(entry.profileId)
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(entry.profileId)
      || typeof entry.version !== "number"
      || !Number.isSafeInteger(entry.version)
      || entry.version < 1
      || !isNonEmptyString(entry.slug)
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug)
      || !isNonEmptyString(entry.displayName)) {
      throw new Error(`La fiche ${index + 1} retournée par l'import est invalide.`);
    }

    return {
      profileId: entry.profileId,
      version: entry.version,
      slug: entry.slug,
      displayName: entry.displayName
    };
  });
}
