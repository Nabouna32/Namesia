import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { parseAdminAccounts } from "@/lib/admin-accounts";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const pageSize = 25;

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, {
      status: access.error.status,
      headers: { "Cache-Control": "private, no-store" }
    });
  }

  const url = new URL(request.url);
  const rawPage = url.searchParams.get("page") ?? "1";
  const search = url.searchParams.get("q")?.trim() ?? "";
  const page = Number(rawPage);

  if (
    !/^\d+$/.test(rawPage) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    search.length > 120
  ) {
    return NextResponse.json(
      { error: "Les paramètres de recherche ou de pagination sont invalides." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { data, error } = await access.supabase.rpc("get_namesia_admin_accounts", {
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
    p_search: search.length > 0 ? search : null
  });

  if (error) {
    console.error("Impossible de charger les comptes administrateur :", error);
    return NextResponse.json(
      { error: "La liste des comptes est momentanément indisponible." },
      {
        status: error.code === "42501" ? 403 : 503,
        headers: { "Cache-Control": "private, no-store" }
      }
    );
  }

  try {
    const result = parseAdminAccounts(data);
    return NextResponse.json(
      { ...result, page, pageSize },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("La fonction de comptes administrateur a retourné une réponse invalide :", error);
    return NextResponse.json(
      { error: "La liste des comptes a retourné une réponse invalide." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
