import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  normalizeInstitutionalSettings,
  type InstitutionalSettingsDraft
} from "@/lib/institutional-settings.mjs";

export type PublishedInstitutionalContent =
  | { status: "published"; content: InstitutionalSettingsDraft }
  | { status: "unpublished" }
  | { status: "unavailable" };

export async function getPublishedInstitutionalContent(): Promise<PublishedInstitutionalContent> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_institutional_content");

  if (error) {
    console.error("Impossible de lire le contenu institutionnel publié :", error.code);
    return { status: "unavailable" };
  }

  if (data === null) return { status: "unpublished" };

  const normalized = normalizeInstitutionalSettings(data);
  if (!normalized.ok) {
    console.error("Le contenu institutionnel public ne respecte pas le contrat attendu.");
    return { status: "unavailable" };
  }

  return { status: "published", content: normalized.value };
}
