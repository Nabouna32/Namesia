import type { Metadata } from "next";
import { InstitutionalPublicPage } from "@/components/features/institutional/InstitutionalPublicPage";
import {
  getInstitutionalPageMetadata,
  getPublicInstitutionalContent
} from "@/lib/public-institutional-content";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return getInstitutionalPageMetadata("legal");
}

export default async function LegalNoticePage() {
  const publication = await getPublicInstitutionalContent();
  return <InstitutionalPublicPage page="legal" publication={publication} />;
}
