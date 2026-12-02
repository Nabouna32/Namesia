"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/material3/Button";
import { Snackbar, type SnackbarSeverity } from "@/components/material3/Snackbar";
import { TextField } from "@/components/material3/TextField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import styles from "./DeleteAccountSection.module.css";

const supabase = createSupabaseBrowserClient();

export function DeleteAccountSection() {
  const router = useRouter();
  const [isProduction, setIsProduction] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; severity: SnackbarSeverity } | null>(null);

  useEffect(() => {
    const productionOrigin = window.location.origin === process.env.NEXT_PUBLIC_SITE_URL;
    setIsProduction(productionOrigin);
    if (!productionOrigin) return;

    let active = true;
    void supabase.functions.invoke("delete-account", { method: "GET" }).then(({ data, error }) => {
      if (!active) return;
      if (error || data?.ready !== true) {
        console.error("Le service de suppression de compte n’est pas disponible.", error instanceof Error ? error.name : "Disponibilité non confirmée");
        setServiceAvailable(false);
        return;
      }
      setServiceAvailable(true);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Impossible de vérifier le service de suppression de compte :", error instanceof Error ? error.name : "Erreur inconnue");
      setServiceAvailable(false);
    });

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isProduction || !serviceAvailable || confirmation !== "SUPPRIMER" || password.length < 8) return;

    setBusy(true);
    setFeedback(null);

    try {
      const { error } = await supabase.functions.invoke("delete-account", {
        body: { password, confirmation }
      });
      if (error) throw error;

      setPassword("");
      setConfirmation("");
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) {
        console.error("Le compte est supprimé mais la session locale n’a pas pu être nettoyée :", signOutError);
        setFeedback({
          text: "Votre compte a été supprimé. Rechargez la page pour fermer la session locale.",
          severity: "success"
        });
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Échec de la suppression du compte Namesia :", error instanceof Error ? error.name : "Erreur inconnue");
      setFeedback({
        text: "La suppression n’a pas pu être effectuée. Vérifiez votre mot de passe ou réessayez plus tard. Le dernier compte administrateur doit être conservé.",
        severity: "error"
      });
    } finally {
      setBusy(false);
    }
  }

  function cancel() {
    setExpanded(false);
    setPassword("");
    setConfirmation("");
    setFeedback(null);
  }

  return (
    <section className={styles.section} aria-labelledby="delete-account-title">
      <div className={styles.heading}>
        <h3 id="delete-account-title">Supprimer mon compte</h3>
        <p>
          Cette action est définitive. Elle supprime votre compte ainsi que les favoris,
          l’historique et les autres données personnelles qui lui sont rattachées.
        </p>
      </div>

      {!expanded ? (
        <div className={styles.actions}>
          <Button variant="outlined" disabled={!isProduction || !serviceAvailable || busy} onClick={() => setExpanded(true)}>
            Supprimer mon compte
          </Button>
          {!isProduction && <p className={styles.supportingText}>La suppression est disponible uniquement sur l’environnement de production.</p>}
          {isProduction && !serviceAvailable && <p className={styles.supportingText}>Le service de suppression est temporairement indisponible. Réessayez plus tard.</p>}
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <p className={styles.deletionNotice}>
            Pour confirmer, saisissez votre mot de passe actuel puis le mot SUPPRIMER.
            Le dernier compte administrateur ne peut pas être supprimé.
          </p>
          <TextField
            id="delete-account-password"
            label="Mot de passe actuel"
            variant="outlined"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <TextField
            id="delete-account-confirmation"
            label="Saisissez SUPPRIMER"
            variant="outlined"
            autoComplete="off"
            required
            maxLength={9}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
          <div className={styles.actions}>
            <Button type="submit" variant="outlined" disabled={busy || !serviceAvailable || confirmation !== "SUPPRIMER" || password.length < 8}>
              {busy ? "Suppression…" : "Supprimer définitivement"}
            </Button>
            <Button type="button" variant="text" disabled={busy} onClick={cancel}>Annuler</Button>
          </div>
        </form>
      )}

      {feedback && <Snackbar severity={feedback.severity}>{feedback.text}</Snackbar>}
    </section>
  );
}
