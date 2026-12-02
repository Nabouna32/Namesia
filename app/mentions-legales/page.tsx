import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InstitutionalPage } from "@/components/features/institutional/InstitutionalPage";
import { compactInstitutionalFields, emailHref, institutionalField, phoneHref } from "@/lib/institutional-page-fields";
import { getPublicInstitutionalContent } from "@/lib/institutional-public-content";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const published = await getPublicInstitutionalContent();
  if (!published) return { title: "Mentions légales", robots: { index: false, follow: false } };

  return {
    title: "Mentions légales",
    description: `Informations légales de ${published.content.siteName}.`,
    alternates: { canonical: "/mentions-legales" },
    openGraph: { title: "Mentions légales", url: "/mentions-legales" }
  };
}

export default async function LegalNoticePage() {
  const published = await getPublicInstitutionalContent();
  if (!published) notFound();

  const { content, publishedAt } = published;
  return (
    <InstitutionalPage
      title="Mentions légales"
      subtitle={content.siteName}
      publishedAt={publishedAt}
      sections={[
        {
          title: "Éditeur",
          fields: compactInstitutionalFields(
            institutionalField("Qualité ou forme juridique", content.publisherType),
            institutionalField("Nom ou dénomination", content.publisherName),
            institutionalField("Adresse", content.publisherAddress)
          )
        },
        {
          title: "Direction de la publication",
          fields: compactInstitutionalFields(
            institutionalField("Directeur ou directrice", content.publicationDirectorName),
            institutionalField("Qualité", content.publicationDirectorRole)
          )
        },
        {
          title: "Hébergement",
          fields: compactInstitutionalFields(
            institutionalField("Hébergeur", content.hostingProviderName),
            institutionalField("Adresse", content.hostingProviderAddress),
            institutionalField("Téléphone", content.hostingProviderPhone, phoneHref(content.hostingProviderPhone)),
            institutionalField("E-mail", content.hostingProviderEmail, emailHref(content.hostingProviderEmail))
          )
        },
        {
          title: "Contact public",
          fields: compactInstitutionalFields(
            institutionalField("E-mail", content.publicContactEmail, emailHref(content.publicContactEmail))
          )
        },
        {
          title: "Propriété intellectuelle",
          fields: compactInstitutionalFields(
            institutionalField("Titulaire des droits", content.intellectualPropertyHolder),
            institutionalField("Crédits, sources et licences", content.thirdPartyCredits)
          )
        }
      ]}
    />
  );
}
