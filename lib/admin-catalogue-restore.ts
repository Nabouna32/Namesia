export type AdminCatalogueBackupPreview = { exportedAt: string; nameCount: number; profileCount: number; associationCount: number };
export type AdminCatalogueRestoreResult = { namesRestored: number; namesSkipped: number; profilesRestored: number; associationsRestored: number };
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function isNonEmptyString(value: unknown): value is string { return typeof value === "string" && value.trim().length > 0; }
function hasExactKeys(value: Record<string, unknown>, required: string[], optional: string[] = []): boolean {
  return required.every((key) => key in value) && Object.keys(value).every((key) => required.includes(key) || optional.includes(key));
}
function isValidDate(value: unknown): value is string { return isNonEmptyString(value) && Number.isFinite(Date.parse(value)); }

export function parseAdminCatalogueBackup(value: unknown): AdminCatalogueBackupPreview {
  if (!isRecord(value) || !hasExactKeys(value, ["formatVersion","exportedAt","names"]) || value.formatVersion !== "1.0"
    || !isValidDate(value.exportedAt) || !Array.isArray(value.names) || value.names.length > 10_000) {
    throw new Error("Le fichier ne respecte pas le format de sauvegarde Namesia 1.0.");
  }
  const slugs = new Set<string>(); let profileCount = 0; let associationCount = 0;
  for (const [nameIndex,name] of value.names.entries()) {
    if (!isRecord(name) || !hasExactKeys(name,["slug","display_name","gender","profiles"]) || !isNonEmptyString(name.slug)
      || !isNonEmptyString(name.display_name) || !["feminin","masculin","mixte","inconnu"].includes(String(name.gender))
      || !Array.isArray(name.profiles)) throw new Error(`L’identité du prénom ${nameIndex+1} est invalide.`);
    if (slugs.has(name.slug)) throw new Error(`Le slug « ${name.slug} » apparaît plusieurs fois dans la sauvegarde.`);
    slugs.add(name.slug);
    const versions = new Set<number>(); let publishedCount = 0;
    for (const [profileIndex,profile] of name.profiles.entries()) {
      if (!isRecord(profile) || !hasExactKeys(profile,["version","schema_version","status","created_at","content"],["published_at"])
        || typeof profile.version !== "number" || !Number.isSafeInteger(profile.version) || profile.version < 1
        || !isNonEmptyString(profile.schema_version) || !["brouillon","publie","archive"].includes(String(profile.status))
        || !isValidDate(profile.created_at) || ("published_at" in profile && profile.published_at !== null && !isValidDate(profile.published_at))
        || !isRecord(profile.content) || !hasExactKeys(profile.content,["introduction","symbolic_associations"],["origin","history","usage"])
        || !isNonEmptyString(profile.content.introduction) || !Array.isArray(profile.content.symbolic_associations)
        || profile.content.symbolic_associations.length > 12) throw new Error(`La version ${profileIndex+1} du prénom ${name.slug} est invalide.`);
      if (versions.has(profile.version)) throw new Error(`Le prénom ${name.slug} contient plusieurs versions portant le numéro ${profile.version}.`);
      versions.add(profile.version);
      if (profile.status === "publie") { publishedCount += 1; if (publishedCount > 1 || !isValidDate(profile.published_at)) throw new Error(`Le prénom ${name.slug} contient un état de publication incohérent.`); }
      for (const key of ["origin","history","usage"] as const) if (key in profile.content && typeof profile.content[key] !== "string") throw new Error(`Le champ ${key} de la version ${profile.version} est invalide.`);
      for (const [associationIndex,association] of profile.content.symbolic_associations.entries()) {
        if (!isRecord(association) || !hasExactKeys(association,["category","value","context_note"])
          || !isNonEmptyString(association.category) || !isNonEmptyString(association.value) || !isNonEmptyString(association.context_note))
          throw new Error(`L’association ${associationIndex+1} de la version ${profile.version} est invalide.`);
        associationCount += 1;
      }
      profileCount += 1;
    }
  }
  return { exportedAt:value.exportedAt,nameCount:value.names.length,profileCount,associationCount };
}

export function parseAdminCatalogueRestoreResult(value: unknown, expectedNames: number): AdminCatalogueRestoreResult {
  if (!isRecord(value)) throw new Error("La réponse de restauration du catalogue est invalide.");
  const namesRestored = value.namesRestored;
  const namesSkipped = value.namesSkipped;
  const profilesRestored = value.profilesRestored;
  const associationsRestored = value.associationsRestored;
  const isCount = (count: unknown): count is number => typeof count === "number" && Number.isSafeInteger(count) && count >= 0;
  if (!isCount(namesRestored) || !isCount(namesSkipped) || !isCount(profilesRestored) || !isCount(associationsRestored))
    throw new Error("La réponse de restauration du catalogue est invalide.");
  if (namesRestored + namesSkipped !== expectedNames) throw new Error("La réponse de restauration du catalogue est incomplète.");
  return { namesRestored, namesSkipped, profilesRestored, associationsRestored };
}