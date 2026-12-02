import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InstitutionalPage } from "@/components/features/institutional/InstitutionalPage";
import { compactInstitutionalFields, emailHref, institutionalField } from "@/lib/institutional-page-fields";
import { getPublicInstitutionalContent } from "@/lib/institutional-public-content";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const published = await getPublicInstitutionalContent();
  if (!published) return { title: "Confidentialité", robots: { index: false, follow: false } };

  return {
    title: "Confidentialité",
    description: `Informations sur les données personnelles et la confidentialité de ${published.content.siteName}.`,
    alternates: { canonical: "/confidentialite" },
    openGraph: { title: "Confidentialité", url: "/confidentialite" }
  };
}

export default async function PrivacyPage() {
  const published = await getPublicInstitutionalContent();
  if (!published) notFound();

  const { content, publishedAt } = published;
  return (
    <InstitutionalPage
      title="Confidentialité"
      subtitle={content.siteName}
      publishedAt={publishedAt}
      sections={[
        {
          title: "Responsable du traitement",
          fields: compactInstitutionalFields(
            institutionalField("Responsable", content.privacyController),
            institutionalField("Contact confidentialité", content.privacyContactEmail, emailHref(content.privacyContactEmail))
          )
        },
        {
          title: "Délégué à la protection des données",
          fields: compactInstitutionalFields(
            institutionalField("DPO", content.dpoName),
            institutionalField("E-mail", content.dpoEmail, emailHref(content.dpoEmail))
          )
        },
        {
          title: "Finalités des traitements",
          fields: compactInstitutionalFields(
            institutionalField("Finalités", content.processingPurposes)
          )
        },
        {
          title: "Catégories de données",
          fields: compactInstitutionalFields(
            institutionalField("Données traitées", content.dataCategories)
          )
        },
        {
          title: "Durées de conservation",
          fields: compactInstitutionalFields(
            institutionalField("Durées et critères", content.retentionPeriods)
          )
        },
        {
          title: "Exercice des droits",
          fields: compactInstitutionalFields(
            institutionalField("Canal de contact", content.rightsExerciseChannel)
          )
        },
        {
          title: "Sous-traitants et services tiers",
          fields: compactInstitutionalFields(
            institutionalField("Prestataires et traitements confiés", content.thirdPartyProcessors)
          )
        },
        {
          title: "Cookies et traceurs",
          fields: compactInstitutionalFields(
            institutionalField("Cookies, traceurs et mesure d'audience", content.cookiesAndTrackers)
          )
        }
      ]}
    />
  );
}
