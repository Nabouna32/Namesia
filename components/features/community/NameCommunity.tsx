"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar, type SnackbarSeverity } from "@/components/material3/Snackbar";
import { TextField } from "@/components/material3/TextField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import styles from "./NameCommunity.module.css";

type PublicComment = {
  id: string;
  body: string;
  created_at: string;
  author_handle: string | null;
};

type OwnComment = {
  id: string;
  body: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type RatingSummary = {
  average_rating: number;
  rating_count: number;
};

type ReportReason = "spam" | "harassment" | "inappropriate" | "misinformation" | "other";

const supabase = createSupabaseBrowserClient();

const reportReasons: ReadonlyArray<{ value: ReportReason; label: string }> = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harcèlement" },
  { value: "inappropriate", label: "Contenu inapproprié" },
  { value: "misinformation", label: "Information trompeuse" },
  { value: "other", label: "Autre" }
];

async function loadPublicData(nameId: string) {
  const [commentsResult, summaryResult] = await Promise.all([
    supabase.rpc("get_public_name_comments", { p_name_id: nameId }),
    supabase.rpc("get_name_rating_summary", { p_name_id: nameId })
  ]);

  if (commentsResult.error) throw commentsResult.error;
  if (summaryResult.error) throw summaryResult.error;
  const summary = summaryResult.data?.[0];
  if (!summary) throw new Error("La synthèse des notes est absente.");

  return {
    comments: commentsResult.data,
    summary
  };
}

async function loadPersonalData(nameId: string, userId: string | null) {
  if (!userId) {
    return { rating: null, comment: null };
  }

  const [ratingResult, commentResult] = await Promise.all([
    supabase
      .from("name_ratings")
      .select("rating")
      .eq("name_id", nameId)
      .maybeSingle(),
    supabase.rpc("get_my_name_comment", { p_name_id: nameId })
  ]);

  if (ratingResult.error) throw ratingResult.error;
  if (commentResult.error) throw commentResult.error;

  return {
    rating: ratingResult.data?.rating ?? null,
    comment: commentResult.data?.[0] ?? null
  };
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("fr-FR", { dateStyle: "medium" });
}

