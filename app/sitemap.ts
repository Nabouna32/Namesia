import type { MetadataRoute } from "next";
import { getNamesSitemap } from "@/lib/names";
import {
  getAvailableInstitutionalPages,
  getPublicInstitutionalContent,
  INSTITUTIONAL_PUBLIC_PAGES
} from "@/lib/public-institutional-content";
import { siteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [names, publication] = await Promise.all([
    getNamesSitemap(),
    getPublicInstitutionalContent()
  ]);

  const institutionalPages = publication
    ? getAvailableInstitutionalPages(publication.content).map((page) => ({
      url: new URL(INSTITUTIONAL_PUBLIC_PAGES[page].path, siteUrl).toString(),
      lastModified: publication.publishedAt,
      changeFrequency: "yearly" as const,
      priority: 0.3
    }))
    : [];

  return [
    { url: new URL("/", siteUrl).toString(), changeFrequency: "weekly", priority: 1 },
    { url: new URL("/prenoms", siteUrl).toString(), changeFrequency: "weekly", priority: 0.9 },
    { url: new URL("/tendances", siteUrl).toString(), changeFrequency: "monthly", priority: 0.7 },
    ...names.map((name) => ({
      url: new URL(`/prenoms/${name.slug}`, siteUrl).toString(),
      lastModified: name.publishedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8
    })),
    ...institutionalPages
  ];
}
