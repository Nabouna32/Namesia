import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) {
    return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  }

  const [commentsResult, reportsResult] = await Promise.all([
    access.supabase
      .from("name_comments")
      .select("id, name_id, body, status, created_at, updated_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100),
    access.supabase
      .from("name_comment_reports")
      .select("id, comment_id, reason, details, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(100)
  ]);

  if (commentsResult.error || reportsResult.error || !commentsResult.data || !reportsResult.data) {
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
    { pendingComments, pendingReports },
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
    const { data: report, error: reportError } = await access.supabase
      .from("name_comment_reports")
      .select("comment_id")
      .eq("id", payload.id)
      .eq("status", "pending")
      .maybeSingle();

    if (reportError || !report) {
      console.error("Impossible de retrouver le signalement à modérer :", reportError);
      return NextResponse.json(
        { error: reportError?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le signalement n'est plus disponible." },
        { status: reportError?.code === "42501" ? 403 : reportError ? 503 : 404 }
      );
    }

    const { data: comment, error: commentError } = await access.supabase
      .from("name_comments")
      .update({
        status: "rejected",
        moderated_by: access.user.id,
        moderated_at: reviewedAt
      })
      .eq("id", report.comment_id)
      .select("id")
      .maybeSingle();

    if (commentError || !comment) {
      console.error("Impossible de retirer le commentaire signalé :", commentError);
      return NextResponse.json(
        { error: commentError?.code === "42501" ? "Cette action est réservée à un administrateur en production." : "Le commentaire signalé n'a pas pu être retiré." },
        { status: commentError?.code === "42501" ? 403 : commentError ? 503 : 404 }
      );
    }

    const { data: updatedReport, error: updateReportError } = await access.supabase
      .from("name_comment_reports")
      .update({
        status: "reviewed",
        reviewed_by: access.user.id,
        reviewed_at: reviewedAt
      })
      .eq("id", payload.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (updateReportError || !updatedReport) {
      console.error("Le commentaire a été retiré mais le signalement reste à traiter :", updateReportError);
      return NextResponse.json(
        { error: "Le commentaire a été retiré, mais le signalement doit encore être marqué comme traité." },
        { status: 503 }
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
