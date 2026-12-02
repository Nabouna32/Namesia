import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InstitutionalPage } from "@/components/features/institutional/InstitutionalPage";
import { emailHref, institutionalField, compactInstitutionalFields } from "@/lib/institutional-page-fields";
import { getPublicInstitutionalContent } from "@/lib/institutional-public-content";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const published = await getPublicInstitutionalContent();
  if (!published) return { title: "À propos", robots: { index: false, follow: false } };

  return {
    title: `À propos de ${published.content.siteName}`,
    description: published.content.siteTagline,
    alternates: { canonical: "/a-propos" },
    openGraph: {
      title: `À propos de ${published.content.siteName}`,
      description: published.content.siteTagline,
      url: "/a-propos"
    }
  };
}

export default async function AboutPage() {
  const published = await getPublicInstitutionalContent();
  if (!published) notFound();

  const { content, publishedAt } = published;
  return (
    <InstitutionalPage
      title={`À propos de ${content.siteName}`}
      subtitle={content.siteTagline}
      introduction={content.aboutDescription}
      publishedAt={publishedAt}
      sections={[{
        title: "Contact",
        fields: compactInstitutionalFields(
          institutionalField("Contact public", content.publicContactEmail, emailHref(content.publicContactEmail))
        )
      }]}
    />
  );
}
