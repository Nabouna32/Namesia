"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { readAllPersonalDataPages } from "@/lib/personal-data-export";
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

      const [ratings, comments, reports] = await Promise.all([
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_ratings", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("updated_at", { ascending: false })
            .order("name_id", { ascending: true })
            .range(start, end)
        ),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_comments", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(start, end)
        ),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_comment_reports", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(start, end)
        )
      ]);

      const nameIds = Array.from(new Set([
        ...ratings.map((rating) => rating.name_id),
        ...comments.map((comment) => comment.name_id)
      ]));

      const names: NameRecord[] = [];
      for (let offset = 0; offset < nameIds.length; offset += 500) {
        const nameBatch = nameIds.slice(offset, offset + 500);
        const batchNames = await readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.from("names")
            .select("id, slug, display_name", includeExactCount ? { count: "exact" } : undefined)
            .in("id", nameBatch)
            .order("id", { ascending: true })
            .range(start, end)
        );
        names.push(...batchNames);
      }

      const namesById = new Map(names.map((name) => [name.id, name]));
      const mappedRatings = ratings.map((rating) => {
        const name = namesById.get(rating.name_id);
        if (!name) throw new Error("Un prénom associé à une note personnelle est introuvable.");
        return { name, rating: rating.rating, updatedAt: rating.updated_at };
      });
      const mappedComments = comments.map((comment) => {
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
      const mappedReports = reports.map((report) => {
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

      if (active) setData({ ratings: mappedRatings, comments: mappedComments, reports: mappedReports });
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
    <section className={styles.accountContributions} aria-labelledby="account-contributions-title">
      <h3 className={styles.accountContributionsTitle} id="account-contributions-title">Mes contributions</h3>
      {loading ? (
        <p className={styles.accountContributionsState} role="status">Chargement de vos contributions…</p>
      ) : errorMessage ? (
        <p className={styles.accountContributionsError} role="alert">{errorMessage}</p>
      ) : !data ? (
        <p className={styles.accountContributionsState}>Les contributions sont indisponibles.</p>
      ) : (
        <>
          <section className={styles.accountContributionsGroup} aria-labelledby="account-ratings-title">
            <h4 className={styles.accountContributionsGroupTitle} id="account-ratings-title">Mes notes</h4>
            {data.ratings.length === 0 ? (
              <p className={styles.accountContributionsState}>Vous n'avez pas encore noté de prénom.</p>
            ) : (
              <ul className={styles.accountContributionsList}>
                {data.ratings.map((rating) => (
                  <li className={styles.accountContributionsListItem} key={rating.name.id}>
                    <Button href={`/prenoms/${rating.name.slug}`} variant="text">{rating.name.display_name}</Button>
                    <span className={styles.accountContributionsSupportingText}>{rating.rating} / 5 · {dateFormatter.format(new Date(rating.updatedAt))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.accountContributionsGroup} aria-labelledby="account-comments-title">
            <h4 className={styles.accountContributionsGroupTitle} id="account-comments-title">Mes commentaires</h4>
            {data.comments.length === 0 ? (
              <p className={styles.accountContributionsState}>Vous n'avez pas encore publié de commentaire.</p>
            ) : (
              <ul className={styles.accountContributionsComments}>
                {data.comments.map((comment) => (
                  <li className={styles.accountContributionsCommentItem} key={comment.id}>
                    <div className={styles.accountContributionsItemHeading}>
                      <Button href={`/prenoms/${comment.name.slug}`} variant="text">{comment.name.display_name}</Button>
                      <span className={styles.accountContributionsSupportingText}>{commentStatusLabels[comment.status]}</span>
                    </div>
                    <p className={styles.accountContributionsCommentBody}>{comment.body}</p>
                    <p className={styles.accountContributionsMeta}>Mis à jour le {dateFormatter.format(new Date(comment.updatedAt))}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.accountContributionsGroup} aria-labelledby="account-reports-title">
            <h4 className={styles.accountContributionsGroupTitle} id="account-reports-title">Mes signalements</h4>
            {data.reports.length === 0 ? (
              <p className={styles.accountContributionsState}>Vous n'avez envoyé aucun signalement.</p>
            ) : (
              <ul className={styles.accountContributionsList}>
                {data.reports.map((report) => (
                  <li className={styles.accountContributionsListItem} key={report.id}>
                    <span className={styles.accountContributionsSupportingText}>{reportReasonLabels[report.reason]}</span>
                    <span className={styles.accountContributionsSupportingText}>{reportStatusLabels[report.status]} · {dateFormatter.format(new Date(report.createdAt))}</span>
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
