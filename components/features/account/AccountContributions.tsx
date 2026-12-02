"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import styles from "./AccountContributions.module.css";

const supabase = createSupabaseBrowserClient();
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

const commentStatusLabels = {
  pending: "En attente de modération",
  published: "Publié",
  rejected: "Refusé"
} as const;

const reportStatusLabels = {
  pending: "En attente",
  reviewed: "Examiné",
  dismissed: "Classé sans suite"
} as const;

const reportReasonLabels = {
  spam: "Spam",
  harassment: "Harcèlement",
  inappropriate: "Contenu inapproprié",
  misinformation: "Information contestée",
  other: "Autre"
} as const;

type NameRecord = {
  id: string;
  slug: string;
  display_name: string;
};

type ContributionData = {
  ratings: Array<{ name: NameRecord; rating: number; updatedAt: string }>;
  comments: Array<{ id: string; name: NameRecord; body: string; status: keyof typeof commentStatusLabels; updatedAt: string }>;
  reports: Array<{ id: string; reason: keyof typeof reportReasonLabels; status: keyof typeof reportStatusLabels; createdAt: string }>;
};

export function AccountContributions({ userId }: { userId: string }) {
  const [data, setData] = useState<ContributionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadContributions() {
      setLoading(true);
      setErrorMessage(null);

      const [ratingsResult, commentsResult, reportsResult] = await Promise.all([
        supabase.rpc("get_my_name_ratings"),
        supabase.rpc("get_my_name_comments"),
        supabase.rpc("get_my_name_comment_reports")
      ]);

      if (ratingsResult.error) throw ratingsResult.error;
      if (commentsResult.error) throw commentsResult.error;
      if (reportsResult.error) throw reportsResult.error;

      const nameIds = Array.from(new Set([
        ...ratingsResult.data.map((rating) => rating.name_id),
        ...commentsResult.data.map((comment) => comment.name_id)
      ]));

      const namesResult = nameIds.length > 0
        ? await supabase.from("names").select("id, slug, display_name").in("id", nameIds)
        : { data: [], error: null };

      if (namesResult.error) throw namesResult.error;

      const namesById = new Map(namesResult.data.map((name) => [name.id, name]));
      const ratings = ratingsResult.data.map((rating) => {
        const name = namesById.get(rating.name_id);
        if (!name) throw new Error("Un prénom associé à une note personnelle est introuvable.");
        return { name, rating: rating.rating, updatedAt: rating.updated_at };
      });
      const comments = commentsResult.data.map((comment) => {
        const name = namesById.get(comment.name_id);
        if (!name) throw new Error("Un prénom associé à un commentaire personnel est introuvable.");
        if (!(comment.status in commentStatusLabels)) throw new Error("Le statut d'un commentaire personnel est invalide.");
        return {
          id: comment.id,
          name,
          body: comment.body,
          status: comment.status as keyof typeof commentStatusLabels,
          updatedAt: comment.updated_at
        };
      });
      const reports = reportsResult.data.map((report) => {
        if (!(report.reason in reportReasonLabels) || !(report.status in reportStatusLabels)) {
          throw new Error("Un signalement personnel contient un statut ou un motif invalide.");
        }
        return {
          id: report.id,
          reason: report.reason as keyof typeof reportReasonLabels,
          status: report.status as keyof typeof reportStatusLabels,
          createdAt: report.created_at
        };
      });

      if (active) setData({ ratings, comments, reports });
    }

    void loadContributions().catch((error: unknown) => {
      if (!active) return;
      console.error("Chargement des contributions personnelles impossible :", error);
      setErrorMessage("Vos contributions n'ont pas pu être chargées. Réessayez plus tard.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <section className={styles.contributions} aria-labelledby="account-contributions-title">
      <h3 className={styles.title} id="account-contributions-title">Mes contributions</h3>
      {loading ? (
        <p className={styles.state} role="status">Chargement de vos contributions…</p>
      ) : errorMessage ? (
        <p className={styles.error} role="alert">{errorMessage}</p>
      ) : !data ? (
        <p className={styles.state}>Les contributions sont indisponibles.</p>
      ) : (
        <>
          <section className={styles.group} aria-labelledby="account-ratings-title">
            <h4 className={styles.groupTitle} id="account-ratings-title">Mes notes</h4>
            {data.ratings.length === 0 ? (
              <p className={styles.state}>Vous n'avez pas encore noté de prénom.</p>
            ) : (
              <ul className={styles.list}>
                {data.ratings.map((rating) => (
                  <li className={styles.listItem} key={rating.name.id}>
                    <Button href={`/prenoms/${rating.name.slug}`} variant="text">{rating.name.display_name}</Button>
                    <span className={styles.supportingText}>{rating.rating} / 5 · {dateFormatter.format(new Date(rating.updatedAt))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.group} aria-labelledby="account-comments-title">
            <h4 className={styles.groupTitle} id="account-comments-title">Mes commentaires</h4>
            {data.comments.length === 0 ? (
              <p className={styles.state}>Vous n'avez pas encore publié de commentaire.</p>
            ) : (
              <ul className={styles.comments}>
                {data.comments.map((comment) => (
                  <li className={styles.commentItem} key={comment.id}>
                    <div className={styles.itemHeading}>
                      <Button href={`/prenoms/${comment.name.slug}`} variant="text">{comment.name.display_name}</Button>
                      <span className={styles.supportingText}>{commentStatusLabels[comment.status]}</span>
                    </div>
                    <p className={styles.commentBody}>{comment.body}</p>
                    <p className={styles.meta}>Mis à jour le {dateFormatter.format(new Date(comment.updatedAt))}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.group} aria-labelledby="account-reports-title">
            <h4 className={styles.groupTitle} id="account-reports-title">Mes signalements</h4>
            {data.reports.length === 0 ? (
              <p className={styles.state}>Vous n'avez envoyé aucun signalement.</p>
            ) : (
              <ul className={styles.list}>
                {data.reports.map((report) => (
                  <li className={styles.listItem} key={report.id}>
                    <span className={styles.supportingText}>{reportReasonLabels[report.reason]}</span>
                    <span className={styles.supportingText}>{reportStatusLabels[report.status]} · {dateFormatter.format(new Date(report.createdAt))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
