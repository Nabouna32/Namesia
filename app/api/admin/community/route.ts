import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const moderationPageSize = 100;

function parseQueueOffset(value: string | null): number | null {
  if (value === null) return 0;
  if (!/^(0|[1-9][0-9]*)$/.test(value)) return null;
  const offset = Number(value);
  return Number.isSafeInteger(offset) && offset <= Number.MAX_SAFE_INTEGER - moderationPageSize
    ? offset
    : null;
}

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const requestUrl = new URL(request.url);
  const commentsOffset = parseQueueOffset(requestUrl.searchParams.get("commentsOffset"));
  const reportsOffset = parseQueueOffset(requestUrl.searchParams.get("reportsOffset"));
  if (commentsOffset === null || reportsOffset === null) {
    return NextResponse.json({ error: "Les paramètres de pagination sont invalides." }, { status: 400 });
  }

  const [commentsResult, reportsResult] = await Promise.all([
    access.supabase
      .from("name_comments")
      .select("id, name_id, body, status, created_at, updated_at", { count: "exact" })
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(commentsOffset, commentsOffset + moderationPageSize - 1),
    access.supabase
      .from("name_comment_reports")
      .select("id, comment_id, reason, details, status, created_at", { count: "exact" })
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(reportsOffset, reportsOffset + moderationPageSize - 1)
  ]);

  if (commentsResult.error || reportsResult.error || !commentsResult.data || !reportsResult.data || commentsResult.count === null || reportsResult.count === null) {
    console.error("Impossible de charger la file de modération :", commentsResult.error, reportsResult.error);
    return NextResponse.json(
      { error: "La file de modération est momentanément indisponible." },
      { status: 503 }
    );
  }

  const reportCommentIds = [...new Set(reportsResult.data.map((report) => report.comment_id))];
  const reportCommentsResult = reportCommentIds.length > 0
    ? await access.supabase
      .from("name_comments")
      .select("id, name_id, body, status, created_at")
      .in("id", reportCommentIds)
    : { data: [], error: null };

  if (reportCommentsResult.error || !reportCommentsResult.data) {
    console.error("Impossible de charger les commentaires signalés :", reportCommentsResult.error);
    return NextResponse.json(
      { error: "Les commentaires signalés sont momentanément indisponibles." },
      { status: 503 }
    );
  }

  const nameIds = [...new Set([
    ...commentsResult.data.map((comment) => comment.name_id),
    ...reportCommentsResult.data.map((comment) => comment.name_id)
  ])];
  const namesResult = nameIds.length > 0
    ? await access.supabase
      .from("names")
      .select("id, display_name, slug")
      .in("id", nameIds)
    : { data: [], error: null };

  if (namesResult.error || !namesResult.data) {
    console.error("Impossible de charger les noms de la file de modération :", namesResult.error);
    return NextResponse.json(
      { error: "Les prénoms de la file de modération sont momentanément indisponibles." },
      { status: 503 }
    );
  }

  const namesById = new Map(namesResult.data.map((name) => [name.id, name]));
  const commentsById = new Map(reportCommentsResult.data.map((comment) => [comment.id, comment]));

  const pendingComments = commentsResult.data.map((comment) => {
    const name = namesById.get(comment.name_id);
    if (!name) {
      throw new Error("Un prénom de la file de modération est absent du catalogue.");
    }
    return {
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      updatedAt: comment.updated_at,
      name: name.display_name,
      slug: name.slug
    };
  });

  const pendingReports = reportsResult.data.map((report) => {
    const comment = commentsById.get(report.comment_id);
    if (!comment) {
      throw new Error("Un commentaire signalé est absent de la file de modération.");
    }
    const name = namesById.get(comment.name_id);
    if (!name) {
      throw new Error("Le prénom d'un commentaire signalé est absent du catalogue.");
    }
    return {
      id: report.id,
      reason: report.reason,
      details: report.details,
      createdAt: report.created_at,
      comment: {
        id: comment.id,
        body: comment.body,
        name: name.display_name,
        slug: name.slug
      }
    };
  });

  return NextResponse.json(
    {
      pendingComments,
      pendingReports,
      commentCount: commentsResult.count,
      reportCount: reportsResult.count,
      commentsOffset: commentsOffset + pendingComments.length,
      reportsOffset: reportsOffset + pendingReports.length
    },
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
    return NextResponse.json({ error: "La demande de modération est invalide." }, { status: 400 });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload) ||
    Object.keys(payload).length !== 3 ||
    !("kind" in payload) ||
    !("id" in payload) ||
    !("action" in payload) ||
    typeof payload.kind !== "string" ||
    typeof payload.id !== "string" ||
    !uuidPattern.test(payload.id) ||
    typeof payload.action !== "string"
  ) {
    return NextResponse.json({ error: "Les paramètres de modération sont invalides." }, { status: 400 });
  }

  const reviewedAt = new Date().toISOString();

  if (payload.kind === "comment" && (payload.action === "publish" || payload.action === "reject")) {
    const { data, error } = await access.supabase
      .from("name_comments")
      .update({
        status: payload.action === "publish" ? "published" : "rejected",
        moderated_by: access.user.id,
        moderated_at: reviewedAt
      })
      .eq("id", payload.id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Impossible de modérer le commentaire :", error);
      return NextResponse.json(
        { error: error?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le commentaire n'a pas pu être modéré." },
        { status: error?.code === "42501" ? 403 : error ? 503 : 404 }
      );
    }

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (payload.kind === "comment" && payload.action === "delete") {
    const { data, error } = await access.supabase
      .from("name_comments")
      .delete()
      .eq("id", payload.id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Impossible de supprimer le commentaire :", error);
      return NextResponse.json(
        { error: error?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le commentaire n'a pas pu être supprimé." },
        { status: error?.code === "42501" ? 403 : error ? 503 : 404 }
      );
    }

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (payload.kind === "report" && payload.action === "reject-comment") {
    const { data, error } = await access.supabase.rpc("reject_name_comment_report", {
      p_report_id: payload.id
    });

    if (error || data !== true) {
      console.error("Impossible de retirer le commentaire signalé et de traiter le signalement :", error);
      return NextResponse.json(
        { error: error?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le signalement n'est plus disponible ou n'a pas pu être traité." },
        { status: error?.code === "42501" ? 403 : error ? 503 : 404 }
      );
    }

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  if (payload.kind === "report" && (payload.action === "review" || payload.action === "dismiss")) {
    const { data, error } = await access.supabase
      .from("name_comment_reports")
      .update({
        status: payload.action === "review" ? "reviewed" : "dismissed",
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt
      })
      .eq("id", payload.id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      console.error("Impossible de traiter le signalement :", error);
      return NextResponse.json(
        { error: error?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le signalement n'a pas pu être traité." },
        { status: error?.code === "42501" ? 403 : error ? 503 : 404 }
      );
    }

    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return NextResponse.json({ error: "Cette action de modération n'est pas reconnue." }, { status: 400 });
}
