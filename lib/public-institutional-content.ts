import { cache } from "react";
import type { Metadata } from "next";
import {
  normalizeInstitutionalSettings,
  type InstitutionalSettingsDraft,
  type InstitutionalSettingsKey
} from "@/lib/institutional-settings.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type InstitutionalField = {
  key: InstitutionalSettingsKey;
  label: string;
};

type InstitutionalSection = {
  title: string;
  fields: readonly InstitutionalField[];
};

type InstitutionalPageDefinition = {
  path: string;
  title: string;
  description: string;
  requiredKeys: readonly InstitutionalSettingsKey[];
  sections: readonly InstitutionalSection[];
};

export type InstitutionalPageKey = "about" | "legal" | "privacy";

export type PublicInstitutionalContent = {
  content: InstitutionalSettingsDraft;
  publishedAt: string;
};

export const INSTITUTIONAL_PUBLIC_PAGES: Record<InstitutionalPageKey, InstitutionalPageDefinition> = {
  about: {
    path: "/a-propos",
    title: "À propos",
    description: "Présentation de Namesia et de son service.",
    requiredKeys: ["siteName", "siteTagline", "aboutDescription"],
    sections: [
      {
        title: "Présentation",
        fields: [
          { key: "siteName", label: "Nom du service" },
          { key: "siteTagline", label: "En quelques mots" },
          { key: "aboutDescription", label: "À propos de Namesia" }
        ]
      },
      {
        title: "Contact",
        fields: [{ key: "publicContactEmail", label: "Contact public" }]
      }
    ]
  },
  legal: {
    path: "/mentions-legales",
    title: "Mentions légales",
    description: "Informations relatives à l'éditeur, à la publication et à l'hébergement de Namesia.",
    requiredKeys: [
      "publisherType",
      "publisherName",
      "publisherAddress",
      "publicationDirectorName",
      "publicationDirectorRole",
      "hostingProviderName",
      "hostingProviderAddress",
      "publicContactEmail",
      "intellectualPropertyHolder",
      "thirdPartyCredits"
    ],
    sections: [
      {
        title: "Éditeur du site",
        fields: [
          { key: "publisherType", label: "Qualité ou forme juridique" },
          { key: "publisherName", label: "Éditeur" },
          { key: "publisherAddress", label: "Adresse" },
          { key: "publicContactEmail", label: "Contact" }
        ]
      },
      {
        title: "Directeur de publication",
        fields: [
          { key: "publicationDirectorName", label: "Nom" },
          { key: "publicationDirectorRole", label: "Qualité" }
        ]
      },
      {
        title: "Hébergement",
        fields: [
          { key: "hostingProviderName", label: "Hébergeur" },
          { key: "hostingProviderAddress", label: "Adresse" },
          { key: "hostingProviderPhone", label: "Téléphone" },
          { key: "hostingProviderEmail", label: "E-mail" }
        ]
      },
      {
        title: "Propriété intellectuelle et crédits",
        fields: [
          { key: "intellectualPropertyHolder", label: "Titulaire des droits" },
          { key: "thirdPartyCredits", label: "Crédits et licences tierces" }
        ]
      }
    ]
  },
  privacy: {
    path: "/confidentialite",
    title: "Confidentialité",
    description: "Informations sur les traitements de données personnelles et les traceurs de Namesia.",
    requiredKeys: [
      "privacyController",
      "privacyContactEmail",
      "processingPurposes",
      "dataCategories",
      "retentionPeriods",
      "rightsExerciseChannel",
      "thirdPartyProcessors",
      "cookiesAndTrackers"
    ],
    sections: [
      {
        title: "Responsable et contact",
        fields: [
          { key: "privacyController", label: "Responsable du traitement" },
          { key: "privacyContactEmail", label: "Contact confidentialité" },
          { key: "dpoName", label: "Délégué à la protection des données" },
          { key: "dpoEmail", label: "E-mail du DPO" }
        ]
      },
      {
        title: "Traitements de données",
        fields: [
          { key: "processingPurposes", label: "Finalités" },
          { key: "dataCategories", label: "Catégories de données" },
          { key: "retentionPeriods", label: "Durées et critères de conservation" },
          { key: "thirdPartyProcessors", label: "Sous-traitants et services tiers" }
        ]
      },
      {
        title: "Exercice des droits",
        fields: [{ key: "rightsExerciseChannel", label: "Comment exercer vos droits" }]
      },
      {
        title: "Cookies et traceurs",
        fields: [{ key: "cookiesAndTrackers", label: "Cookies, traceurs et mesure d'audience" }]
      }
    ]
  }
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export const getPublicInstitutionalContent = cache(async (): Promise<PublicInstitutionalContent | null> => {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_institutional_content");
  if (error) throw new Error("Impossible de charger les informations institutionnelles publiées.");
  if (data === null) return null;
  if (!isRecord(data) || typeof data.publishedAt !== "string") {
    throw new Error("La publication institutionnelle retournée est invalide.");
  }

  const publishedAt = new Date(data.publishedAt);
  if (Number.isNaN(publishedAt.getTime())) {
    throw new Error("La date de publication institutionnelle est invalide.");
  }

  const normalized = normalizeInstitutionalSettings(data.content);
  if (!normalized.ok) throw new Error(normalized.error);

  return { content: normalized.value, publishedAt: data.publishedAt };
});

export function isInstitutionalPageComplete(
  page: InstitutionalPageKey,
  content: InstitutionalSettingsDraft
) {
  return INSTITUTIONAL_PUBLIC_PAGES[page].requiredKeys.every((key) => content[key].length > 0);
}

export function getAvailableInstitutionalPages(content: InstitutionalSettingsDraft) {
  return (Object.keys(INSTITUTIONAL_PUBLIC_PAGES) as InstitutionalPageKey[])
    .filter((page) => isInstitutionalPageComplete(page, content));
}

export async function getInstitutionalPageMetadata(page: InstitutionalPageKey): Promise<Metadata> {
  const definition = INSTITUTIONAL_PUBLIC_PAGES[page];
  const publication = await getPublicInstitutionalContent();
  const isPublished = publication !== null && isInstitutionalPageComplete(page, publication.content);

  return {
    title: definition.title,
    description: definition.description,
    robots: isPublished ? { index: true, follow: true } : { index: false, follow: false },
    ...(isPublished ? { alternates: { canonical: definition.path } } : {})
  };
}
