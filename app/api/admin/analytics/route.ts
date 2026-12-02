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

  const [analyticsResult, trendResult, catalogueHealthResult, searchMetricsResult] = await Promise.all([
    access.supabase.rpc("get_namesia_admin_analytics"),
    access.supabase.rpc("get_namesia_admin_activity_trend"),
    access.supabase.rpc("get_namesia_admin_catalogue_health"),
    access.supabase.rpc("get_namesia_admin_search_metrics")
  ]);

  if (analyticsResult.error) {
    console.error("Impossible de charger les statistiques administrateur :", analyticsResult.error);
    return NextResponse.json(
      { error: "Les statistiques sont momentanément indisponibles." },
      { status: analyticsResult.error.code === "42501" ? 403 : 503 }
    );
  }

  if (trendResult.error) {
    console.error("Impossible de charger les tendances administrateur :", trendResult.error);
    return NextResponse.json(
      { error: "Les tendances sont momentanément indisponibles." },
      { status: trendResult.error.code === "42501" ? 403 : 503 }
    );
  }

  if (catalogueHealthResult.error) {
    console.error("Impossible de charger la santé du catalogue administrateur :", catalogueHealthResult.error);
    return NextResponse.json(
      { error: "Les indicateurs du catalogue sont momentanément indisponibles." },
      { status: catalogueHealthResult.error.code === "42501" ? 403 : 503 }
    );
  }

  if (searchMetricsResult.error) {
    console.error("Impossible de charger les mesures de recherche administrateur :", searchMetricsResult.error);
    return NextResponse.json({error:"Les indicateurs de recherche sont momentanément indisponibles."},{status:searchMetricsResult.error.code==="42501"?403:503});
  }
  try {
    const analytics = parseAdminAnalytics(analyticsResult.data, trendResult.data, catalogueHealthResult.data, searchMetricsResult.data);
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
