const groups = [
  {
    id: "identity",
    title: "Identité et présentation",
    description: "Informations éditoriales générales. Laissez vide ce qui n'est pas encore confirmé.",
    fields: [
      { key: "siteName", label: "Nom public du site", maxLength: 120, supportingText: "Exemple fictif : « Nom du service » — indiquez la dénomination réellement utilisée." },
      { key: "siteTagline", label: "Phrase de présentation", maxLength: 200, supportingText: "Exemple fictif : une phrase courte décrivant uniquement le service réel." },
      { key: "aboutDescription", label: "Présentation du service", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple fictif : fonctionnalités réellement disponibles, public visé et limites connues." }
    ]
  },
  {
    id: "publisher",
    title: "Éditeur et publication",
    description: "Ne renseignez que l'identité juridique exacte et la personne effectivement désignée.",
    fields: [
      { key: "publisherType", label: "Qualité ou forme juridique de l'éditeur", maxLength: 80, supportingText: "Exemple : personne physique, société ou association — à confirmer juridiquement." },
      { key: "publisherName", label: "Nom ou dénomination de l'éditeur", maxLength: 200, supportingText: "Exemple fictif : dénomination légale complète de l'éditeur." },
      { key: "publisherAddress", label: "Adresse de l'éditeur", maxLength: 1000, multiline: true, rows: 3, supportingText: "Exemple fictif : adresse légale complète, avec pays." },
      { key: "publicationDirectorName", label: "Directeur ou directrice de publication", maxLength: 200, supportingText: "Exemple fictif : prénom et nom de la personne réellement désignée." },
      { key: "publicationDirectorRole", label: "Qualité du directeur de publication", maxLength: 120, supportingText: "Exemple : représentant légal ou responsable éditorial, selon la désignation réelle." }
    ]
  },
  {
    id: "hosting",
    title: "Hébergement et contact",
    description: "Indiquez le prestataire contractuel et des coordonnées publiques vérifiées.",
    fields: [
      { key: "hostingProviderName", label: "Hébergeur", maxLength: 200, supportingText: "Exemple fictif : raison sociale exacte de l'hébergeur contractuel." },
      { key: "hostingProviderAddress", label: "Adresse de l'hébergeur", maxLength: 1000, multiline: true, rows: 3, supportingText: "Exemple fictif : adresse légale publiée par le prestataire." },
      { key: "hostingProviderPhone", label: "Téléphone de l'hébergeur", type: "tel", autoComplete: "tel", maxLength: 80, supportingText: "Exemple fictif : numéro officiel de l'entité hébergeuse ou de son support." },
      { key: "hostingProviderEmail", label: "E-mail de l'hébergeur", type: "email", autoComplete: "email", maxLength: 254, supportingText: "Exemple fictif : adresse officielle de contact de l'hébergeur." },
      { key: "publicContactEmail", label: "E-mail de contact public", type: "email", autoComplete: "email", maxLength: 254, supportingText: "Exemple fictif : contact@votre-domaine.fr — adresse réelle et contrôlée." }
    ]
  },
  {
    id: "intellectual-property",
    title: "Propriété intellectuelle",
    description: "Décrivez uniquement les droits et contenus tiers effectivement utilisés.",
    fields: [
      { key: "intellectualPropertyHolder", label: "Titulaire des droits", maxLength: 300, supportingText: "Exemple fictif : nom exact de la personne ou entité titulaire des droits." },
      { key: "thirdPartyCredits", label: "Crédits, sources et licences tierces", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple fictif : auteurs, sources et licences des images, polices ou données réellement utilisées." }
    ]
  },
  {
    id: "privacy",
    title: "Données personnelles et confidentialité",
    description: "Les finalités, catégories et durées doivent correspondre aux traitements réellement présents dans Namesia.",
    fields: [
      { key: "privacyController", label: "Responsable du traitement", maxLength: 300, supportingText: "Exemple : personne ou entité qui détermine les finalités et les moyens des traitements." },
      { key: "privacyContactEmail", label: "Contact confidentialité", type: "email", autoComplete: "email", maxLength: 254, supportingText: "Exemple fictif : confidentialite@votre-domaine.fr — adresse réelle." },
      { key: "dpoName", label: "Délégué à la protection des données (DPO)", maxLength: 200, supportingText: "Si aucun DPO n'est désigné, laissez vide ; n'en inventez pas." },
      { key: "dpoEmail", label: "E-mail du DPO", type: "email", autoComplete: "email", maxLength: 254, supportingText: "À renseigner uniquement si un DPO est effectivement désigné." },
      { key: "processingPurposes", label: "Finalités des traitements", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple : création de compte, favoris ou modération — uniquement si ces traitements sont actifs." },
      { key: "dataCategories", label: "Catégories de données traitées", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple : données de compte, contributions et données techniques — à vérifier dans le schéma réel." },
      { key: "retentionPeriods", label: "Durées et critères de conservation", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple : durée et critères par catégorie, après vérification des règles réellement appliquées." },
      { key: "rightsExerciseChannel", label: "Canal d'exercice des droits", maxLength: 1000, multiline: true, rows: 3, supportingText: "Exemple fictif : adresse ou formulaire réellement surveillé pour recevoir les demandes." },
      { key: "thirdPartyProcessors", label: "Sous-traitants et services tiers", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple : prestataires réellement utilisés, traitements confiés et pays — vérifier les contrats." }
    ]
  },
  {
    id: "cookies",
    title: "Cookies et traceurs",
    description: "Ne décrivez que les cookies et traceurs effectivement activés.",
    fields: [
      { key: "cookiesAndTrackers", label: "Cookies, traceurs et mesure d'audience", maxLength: 5000, multiline: true, rows: 4, supportingText: "Exemple : cookies techniques et éventuels traceurs d'audience réellement actifs ; ne rien déclarer par supposition." }
    ]
  }
];

const fields = groups.flatMap((group) => group.fields);
const publicationRequiredKeys = new Set([
  "siteName",
  "siteTagline",
  "aboutDescription",
  "publisherType",
  "publisherName",
  "publisherAddress",
  "publicationDirectorName",
  "publicationDirectorRole",
  "hostingProviderName",
  "hostingProviderAddress",
  "publicContactEmail",
  "intellectualPropertyHolder",
  "privacyController",
  "privacyContactEmail",
  "processingPurposes",
  "dataCategories",
  "retentionPeriods",
  "rightsExerciseChannel",
  "thirdPartyProcessors",
  "cookiesAndTrackers"
]);
for (const field of fields) {
  field.requiredForPublication = publicationRequiredKeys.has(field.key);
}
const keys = fields.map((field) => field.key);
const fieldByKey = new Map(fields.map((field) => [field.key, field]));
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const INSTITUTIONAL_SETTINGS_GROUPS = groups;

export function createEmptyInstitutionalSettings() {
  return Object.fromEntries(keys.map((key) => [key, ""]));
}

export function normalizeInstitutionalSettings(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Le contenu doit être un objet." };
  }

  const unknownKey = Object.keys(input).find((key) => !fieldByKey.has(key));
  if (unknownKey) {
    return { ok: false, error: "Le contenu contient un champ non autorisé." };
  }

  const value = createEmptyInstitutionalSettings();

  for (const key of keys) {
    const raw = input[key];
    if (raw === undefined || raw === null) continue;
    if (typeof raw !== "string") {
      return { ok: false, error: "Chaque champ doit contenir du texte." };
    }

    const normalized = raw.trim();
    const field = fieldByKey.get(key);
    if (normalized.length > field.maxLength) {
      return { ok: false, error: `Le champ « ${field.label} » dépasse ${field.maxLength} caractères.` };
    }
    if (field.type === "email" && normalized && !emailPattern.test(normalized)) {
      return { ok: false, error: `L'adresse e-mail du champ « ${field.label} » est invalide.` };
    }

    value[key] = normalized;
  }

  return { ok: true, value };
}

export function getInstitutionalPublicationReadiness(input) {
  const normalized = normalizeInstitutionalSettings(input);
  if (!normalized.ok) return { ok: false, missing: [], error: normalized.error };

  const missing = fields
    .filter((field) => field.requiredForPublication && !normalized.value[field.key])
    .map((field) => field.label);

  if (!normalized.value.hostingProviderPhone && !normalized.value.hostingProviderEmail) {
    missing.push("Téléphone ou e-mail de l'hébergeur");
  }

  const hasDpoName = Boolean(normalized.value.dpoName);
  const hasDpoEmail = Boolean(normalized.value.dpoEmail);
  if (hasDpoName !== hasDpoEmail) {
    missing.push("Nom et e-mail du DPO (à renseigner ensemble)");
  }

  return { ok: missing.length === 0, missing };
}
