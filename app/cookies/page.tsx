import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import { getPublishedInstitutionalContent } from "@/lib/institutional-public-content";

export const metadata: Metadata = {
  title: "Cookies et traceurs",
  description: "Informations sur les cookies et traceurs effectivement utilisés.",
  robots: { index: false, follow: false }
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function CookiesPage() {
  const result = await getPublishedInstitutionalContent();
  const content = result.status === "published" ? result.content : null;

  return (
    <InstitutionalPublicPage
      title="Cookies et traceurs"
      description="Informations sur les cookies, traceurs et éventuels outils de mesure d'audience."
      result={result}
      sections={[
        { title: "Cookies et traceurs utilisés", value: content?.cookiesAndTrackers ?? "" }
      ]}
    />
  );
}
