"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar, type SnackbarSeverity } from "@/components/material3/Snackbar";
import { parseCommunityQueue, type CommunityQueue, type PendingComment, type PendingReport } from "@/lib/admin-community";
import styles from "./AdminCommunityClient.module.css";

type ModerationAction =
  | { kind: "comment"; id: string; action: "publish" | "reject" | "delete" }
  | { kind: "report"; id: string; action: "review" | "dismiss" | "reject-comment" };

const reasonLabels: Record<PendingReport["reason"], string> = {
  spam: "Spam",
  harassment: "Harcèlement",
  inappropriate: "Contenu inapproprié",
  misinformation: "Information trompeuse",
  other: "Autre"
};

async function fetchCommunityQueue(commentsOffset = 0, reportsOffset = 0): Promise<CommunityQueue> {
  const query = new URLSearchParams({
    commentsOffset: String(commentsOffset),
    reportsOffset: String(reportsOffset)
  });
  const response = await fetch(`/api/admin/community?${query.toString()}`, { cache: "no-store" });
  const payload: unknown = await response.json();

  if (!response.ok) {
    const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
      ? payload.error
      : "La file de modération n'a pas pu être chargée.";
    throw new Error(message);
  }

  return parseCommunityQueue(payload);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

export function AdminCommunityClient({ readOnly }: Readonly<{ readOnly: boolean }>) {
  const [queue, setQueue] = useState<CommunityQueue | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState<"comments" | "reports" | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ severity: SnackbarSeverity; message: string } | null>(null);

  useEffect(() => {
    let active = true;

    void fetchCommunityQueue().then((data) => {
      if (active) setQueue(data);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Chargement de la file de modération impossible :", error);
      setFeedback({
        severity: "error",
        message: error instanceof Error ? error.message : "La file de modération est indisponible."
      });
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  async function loadMore(kind: "comments" | "reports") {
    if (!queue || loadingMore) return;
    const commentsOffset = kind === "comments" ? queue.commentsOffset + queue.pendingComments.length : 0;
    const reportsOffset = kind === "reports" ? queue.reportsOffset + queue.pendingReports.length : 0;
    setLoadingMore(kind);
    setFeedback(null);

    try {
      const page = await fetchCommunityQueue(commentsOffset, reportsOffset);
      setQueue((current) => {
        if (!current) return page;
        return {
          ...page,
          pendingComments: kind === "comments"
            ? [...current.pendingComments, ...page.pendingComments]
            : current.pendingComments,
          pendingReports: kind === "reports"
            ? [...current.pendingReports, ...page.pendingReports]
            : current.pendingReports,
          commentsOffset: kind === "comments" ? page.commentsOffset : current.commentsOffset,
          reportsOffset: kind === "reports" ? page.reportsOffset : current.reportsOffset
        };
      });
    } catch (error) {
      console.error("Chargement de la suite de modération impossible :", error);
      setFeedback({
        severity: "error",
        message: error instanceof Error ? error.message : "La suite de la file de modération est indisponible."
      });
    } finally {
      setLoadingMore(null);
    }
  }

  async function performAction(action: ModerationAction) {
    if (readOnly) return;
    setBusyId(action.id);
    setFeedback(null);

    try {
      const response = await fetch("/api/admin/community", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action)
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "L'action de modération a échoué.";
        throw new Error(message);
      }

      const nextQueue = await fetchCommunityQueue();
      setQueue(nextQueue);
      setConfirmDeleteId(null);
      setFeedback({ severity: "success", message: "La modération a été enregistrée." });
    } catch (error) {
      console.error("Action de modération impossible :", error);
      setFeedback({
        severity: "error",
        message: error instanceof Error ? error.message : "L'action de modération a échoué."
      });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <p className={styles.adminCommunityState}>Chargement de la file de modération…</p>;
  }

  if (!queue) {
    return feedback
      ? <Snackbar severity={feedback.severity}>{feedback.message}</Snackbar>
      : <Snackbar severity="error">La file de modération est indisponible.</Snackbar>;
  }

  return (
    <div className={styles.adminCommunityDashboard}>
      <div className={styles.adminCommunitySummary}>
        <Card as="section" variant="filled" interactive={false} className={styles.adminCommunitySummaryCard}>
          <p>Commentaires à valider</p>
          <strong>{queue.commentCount}</strong>
        </Card>
        <Card as="section" variant="filled" interactive={false} className={styles.adminCommunitySummaryCard}>
          <p>Signalements à examiner</p>
          <strong>{queue.reportCount}</strong>
        </Card>
      </div>

      <p className={styles.adminCommunityGuidance}>
        Les nouveaux commentaires restent privés jusqu'à leur validation. Une modification par leur auteur les renvoie automatiquement en attente.
      </p>

      <section className={styles.adminCommunitySection} aria-labelledby="pending-comments-title">
        <h2 id="pending-comments-title">Commentaires à valider</h2>
        {queue.commentCount === 0 ? (
          <p className={styles.adminCommunityEmpty}>Aucun commentaire en attente.</p>
        ) : (
          <div className={styles.adminCommunityItems}>
            {queue.pendingComments.map((comment: PendingComment) => (
              <Card key={comment.id} as="section" variant="outlined" interactive={false} className={styles.adminCommunityItem}>
                <div className={styles.adminCommunityItemHeading}>
                  <Button href={`/prenoms/${comment.slug}`} variant="text">{comment.name}</Button>
                  <span>{formatDate(comment.createdAt)}</span>
                </div>
                <p className={styles.adminCommunityBody}>{comment.body}</p>
                <div className={styles.adminCommunityActions}>
                  <Button variant="filled" disabled={readOnly || busyId === comment.id} onClick={() => void performAction({ kind: "comment", id: comment.id, action: "publish" })}>
                    Publier
                  </Button>
                  <Button variant="outlined" disabled={readOnly || busyId === comment.id} onClick={() => void performAction({ kind: "comment", id: comment.id, action: "reject" })}>
                    Refuser
                  </Button>
                  {confirmDeleteId === comment.id ? (
                    <>
                      <Button variant="text" disabled={readOnly || busyId === comment.id} onClick={() => void performAction({ kind: "comment", id: comment.id, action: "delete" })}>
                        Confirmer la suppression
                      </Button>
                      <Button variant="text" disabled={busyId === comment.id} onClick={() => setConfirmDeleteId(null)}>
                        Annuler
                      </Button>
                    </>
                  ) : (
                    <Button variant="text" disabled={readOnly || busyId === comment.id} onClick={() => setConfirmDeleteId(comment.id)}>
                      Supprimer
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
        {queue.pendingComments.length < queue.commentCount && (
          <Button variant="outlined" disabled={loadingMore !== null} onClick={() => void loadMore("comments")}>
            {loadingMore === "comments" ? "Chargement…" : `Afficher les ${Math.min(100, queue.commentCount - queue.pendingComments.length)} suivants`}
          </Button>
        )}
      </section>

      <section className={styles.adminCommunitySection} aria-labelledby="pending-reports-title">
        <h2 id="pending-reports-title">Signalements à examiner</h2>
        {queue.reportCount === 0 ? (
          <p className={styles.adminCommunityEmpty}>Aucun signalement en attente.</p>
        ) : (
          <div className={styles.adminCommunityItems}>
            {queue.pendingReports.map((report: PendingReport) => (
              <Card key={report.id} as="section" variant="outlined" interactive={false} className={styles.adminCommunityItem}>
                <div className={styles.adminCommunityItemHeading}>
                  <strong>{reasonLabels[report.reason]}</strong>
                  <span>{formatDate(report.createdAt)}</span>
                </div>
                <p className={styles.adminCommunityBody}>{report.comment.body}</p>
                <p className={styles.adminCommunityMeta}>
                  Commentaire sur <Button href={`/prenoms/${report.comment.slug}`} variant="text">{report.comment.name}</Button>
                </p>
                {report.details && <p className={styles.adminCommunityDetails}>{report.details}</p>}
                <div className={styles.adminCommunityActions}>
                  <Button variant="filled" disabled={readOnly || busyId === report.id} onClick={() => void performAction({ kind: "report", id: report.id, action: "review" })}>
                    Marquer comme traité
                  </Button>
                  <Button variant="outlined" disabled={readOnly || busyId === report.id} onClick={() => void performAction({ kind: "report", id: report.id, action: "reject-comment" })}>
                    Retirer le commentaire
                  </Button>
                  <Button variant="outlined" disabled={readOnly || busyId === report.id} onClick={() => void performAction({ kind: "report", id: report.id, action: "dismiss" })}>
                    Ignorer
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
        {queue.pendingReports.length < queue.reportCount && (
          <Button variant="outlined" disabled={loadingMore !== null} onClick={() => void loadMore("reports")}>
            {loadingMore === "reports" ? "Chargement…" : `Afficher les ${Math.min(100, queue.reportCount - queue.pendingReports.length)} suivants`}
          </Button>
        )}
      </section>

      {feedback && <Snackbar severity={feedback.severity}>{feedback.message}</Snackbar>}
    </div>
  );
}
