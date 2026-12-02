import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { parseAdminAccountContributions } from "@/lib/admin-account-contributions";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const pageSize = 25;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Context = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: Context) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, {
      status: access.error.status,
      headers: { "Cache-Control": "private, no-store" }
    });
  }

  const { id } = await context.params;
  const url = new URL(request.url);
  const rawPage = url.searchParams.get("page") ?? "1";
  const page = Number(rawPage);

  if (
    !uuidPattern.test(id) ||
    !/^\d+$/.test(rawPage) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 4000
  ) {
    return NextResponse.json(
      { error: "L'identifiant du compte ou la pagination est invalide." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { data, error } = await access.supabase.rpc("get_namesia_admin_account_contributions", {
    p_user_id: id,
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize
  });

  if (error) {
    console.error("Impossible de charger les contributions du compte :", error);
    return NextResponse.json(
      { error: "Les contributions du compte sont momentanément indisponibles." },
      {
        status: error.code === "42501" ? 403 : error.code === "22023" ? 400 : 503,
        headers: { "Cache-Control": "private, no-store" }
      }
    );
  }

  try {
    const result = parseAdminAccountContributions(data);
    return NextResponse.json(
      { ...result, page, pageSize },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("La RPC de contributions administrateur a retourné une réponse invalide :", error);
    return NextResponse.json(
      { error: "Les contributions du compte ont retourné une réponse invalide." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
