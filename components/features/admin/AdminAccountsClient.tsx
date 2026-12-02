"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/material3/Button";
import { TextField } from "@/components/material3/TextField";
import { Snackbar } from "@/components/material3/Snackbar";
import { parseAdminAccounts, type AdminAccountsResult } from "@/lib/admin-accounts";
import styles from "./AdminAccountsClient.module.css";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium",
  timeStyle: "short"
});

export function AdminAccountsClient() {
  const [result, setResult] = useState<AdminAccountsResult | null>(null);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAccounts() {
      setLoading(true);
      setErrorMessage(null);
      const params = new URLSearchParams({ page: String(page) });
      if (appliedQuery) params.set("q", appliedQuery);

      try {
        const response = await fetch(`/api/admin/accounts?${params.toString()}`, {
          cache: "no-store",
          credentials: "same-origin"
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Le chargement des comptes a échoué.";
          throw new Error(message);
        }
        const parsed = parseAdminAccounts(payload);
        if (active) setResult(parsed);
      } catch (error) {
        if (active) {
          setResult(null);
          setErrorMessage(error instanceof Error ? error.message : "Le chargement des comptes a échoué.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAccounts();
    return () => {
      active = false;
    };
  }, [page, appliedQuery]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(query.trim());
  }

  const pageCount = result ? Math.ceil(result.total / 25) : 0;

  return (
    <section className={styles.accounts}>
      <form className={styles.search} onSubmit={submitSearch}>
        <TextField
          id="admin-account-search"
          label="Rechercher par e-mail ou identifiant"
          variant="outlined"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={120}
          supportingText="La recherche porte uniquement sur l’adresse e-mail et l’identifiant interne."
        />
        <Button type="submit" variant="filled" disabled={loading}>Rechercher</Button>
      </form>

      {errorMessage && <Snackbar severity="error">{errorMessage}</Snackbar>}
      <p className={styles.summary}>
        {result ? `${new Intl.NumberFormat("fr-FR").format(result.total)} compte(s)` : "Comptes"}
      </p>

      {loading && <p role="status">Chargement des comptes…</p>}
      {!loading && result && result.accounts.length === 0 && (
        <p>Aucun compte ne correspond à cette recherche.</p>
      )}

      {result && result.accounts.length > 0 && (
        <div className={styles.tableScroller}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Compte</th>
                <th scope="col">Création</th>
                <th scope="col">Dernière connexion</th>
                <th scope="col">Statut</th>
                <th scope="col">Rôle</th>
                <th scope="col">Commentaires</th>
                <th scope="col">Notes</th>
              </tr>
            </thead>
            <tbody>
              {result.accounts.map((account) => (
                <tr key={account.id}>
                  <th scope="row">
                    <span className={styles.email}>{account.email ?? "Adresse indisponible"}</span>
                    <code>{account.id.slice(0, 8)}</code>
                  </th>
                  <td>{dateFormatter.format(new Date(account.createdAt))}</td>
                  <td>{account.lastSignInAt ? dateFormatter.format(new Date(account.lastSignInAt)) : "Jamais"}</td>
                  <td>{account.status === "suspended" ? "Suspendu" : "Actif"}</td>
                  <td>{account.isAdmin ? "Administrateur" : "Membre"}</td>
                  <td>{account.commentsCount}</td>
                  <td>{account.ratingsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav className={styles.pagination} aria-label="Pagination des comptes">
        <Button
          variant="outlined"
          disabled={loading || page <= 1}
          onClick={() => setPage((current) => current - 1)}
        >
          Précédent
        </Button>
        <span>Page {page}{pageCount > 0 ? ` sur ${pageCount}` : ""}</span>
        <Button
          variant="outlined"
          disabled={loading || !result || page >= pageCount}
          onClick={() => setPage((current) => current + 1)}
        >
          Suivant
        </Button>
      </nav>
    </section>
  );
}
