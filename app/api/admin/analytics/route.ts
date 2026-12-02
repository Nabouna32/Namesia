import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { parseAdminAnalytics } from "@/lib/admin-analytics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const { data, error } = await access.supabase.rpc("get_namesia_admin_analytics");
  if (error) {
    console.error("Impossible de charger les statistiques administrateur :", error);
    return NextResponse.json(
      { error: "Les statistiques sont momentanément indisponibles." },
      { status: error.code === "42501" ? 403 : 503 }
    );
  }

  try {
    const analytics = parseAdminAnalytics(data);
    return NextResponse.json(
      { analytics },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("La fonction de statistiques a retourné une structure invalide :", error);
    return NextResponse.json(
      { error: "Les statistiques ont retourné une réponse invalide." },
      { status: 500 }
    );
  }
}