export function NameCommunity({
  nameId,
  name,
  slug
}: Readonly<{ nameId: string; name: string; slug: string }>) {
  const [session, setSession] = useState<Session | null>(null);
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [ratingSummary, setRatingSummary] = useState<RatingSummary>({ average_rating: 0, rating_count: 0 });
  const [ownRating, setOwnRating] = useState<number | null>(null);
  const [ownComment, setOwnComment] = useState<OwnComment | null>(null);
  const [commentText, setCommentText] = useState("");
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [confirmOwnDelete, setConfirmOwnDelete] = useState(false);
  const [confirmRatingDelete, setConfirmRatingDelete] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("spam");
  const [reportDetails, setReportDetails] = useState("");
  const [isProduction, setIsProduction] = useState(false);
  const [loading, setLoading] = useState(true);
  const [publicDataLoaded, setPublicDataLoaded] = useState(false);
  const [personalDataLoaded, setPersonalDataLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ severity: SnackbarSeverity; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    let personalRequest = 0;
    setIsProduction(window.location.origin === process.env.NEXT_PUBLIC_SITE_URL);

    async function refreshPersonal(userId: string | null) {
      const requestId = ++personalRequest;
      const data = await loadPersonalData(nameId, userId);
      if (!active || requestId !== personalRequest) return;
      setOwnRating(data.rating);
      setOwnComment(data.comment);
      setCommentText(data.comment?.body ?? "");
      setPersonalDataLoaded(true);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setPersonalDataLoaded(false);
      void refreshPersonal(nextSession?.user.id ?? null).catch((error: unknown) => {
        if (!active) return;
        console.error("Chargement des données communautaires personnelles impossible :", error);
        setFeedback({ severity: "error", message: "Vos contributions n'ont pas pu être chargées." });
      });
    });

    void supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) throw error;
      if (!active) return;
      setSession(data.session);

      const publicData = await loadPublicData(nameId);
      if (!active) return;
      setComments(publicData.comments);
      setRatingSummary(publicData.summary);
      setPublicDataLoaded(true);

      try {
        await refreshPersonal(data.session?.user.id ?? null);
      } catch (personalError) {
        if (!active) return;
        console.error("Chargement des contributions personnelles impossible :", personalError);
        setFeedback({ severity: "error", message: "Vos contributions n'ont pas pu être chargées ; les actions restent désactivées." });
      }
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Chargement de la communauté impossible :", error);
      setFeedback({ severity: "error", message: "Les avis et les notes sont momentanément indisponibles." });
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [nameId]);

  async function rateName(rating: number) {
    if (!session || !isProduction || !personalDataLoaded) return;
    setBusy(true);
    setFeedback(null);

    try {
      const result = ownRating === null
        ? await supabase.from("name_ratings").insert({
          name_id: nameId,
          user_id: session.user.id,
          rating
        }).select("id").maybeSingle()
        : await supabase.from("name_ratings").update({ rating }).eq("name_id", nameId).select("id").maybeSingle();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("La note n'a pas été enregistrée.");

      const publicData = await loadPublicData(nameId);
      setRatingSummary(publicData.summary);
      setComments(publicData.comments);
      setOwnRating(rating);
      setFeedback({ severity: "success", message: "Votre note a été enregistrée." });
    } catch (error) {
      console.error("Enregistrement de la note impossible :", error);
      setFeedback({ severity: "error", message: "Votre note n'a pas pu être enregistrée." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteOwnRating() {
    if (!session || !isProduction || !personalDataLoaded || ownRating === null) return;
    setBusy(true);
    setFeedback(null);
    let deletionConfirmed = false;

    try {
      const { data, error } = await supabase
        .from("name_ratings")
        .delete()
        .eq("name_id", nameId)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("La note n'a pas été retirée.");

      deletionConfirmed = true;
      setOwnRating(null);
      setConfirmRatingDelete(false);
      const publicData = await loadPublicData(nameId);
      setRatingSummary(publicData.summary);
      setComments(publicData.comments);
      setFeedback({ severity: "success", message: "Votre note a été retirée." });
    } catch (error) {
      console.error("Suppression de la note impossible :", error);
      setFeedback({
        severity: deletionConfirmed ? "warning" : "error",
        message: deletionConfirmed
          ? "Votre note a été retirée, mais la synthèse n'a pas pu être actualisée. Rechargez la fiche."
          : "Votre note n'a pas pu être retirée."
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveComment() {
    if (!session || !isProduction || !personalDataLoaded) return;
    const body = commentText.trim();
    const bodyLength = Array.from(body).length;
    if (bodyLength < 10 || bodyLength > 1000) {
      setFeedback({ severity: "error", message: "Votre commentaire doit contenir entre 10 et 1 000 caractères." });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const result = ownComment
        ? await supabase.from("name_comments").update({ body }).eq("id", ownComment.id).select("id").maybeSingle()
        : await supabase.from("name_comments").insert({
          name_id: nameId,
          user_id: session.user.id,
          body
        }).select("id").maybeSingle();

      if (result.error) throw result.error;
      if (!result.data) throw new Error("Le commentaire n'a pas été enregistré.");

      const [personalData, publicData] = await Promise.all([
        loadPersonalData(nameId, session.user.id),
        loadPublicData(nameId)
      ]);

      setOwnComment(personalData.comment);
      setOwnRating(personalData.rating);
      setCommentText(personalData.comment?.body ?? "");
      setComments(publicData.comments);
      setRatingSummary(publicData.summary);
      setFeedback({
        severity: "success",
        message: "Votre commentaire a été envoyé pour modération. Il sera visible après validation."
      });
    } catch (error) {
      console.error("Enregistrement du commentaire impossible :", error);
      setFeedback({ severity: "error", message: "Votre commentaire n'a pas pu être enregistré." });
    } finally {
      setBusy(false);
    }
  }

  async function deleteOwnComment() {
    if (!session || !isProduction || !personalDataLoaded || !ownComment) return;
    setBusy(true);
    setFeedback(null);

    try {
      const { error } = await supabase.from("name_comments").delete().eq("id", ownComment.id);
      if (error) throw error;
      setOwnComment(null);
      setCommentText("");
      setConfirmOwnDelete(false);
      const publicData = await loadPublicData(nameId);
      setComments(publicData.comments);
      setRatingSummary(publicData.summary);
      setFeedback({ severity: "success", message: "Votre commentaire a été supprimé." });
    } catch (error) {
      console.error("Suppression du commentaire impossible :", error);
      setFeedback({ severity: "error", message: "Votre commentaire n'a pas pu être supprimé." });
    } finally {
      setBusy(false);
    }
  }

  async function submitReport() {
    if (!session || !isProduction || !personalDataLoaded || !reportTarget) return;
    const details = reportDetails.trim();
    if (Array.from(details).length > 500) {
      setFeedback({ severity: "error", message: "Les précisions du signalement ne peuvent pas dépasser 500 caractères." });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const { data, error } = await supabase.from("name_comment_reports").insert({
        comment_id: reportTarget,
        reporter_id: session.user.id,
        reason: reportReason,
        details: details || null
      }).select("id").maybeSingle();

      if (error) {
        if (error.code === "23505") {
          throw new Error("Vous avez déjà signalé ce commentaire.");
        }
        throw error;
      }
      if (!data) throw new Error("Le signalement n'a pas été enregistré.");

      setReportTarget(null);
      setReportDetails("");
      setFeedback({ severity: "success", message: "Merci. Votre signalement a été transmis à la modération." });
    } catch (error) {
      console.error("Envoi du signalement impossible :", error);
      setFeedback({
        severity: error instanceof Error && error.message === "Vous avez déjà signalé ce commentaire." ? "info" : "error",
        message: error instanceof Error ? error.message : "Le signalement n'a pas pu être envoyé."
      });
    } finally {
      setBusy(false);
    }
  }

  const loginUrl = `/compte?redirect=${encodeURIComponent(`/prenoms/${slug}`)}`;

  return (
    <section id="communaute" className={styles.nameCommunityRoot} aria-labelledby="community-title">
      <div className={styles.nameCommunityHeading}>
        <span className="profile-section-kicker">La communauté</span>
        <h2 id="community-title">Avis & notes sur {name}</h2>
        <p>Les notes sont personnelles. Les commentaires sont relus avant leur publication.</p>
      </div>

      {loading ? (
        <p className={styles.nameCommunityState}>Chargement des avis et des notes…</p>
      ) : !publicDataLoaded ? (
        <Snackbar severity="error">Les avis et les notes n'ont pas pu être chargés.</Snackbar>
      ) : (
        <>
          <div className={styles.nameCommunityPanels}>
            <Card as="section" variant="outlined" interactive={false} className={styles.nameCommunityPanel}>
              <h3>Note de la communauté</h3>
              <p className={styles.nameCommunityAverage}>
                {ratingSummary.rating_count > 0
                  ? `${ratingSummary.average_rating.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} / 5`
                  : "Pas encore de note"}
              </p>
              <p className={styles.nameCommunitySupporting}>
                {ratingSummary.rating_count > 0
                  ? `${ratingSummary.rating_count.toLocaleString("fr-FR")} note(s)`
                  : "Soyez le premier à donner votre avis."}
              </p>
              <div className={styles.nameCommunityRatingOptions} role="group" aria-label="Votre note sur cinq">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Button
                    key={value}
                    variant={ownRating === value ? "filled" : "outlined"}
                    aria-pressed={ownRating === value}
                    disabled={!session || !isProduction || !personalDataLoaded || busy || confirmRatingDelete}
                    onClick={() => void rateName(value)}
                  >
                    {value}
                  </Button>
                ))}
              </div>
              {session && ownRating !== null && (
                <>
                  <p className={styles.nameCommunitySupporting}>Votre note : {ownRating} / 5</p>
                  <div className={styles.nameCommunityCommentActions}>
                    {confirmRatingDelete ? (
                      <>
                        <span className={styles.nameCommunitySupporting}>Retirer définitivement votre note ?</span>
                        <Button variant="outlined" disabled={!personalDataLoaded || busy} onClick={() => void deleteOwnRating()}>
                          Confirmer le retrait
                        </Button>
                        <Button variant="text" disabled={busy} onClick={() => setConfirmRatingDelete(false)}>
                          Annuler
                        </Button>
                      </>
                    ) : (
                      <Button variant="text" disabled={!personalDataLoaded || busy} onClick={() => setConfirmRatingDelete(true)}>
                        Retirer ma note
                      </Button>
                    )}
                  </div>
                </>
              )}
              {!session && <Button href={loginUrl} variant="text">Connectez-vous pour noter</Button>}
              {session && !isProduction && <p className={styles.nameCommunitySupporting}>La participation est disponible sur le site de production.</p>}
            </Card>

            <Card as="section" variant="outlined" interactive={false} className={styles.nameCommunityPanel}>
              <h3>{ownComment ? "Votre commentaire" : "Écrire un commentaire"}</h3>
              {ownComment && (
                <Snackbar severity={ownComment.status === "published" ? "success" : "warning"}>
                  {ownComment.status === "published"
                    ? "Votre commentaire est publié. Toute modification relancera la modération."
                    : ownComment.status === "rejected"
                      ? "Votre commentaire a été refusé. Vous pouvez le modifier et le soumettre à nouveau."
                      : "Votre commentaire est en attente de modération."}
                </Snackbar>
              )}
              <TextField
                id={`name-comment-${nameId}`}
                label="Votre commentaire"
                variant="outlined"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                multiline
                rows={5}
                maxLength={2000}
                disabled={!session || !isProduction || !personalDataLoaded || busy}
                supportingText={`${Array.from(commentText).length} / 1 000 caractères · 10 caractères minimum`}
              />
              {session && isProduction ? (
                <div className={styles.nameCommunityCommentActions}>
                  <Button
                    variant="filled"
                    disabled={!personalDataLoaded || busy || Array.from(commentText.trim()).length < 10 || Array.from(commentText.trim()).length > 1000}
                    onClick={() => void saveComment()}
                  >
                    {ownComment ? "Mettre à jour" : "Envoyer pour modération"}
                  </Button>
                  {ownComment && (
                    confirmOwnDelete ? (
                      <>
                        <span className={styles.nameCommunitySupporting}>Supprimer définitivement votre commentaire ?</span>
                        <Button variant="outlined" disabled={!personalDataLoaded || busy} onClick={() => void deleteOwnComment()}>
                          Confirmer la suppression
                        </Button>
                        <Button variant="text" disabled={busy} onClick={() => setConfirmOwnDelete(false)}>
                          Annuler
                        </Button>
                      </>
                    ) : (
                      <Button variant="text" disabled={!personalDataLoaded || busy} onClick={() => setConfirmOwnDelete(true)}>
                        Supprimer mon commentaire
                      </Button>
                    )
                  )}
                </div>
              ) : (
                <p className={styles.nameCommunitySupporting}>
                  {session
                    ? "Les contributions sont disponibles sur le site de production."
                    : "Connectez-vous pour commenter ce prénom."}
                </p>
              )}
            </Card>
          </div>

          <section className={styles.nameCommunityCommentsSection} aria-labelledby="published-comments-title">
            <h3 id="published-comments-title">Commentaires publiés</h3>
            {comments.length === 0 ? (
              <p className={styles.nameCommunityEmpty}>Aucun commentaire publié pour le moment.</p>
            ) : (
              <div className={styles.nameCommunityCommentsList}>
                {comments.map((comment) => {
                  const isOwn = ownComment?.id === comment.id;
                  return (
                    <Card key={comment.id} as="section" variant="outlined" interactive={false} className={styles.nameCommunityComment}>
                      <div className={styles.nameCommunityCommentMeta}>
                        <strong>
                          {isOwn ? "Votre commentaire" : comment.author_handle
                            ? <Link className="inline-link" href={`/membres/${encodeURIComponent(comment.author_handle)}`}>@{comment.author_handle}</Link>
                            : "Membre"}
                        </strong>
                        <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
                      </div>
                      <p className={styles.nameCommunityCommentBody}>{comment.body}</p>
                      {session && isProduction && personalDataLoaded && !isOwn && (
                        <div className={styles.nameCommunityReportActions}>
                          <Button variant="text" disabled={busy} onClick={() => setReportTarget(reportTarget === comment.id ? null : comment.id)}>
                            Signaler
                          </Button>
                        </div>
                      )}
                      {reportTarget === comment.id && (
                        <div className={styles.nameCommunityReportForm}>
                          <p className={styles.nameCommunityReportLabel}>Pourquoi signalez-vous ce commentaire ?</p>
                          <div className={styles.nameCommunityReportReasons} role="group" aria-label="Motif du signalement">
                            {reportReasons.map((reason) => (
                              <Button
                                key={reason.value}
                                variant={reportReason === reason.value ? "filled" : "outlined"}
                                aria-pressed={reportReason === reason.value}
                                disabled={busy}
                                onClick={() => setReportReason(reason.value)}
                              >
                                {reason.label}
                              </Button>
                            ))}
                          </div>
                          <TextField
                            id={`report-details-${comment.id}`}
                            label="Précisions (facultatif)"
                            variant="outlined"
                            value={reportDetails}
                            onChange={(event) => setReportDetails(event.target.value)}
                            multiline
                            rows={3}
                            maxLength={1000}
                            disabled={busy}
                            supportingText={`${Array.from(reportDetails).length} / 500 caractères`}
                          />
                          <div className={styles.nameCommunityCommentActions}>
                            <Button variant="filled" disabled={busy} onClick={() => void submitReport()}>
                              Envoyer le signalement
                            </Button>
                            <Button variant="text" disabled={busy} onClick={() => setReportTarget(null)}>
                              Annuler
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {feedback && <Snackbar severity={feedback.severity}>{feedback.message}</Snackbar>}
    </section>
  );
}
