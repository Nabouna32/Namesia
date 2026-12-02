"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar } from "@/components/material3/Snackbar";
import { parseAdminAccounts, type AdminAccount } from "@/lib/admin-accounts";
import { parseAdminAccountContributions, type AdminAccountContributions } from "@/lib/admin-account-contributions";
import styles from "./AdminAccountContributionsClient.module.css";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short"
});

const statusLabels = {
  pending: "En attente",
  published: "Publié",
  rejected: "Refusé"
} as const;

type Props = Readonly<{ accountId: string }>;

export function AdminAccountContributionsClient({ accountId }: Props) {
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [result, setResult] = useState<AdminAccountContributions | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadContributions() {
      setLoading(true);
      setErrorMessage(null);

      try {
        const [accountResponse, contributionsResponse] = await Promise.all([
          fetch(`/api/admin/accounts?page=1&q=${encodeURIComponent(accountId)}`, {
            cache: "no-store",
            credentials: "same-origin"
          }),
          fetch(`/api/admin/accounts/${encodeURIComponent(accountId)}/contributions?page=${page}`, {
            cache: "no-store",
            credentials: "same-origin"
          })
        ]);

        const [accountPayload, contributionsPayload]: [unknown, unknown] = await Promise.all([
          accountResponse.json(),
          contributionsResponse.json()
        ]);

        if (!accountResponse.ok || !contributionsResponse.ok) {
          const payload = !accountResponse.ok ? accountPayload : contributionsPayload;
          const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Les contributions du compte n'ont pas pu être chargées.";
          throw new Error(message);
        }

        const accountResult = parseAdminAccounts(accountPayload);
        const matchingAccount = accountResult.accounts.find((item) => item.id === accountId);
        if (!matchingAccount) throw new Error("Ce compte n'existe pas ou n'est plus disponible.");

        const parsedContributions = parseAdminAccountContributions(contributionsPayload);
        if (active) {
          setAccount(matchingAccount);
          setResult(parsedContributions);
        }
      } catch (error) {
        if (active) {
          setAccount(null);
          setResult(null);
          setErrorMessage(error instanceof Error ? error.message : "Les contributions du compte sont indisponibles.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadContributions();
    return () => {
      active = false;
    };
  }, [accountId, page]);

  const pageCount = result
    ? Math.max(1, Math.ceil(Math.max(result.totalComments, result.totalRatings) / 25))
    : 1;

  return (
    <section className={styles.contributions}>
      <div className={styles.toolbar}>
        <Button href="/admin/accounts" variant="outlined">Retour aux comptes</Button>
        <p className={styles.accountId}>ID interne · {accountId}</p>
      </div>

      {errorMessage && <Snackbar severity="error">{errorMessage}</Snackbar>}
      {loading && <p role="status">Chargement des contributions…</p>}

      {!loading && result && (
        <>
          <div className={styles.summary}>
            <Card as="section" variant="filled" interactive={false}>
              <p>Commentaires</p>
              <strong>{result.totalComments}</strong>
            </Card>
            <Card as="section" variant="filled" interactive={false}>
              <p>Notes</p>
              <strong>{result.totalRatings}</strong>
            </Card>
          </div>

          <section className={styles.section} aria-labelledby="admin-account-comments-title">
            <h2 id="admin-account-comments-title">Commentaires</h2>
            {result.comments.length === 0 ? (
              <p className={styles.empty}>Aucun commentaire sur cette page.</p>
            ) : (
              <div className={styles.items}>
                {result.comments.map((comment) => (
                  <Card key={comment.id} as="section" variant="outlined" interactive={false} className={styles.item}>
                    <div className={styles.itemHeading}>
                      <Button href={`/prenoms/${comment.slug}`} variant="text">{comment.displayName}</Button>
                      <span>{statusLabels[comment.status]}</span>
                    </div>
                    <p className={styles.body}>{comment.body}</p>
                    <p className={styles.meta}>
                      Déposé le {dateFormatter.format(new Date(comment.createdAt))}
                      {comment.moderatedAt ? ` · Modéré le ${dateFormatter.format(new Date(comment.moderatedAt))}` : ""}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className={styles.section} aria-labelledby="admin-account-ratings-title">
            <h2 id="admin-account-ratings-title">Notes</h2>
            {result.ratings.length === 0 ? (
              <p className={styles.empty}>Aucune note sur cette page.</p>
            ) : (
              <div className={styles.items}>
                {result.ratings.map((rating) => (
                  <Card key={rating.id} as="section" variant="outlined" interactive={false} className={styles.rating}>
                    <div className={styles.itemHeading}>
                      <Button href={`/prenoms/${rating.slug}`} variant="text">{rating.displayName}</Button>
                      <strong>{rating.rating}/5</strong>
                    </div>
                    <p className={styles.meta}>Noté le {dateFormatter.format(new Date(rating.createdAt))}</p>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <nav className={styles.pagination} aria-label="Pagination des contributions">
            <Button variant="outlined" disabled={loading || page <= 1} onClick={() => setPage((current) => current - 1)}>
              Précédent
            </Button>
            <span>Page {page} sur {pageCount}</span>
            <Button variant="outlined" disabled={loading || page >= pageCount} onClick={() => setPage((current) => current + 1)}>
              Suivant
            </Button>
          </nav>
        </>
      )}
    </section>
  );
}
