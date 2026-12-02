import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import { getPublishedInstitutionalContent } from "@/lib/institutional-public-content";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Informations légales relatives à l'éditeur et à l'hébergement.",
  robots: { index: false, follow: false }
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function LegalNoticesPage() {
  const result = await getPublishedInstitutionalContent();
  const content = result.status === "published" ? result.content : null;

  return (
    <InstitutionalPublicPage
      title="Mentions légales"
      description="Informations légales relatives à l'éditeur, à la publication, à l'hébergement et aux droits."
      result={result}
      sections={[
        {
          title: "Éditeur",
          value: [content?.publisherType, content?.publisherName, content?.publisherAddress].filter(Boolean).join("\n")
        },
        {
          title: "Direction de la publication",
          value: [content?.publicationDirectorName, content?.publicationDirectorRole].filter(Boolean).join("\n")
        },
        {
          title: "Hébergement",
          value: [
            content?.hostingProviderName,
            content?.hostingProviderAddress,
            content?.hostingProviderPhone,
            content?.hostingProviderEmail
          ].filter(Boolean).join("\n")
        },
        { title: "Contact public", value: content?.publicContactEmail ?? "" },
        { title: "Propriété intellectuelle", value: content?.intellectualPropertyHolder ?? "" },
        { title: "Crédits et licences tierces", value: content?.thirdPartyCredits ?? "" }
      ]}
    />
  );
}
