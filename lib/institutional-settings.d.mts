export type InstitutionalSettingsKey =
  | "siteName"
  | "siteTagline"
  | "aboutDescription"
  | "publisherType"
  | "publisherName"
  | "publisherAddress"
  | "publicationDirectorName"
  | "publicationDirectorRole"
  | "hostingProviderName"
  | "hostingProviderAddress"
  | "hostingProviderPhone"
  | "hostingProviderEmail"
  | "publicContactEmail"
  | "intellectualPropertyHolder"
  | "thirdPartyCredits"
  | "privacyController"
  | "privacyContactEmail"
  | "dpoName"
  | "dpoEmail"
  | "processingPurposes"
  | "dataCategories"
  | "retentionPeriods"
  | "rightsExerciseChannel"
  | "thirdPartyProcessors"
  | "cookiesAndTrackers";

export type InstitutionalSettingsDraft = Record<InstitutionalSettingsKey, string>;

export type InstitutionalSettingField = {
  key: InstitutionalSettingsKey;
  label: string;
  maxLength: number;
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  multiline?: boolean;
  rows?: number;
  supportingText: string;
};

export type InstitutionalSettingsGroup = {
  id: string;
  title: string;
  description: string;
  fields: readonly InstitutionalSettingField[];
};

export const INSTITUTIONAL_SETTINGS_GROUPS: readonly InstitutionalSettingsGroup[];
export const INSTITUTIONAL_PUBLICATION_REQUIRED_KEYS: readonly InstitutionalSettingsKey[];

export function createEmptyInstitutionalSettings(): InstitutionalSettingsDraft;

export function normalizeInstitutionalSettings(
  input: unknown
): { ok: true; value: InstitutionalSettingsDraft } | { ok: false; error: string };

export function getInstitutionalPublicationMissingFields(input: unknown): string[];
