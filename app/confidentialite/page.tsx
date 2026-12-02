import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import { getPublishedInstitutionalContent } from "@/lib/institutional-public-content";

export const metadata: Metadata = {
  title: "Confidentialité",
  description: "Informations relatives aux traitements de données personnelles.",
  robots: { index: false, follow: false }
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PrivacyPage() {
  const result = await getPublishedInstitutionalContent();
  const content = result.status === "published" ? result.content : null;

  return (
    <InstitutionalPublicPage
      title="Confidentialité"
      description="Informations relatives au responsable du traitement, aux données et à l'exercice des droits."
      result={result}
      sections={[
        { title: "Responsable du traitement", value: content?.privacyController ?? "" },
        { title: "Contact confidentialité", value: content?.privacyContactEmail ?? "" },
        {
          title: "Délégué à la protection des données",
          value: [content?.dpoName, content?.dpoEmail].filter(Boolean).join("\n")
        },
        { title: "Finalités des traitements", value: content?.processingPurposes ?? "" },
        { title: "Catégories de données", value: content?.dataCategories ?? "" },
        { title: "Durées et critères de conservation", value: content?.retentionPeriods ?? "" },
        { title: "Exercice des droits", value: content?.rightsExerciseChannel ?? "" },
        { title: "Sous-traitants et services tiers", value: content?.thirdPartyProcessors ?? "" }
      ]}
    />
  );
}
