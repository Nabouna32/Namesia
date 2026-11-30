import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const { data, error } = await access.supabase
    .from("namesia_settings")
    .select("public_signup_enabled")
    .eq("id", 1)
    .single();

  if (error || !data) {
    console.error("Impossible de lire le réglage des inscriptions :", error);
    return NextResponse.json({ error: "Le réglage des inscriptions est indisponible." }, { status: 500 });
  }

  return NextResponse.json(
    { publicSignupEnabled: data.public_signup_enabled },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "La demande est invalide." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("publicSignupEnabled" in payload) ||
    typeof payload.publicSignupEnabled !== "boolean"
  ) {
    return NextResponse.json({ error: "Le nouvel état des inscriptions est invalide." }, { status: 400 });
  }

  const { data, error } = await access.supabase
    .from("namesia_settings")
    .update({ public_signup_enabled: payload.publicSignupEnabled })
    .eq("id", 1)
    .select("public_signup_enabled")
    .single();

  if (error || !data) {
    console.error("Impossible de modifier le réglage des inscriptions :", error);
    return NextResponse.json({ error: "Le réglage des inscriptions n'a pas pu être modifié." }, { status: 500 });
  }

  return NextResponse.json(
    { publicSignupEnabled: data.public_signup_enabled },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
