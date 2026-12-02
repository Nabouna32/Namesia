import { unstable_cache } from "next/cache";
import { normalizeInstitutionalSettings, type InstitutionalSettingsDraft } from "@/lib/institutional-settings.mjs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type PublishedInstitutionalContent = {
  content: InstitutionalSettingsDraft;
  publishedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const loadPublishedInstitutionalContent = unstable_cache(
  async (): Promise<PublishedInstitutionalContent | null> => {
    try {
      const supabase = createSupabaseServerClient();
      const { data, error } = await supabase.rpc("get_public_institutional_content");
      if (error) {
        console.error("Impossible de lire le snapshot institutionnel public :", error.code);
        return null;
      }

      if (!isRecord(data) || typeof data.publishedAt !== "string") return null;

      const normalized = normalizeInstitutionalSettings(data.content ?? {});
      if (!normalized.ok) {
        console.error("Le snapshot institutionnel public ne respecte plus le contrat.");
        return null;
      }

      return {
        content: normalized.value,
        publishedAt: data.publishedAt
      };
    } catch (error) {
      console.error(
        "Le snapshot institutionnel public est momentanément indisponible :",
        error instanceof Error ? error.message : "unknown"
      );
      return null;
    }
  },
  ["institutional-public-content-v1"],
  {
    revalidate: 3600,
    tags: ["institutional-public-content"]
  }
);

export function getPublicInstitutionalContent() {
  return loadPublishedInstitutionalContent();
}
