import { NextResponse } from "next/server";
import { parseFichePrenom, type FichePrenomImport } from "@/lib/fiche-prenom";
import { requireAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BATCH_SIZE = 20;
const MAX_REQUEST_BYTES = 1_048_576;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Le lot dépasse la limite de 1 Mo." }, { status: 413 });
  }

  let payload: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "Le lot dépasse la limite de 1 Mo." }, { status: 413 });
    }
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Le corps de la requête doit être un JSON valide." }, { status: 400 });
  }

  if (!isRecord(payload) || Object.keys(payload).length !== 1 || !Array.isArray(payload.fiches)) {
    return NextResponse.json({ error: "Le lot doit contenir uniquement une liste de fiches." }, { status: 400 });
  }
  if (payload.fiches.length < 1 || payload.fiches.length > MAX_BATCH_SIZE) {
    return NextResponse.json({ error: "Un lot doit contenir entre 1 et 20 fiches." }, { status: 400 });
  }

  const fiches: FichePrenomImport[] = [];
  const slugs = new Set<string>();

  for (const [index, value] of payload.fiches.entries()) {
    let fiche: FichePrenomImport;
    try {
      fiche = parseFichePrenom(value);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Format de fiche invalide.";
      return NextResponse.json({ error: `Fiche ${index + 1} : ${detail}` }, { status: 400 });
    }

    if (slugs.has(fiche.identity.slug)) {
      return NextResponse.json({ error: `Le prénom « ${fiche.identity.display_name} » apparaît plusieurs fois dans le lot.` }, { status: 400 });
    }

    slugs.add(fiche.identity.slug);
    fiches.push(fiche);
  }

  const { data, error } = await access.supabase.rpc("import_name_profiles_batch", {
    p_fiches: fiches
  });

  if (error) {
    console.error("Échec de l'import atomique d'un lot de fiches Namesia :", error);
    if (error.code === "42501") {
      return NextResponse.json({ error: "Cette opération nécessite un compte administrateur." }, { status: 403 });
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: "Le lot contient une fiche incompatible avec le contrat de la base." }, { status: 400 });
    }
    if (error.code === "23505") {
      return NextResponse.json({ error: "Une version de ce lot existe déjà. Recharge le catalogue avant de réessayer." }, { status: 409 });
    }
    return NextResponse.json({ error: "Aucune fiche du lot n'a été enregistrée." }, { status: 500 });
  }

  if (data === null || data.length !== fiches.length) {
    console.error("L'import atomique a retourné un nombre de versions différent du nombre de fiches.");
    return NextResponse.json({ error: "La base a retourné un résultat incomplet pour le lot." }, { status: 500 });
  }

  return NextResponse.json(
    {
      imports: data.map((entry) => ({
        profileId: entry.profile_id,
        version: entry.version,
        slug: entry.slug,
        displayName: entry.display_name
      }))
    },
    { status: 201, headers: { "Cache-Control": "private, no-store" } }
  );
}
