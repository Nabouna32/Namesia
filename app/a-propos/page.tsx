import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import { getPublishedInstitutionalContent } from "@/lib/institutional-public-content";

export const metadata: Metadata = {
  title: "À propos",
  description: "Présentation institutionnelle du service.",
  robots: { index: false, follow: false }
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AboutPage() {
  const result = await getPublishedInstitutionalContent();
  const content = result.status === "published" ? result.content : null;

  return (
    <InstitutionalPublicPage
      title="À propos"
      description="Présentation institutionnelle du service et de son éditeur."
      result={result}
      sections={[
        { title: "Nom public", value: content?.siteName ?? "" },
        { title: "Présentation courte", value: content?.siteTagline ?? "" },
        { title: "Présentation du service", value: content?.aboutDescription ?? "" }
      ]}
    />
  );
}
