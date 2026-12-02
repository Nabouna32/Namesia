import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createSupabaseSessionClient } from "@/lib/supabase/session";
import { normalizeInstitutionalSettings } from "@/lib/institutional-settings.mjs";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const responseHeaders = { "Cache-Control": "no-store, private" };

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: responseHeaders });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) return jsonResponse({ error: access.error.message }, access.error.status);

  if (process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview") {
    return jsonResponse({ error: "Le brouillon institutionnel est accessible uniquement depuis la production." }, 409);
  }

  let supabase: Awaited<ReturnType<typeof createSupabaseSessionClient>>;
  try {
    supabase = await createSupabaseSessionClient(new URL(request.url).origin);
  } catch {
    return jsonResponse({ error: "Service momentanément indisponible." }, 503);
  }

  const { data, error } = await supabase.rpc("get_admin_institutional_settings");
  if (error) {
    console.error("Impossible de lire le brouillon institutionnel :", error.code);
    return jsonResponse({ error: "Les informations institutionnelles sont indisponibles." }, 500);
  }

  if (!isRecord(data)) {
    return jsonResponse({ error: "La réponse des paramètres institutionnels est invalide." }, 500);
  }

  const normalized = normalizeInstitutionalSettings(data.content ?? {});
  if (!normalized.ok) {
    console.error("Le brouillon institutionnel stocké ne respecte plus le contrat.");
    return jsonResponse({ error: "Le brouillon institutionnel doit être vérifié avant affichage." }, 500);
  }

  return jsonResponse({
    content: normalized.value,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : null,
    publishedAt: typeof data.publishedAt === "string" ? data.publishedAt : null,
    isPublished: data.isPublished === true,
    hasUnpublishedChanges: data.hasUnpublishedChanges === true
  });
}

export async function PATCH(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) return jsonResponse({ error: access.error.message }, access.error.status);

  if (request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json") {
    return jsonResponse({ error: "Le format attendu est application/json." }, 415);
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ error: "Le contenu de la requête est illisible." }, 400);
  }

  if (new TextEncoder().encode(rawBody).byteLength > 64 * 1024) {
    return jsonResponse({ error: "Le brouillon dépasse la taille maximale autorisée." }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Le contenu JSON est invalide." }, 400);
  }

  if (!isRecord(body) || Object.keys(body).some((key) => key !== "content")) {
    return jsonResponse({ error: "La requête doit contenir uniquement le champ content." }, 400);
  }

  const normalized = normalizeInstitutionalSettings(body.content);
  if (!normalized.ok) {
    return jsonResponse({ error: normalized.error }, 400);
  }

  const { data, error } = await access.supabase.rpc("save_admin_institutional_settings", {
    p_content: normalized.value
  });

  if (error) {
    if (error.code === "42501") {
      return jsonResponse({ error: "Cette modification est réservée à l'administration depuis le site de production." }, 403);
    }
    if (error.code === "22023") {
      return jsonResponse({ error: "Certaines informations ne respectent pas le format attendu." }, 400);
    }
    console.error("Impossible d'enregistrer le brouillon institutionnel :", error.code);
    return jsonResponse({ error: "L'enregistrement du brouillon a échoué." }, 500);
  }

  const { data: current, error: currentError } = await access.supabase.rpc("get_admin_institutional_settings");
  if (currentError || !isRecord(current)) {
    console.error("Impossible de relire le statut du brouillon institutionnel :", currentError?.code);
    return jsonResponse({ error: "Le brouillon a été enregistré, mais son statut est momentanément indisponible." }, 500);
  }

  return jsonResponse({
    content: normalized.value,
    updatedAt: typeof current.updatedAt === "string" ? current.updatedAt : null,
    publishedAt: typeof current.publishedAt === "string" ? current.publishedAt : null,
    isPublished: current.isPublished === true,
    hasUnpublishedChanges: current.hasUnpublishedChanges === true
  });
}
