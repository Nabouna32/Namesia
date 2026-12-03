import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import {
  getInstitutionalPageMetadata,
  getPublicInstitutionalContent
} from "@/lib/public-institutional-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return getInstitutionalPageMetadata("privacy");
}

export default async function PrivacyPage() {
  const publication = await getPublicInstitutionalContent();
  return <InstitutionalPublicPage page="privacy" publication={publication} />;
}
