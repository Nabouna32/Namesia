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

function isJsonRequest(request: Request) {
  return request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

async function readConfirmation(request: Request) {
  if (!isJsonRequest(request)) {
    return { ok: false as const, response: jsonResponse({ error: "Le format attendu est application/json." }, 415) };
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return { ok: false as const, response: jsonResponse({ error: "Le contenu de la requête est illisible." }, 400) };
  }

  if (new TextEncoder().encode(rawBody).byteLength > 1024) {
    return { ok: false as const, response: jsonResponse({ error: "La requête dépasse la taille maximale autorisée." }, 413) };
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return { ok: false as const, response: jsonResponse({ error: "Le contenu JSON est invalide." }, 400) };
  }

  if (!isRecord(body) || Object.keys(body).length !== 1 || body.confirmed !== true) {
    return { ok: false as const, response: jsonResponse({ error: "Une confirmation explicite est requise." }, 400) };
  }

  return { ok: true as const };
}

function publicationError(error: { code?: string }) {
  if (error.code === "42501") {
    return jsonResponse({ error: "Cette action est réservée à l'administration depuis le site de production." }, 403);
  }
  if (error.code === "22023") {
    return jsonResponse({ error: "Les informations doivent être complètes et la confirmation explicite avant publication." }, 400);
  }
  console.error("Impossible de modifier la publication institutionnelle :", error.code);
  return jsonResponse({ error: "La publication institutionnelle n'a pas pu être modifiée." }, 500);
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

  if (!isRecord(data) || !("content" in data)) {
    return jsonResponse({ error: "La réponse des paramètres institutionnels est invalide." }, 500);
  }

  const normalized = normalizeInstitutionalSettings(data.content);
  if (!normalized.ok) {
    console.error("Le brouillon institutionnel stocké ne respecte plus le contrat.");
    return jsonResponse({ error: "Le brouillon institutionnel doit être vérifié avant affichage." }, 500);
  }

  if ((data.updatedAt !== null && typeof data.updatedAt !== "string")
    || (data.publishedAt !== null && typeof data.publishedAt !== "string")) {
    return jsonResponse({ error: "Les dates de publication institutionnelle sont invalides." }, 500);
  }

  return jsonResponse({
    content: normalized.value,
    updatedAt: data.updatedAt,
    publishedAt: data.publishedAt
  });
}

export async function PATCH(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) return jsonResponse({ error: access.error.message }, access.error.status);

  if (!isJsonRequest(request)) {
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

  if (!isRecord(body) || Object.keys(body).length !== 1 || !("content" in body)) {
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

  if (!isRecord(data) || !("updatedAt" in data) || typeof data.updatedAt !== "string") {
    return jsonResponse({ error: "La réponse après enregistrement est invalide." }, 500);
  }

  return jsonResponse({
    content: normalized.value,
    updatedAt: data.updatedAt
  });
}

async function updatePublication(request: Request, action: "publish" | "unpublish") {
  const access = await requireAdmin(request);
  if (access.error) return jsonResponse({ error: access.error.message }, access.error.status);

  const confirmation = await readConfirmation(request);
  if (!confirmation.ok) return confirmation.response;

  const rpc = action === "publish"
    ? "publish_admin_institutional_settings"
    : "unpublish_admin_institutional_settings";
  const { data, error } = await access.supabase.rpc(rpc, { p_confirmed: true });

  if (error) return publicationError(error);
  if (!isRecord(data) || !("publishedAt" in data)) {
    return jsonResponse({ error: "La réponse de publication institutionnelle est invalide." }, 500);
  }

  if (action === "publish" && typeof data.publishedAt !== "string") {
    return jsonResponse({ error: "La date de publication institutionnelle est invalide." }, 500);
  }
  if (action === "unpublish" && data.publishedAt !== null) {
    return jsonResponse({ error: "Le retrait de la publication n'a pas été confirmé par la base." }, 500);
  }

  return jsonResponse({ publishedAt: data.publishedAt });
}

export async function POST(request: Request) {
  return updatePublication(request, "publish");
}

export async function DELETE(request: Request) {
  return updatePublication(request, "unpublish");
}
