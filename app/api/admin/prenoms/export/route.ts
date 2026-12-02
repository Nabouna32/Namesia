import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const { data, error } = await access.supabase.rpc("get_namesia_admin_catalogue_export");
  if (error) {
    console.error("Impossible d'exporter le catalogue Namesia :", error);
    return NextResponse.json(
      { error: "La sauvegarde du catalogue est momentanément indisponible." },
      { status: error.code === "42501" ? 403 : 503 }
    );
  }

  if (
    typeof data !== "object" ||
    data === null ||
    Array.isArray(data) ||
    !("formatVersion" in data) ||
    data.formatVersion !== "1.0" ||
    !("exportedAt" in data) ||
    typeof data.exportedAt !== "string" ||
    !("names" in data) ||
    !Array.isArray(data.names)
  ) {
    console.error("La fonction d'export a retourné un format de sauvegarde invalide.");
    return NextResponse.json({ error: "Le format de sauvegarde retourné est invalide." }, { status: 500 });
  }

  const fileDate = new Date().toISOString().slice(0, 10);
  return NextResponse.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `attachment; filename="namesia-catalogue-${fileDate}.json"`
    }
  });
}
