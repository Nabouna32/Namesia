import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const responseHeaders = { "Cache-Control": "no-store, private" };

function jsonResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: responseHeaders });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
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

  if (new TextEncoder().encode(rawBody).byteLength > 4096) {
    return jsonResponse({ error: "La requête dépasse la taille maximale autorisée." }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "Le contenu JSON est invalide." }, 400);
  }

  if (!isRecord(body) || Object.keys(body).length !== 1 || body.confirmation !== "PUBLIER") {
    return jsonResponse({ error: "Une confirmation explicite est requise." }, 400);
  }

  const { error } = await access.supabase.rpc("publish_admin_institutional_settings", {
    p_confirmation: "PUBLIER"
  });

  if (error) {
    if (error.code === "42501") {
      return jsonResponse({ error: "Cette action est réservée à l'administration depuis le site de production." }, 403);
    }
    if (error.code === "22023") {
      return jsonResponse({
        error: "Le brouillon est incomplet ou la confirmation est invalide. Vérifiez les champs requis."
      }, 400);
    }
    console.error("Impossible de publier le snapshot institutionnel :", error.code);
    return jsonResponse({ error: "La publication a échoué." }, 500);
  }

  const { data: current, error: currentError } = await access.supabase.rpc("get_admin_institutional_settings");
  if (currentError || !isRecord(current)) {
    console.error("Impossible de relire le statut de publication institutionnelle :", currentError?.code);
    return jsonResponse({ error: "L'action a été appliquée, mais le statut est momentanément indisponible." }, 500);
  }

  revalidateTag("institutional-public-content", "max");
  revalidatePath("/", "layout");
  revalidatePath("/a-propos");
  revalidatePath("/mentions-legales");
  revalidatePath("/confidentialite");
  revalidatePath("/sitemap.xml");

  return jsonResponse({
    publishedAt: typeof current.publishedAt === "string" ? current.publishedAt : null,
    isPublished: current.isPublished === true,
    hasUnpublishedChanges: current.hasUnpublishedChanges === true
  });
}
