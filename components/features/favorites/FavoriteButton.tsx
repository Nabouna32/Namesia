"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { IconButton } from "@/components/material3/IconButton";
import { IconToggleButton } from "@/components/material3/IconToggleButton";
import { Snackbar } from "@/components/material3/Snackbar";
import { Icon } from "@/components/material3/Icon";
import { useFavorites } from "@/components/features/favorites/FavoritesProvider";
import styles from "./FavoriteButton.module.css";

type Props = { slug: string; name: string };
type Feedback = "login" | "added" | "limit" | null;

export function FavoriteButton({ slug, name }: Props) {
  const { slugs, authenticated, ready, error, basculer } = useFavorites();
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [loginHref, setLoginHref] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = slugs.includes(slug);
  const action = selected ? "Retirer des favoris" : "Ajouter aux favoris";
  const label = `${action} : ${name}`;

  useEffect(() => {
    if (!feedback) return;
    const duration = feedback === "limit" ? 4000 : 10000;
    const timeout = window.setTimeout(() => setFeedback(null), duration);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  function demanderConnexion() {
    const returnTo = window.location.pathname + window.location.search;
    setLoginHref(`/compte?redirect=${encodeURIComponent(returnTo)}`);
    setFeedback("login");
  }

  async function basculerFavori() {
    setBusy(true);
    const resultat = await basculer(slug);
    setBusy(false);
    setFeedback(resultat === "limite" ? "limit" : resultat === "ajoute" ? "added" : null);
  }

  async function annulerAjout() {
    if (slugs.includes(slug)) await basculer(slug);
    setFeedback(null);
  }

  return (
    <div className={styles.container}>
      {authenticated ? (
        <IconToggleButton
          label={label}
          checked={selected}
          disabled={!ready || error || busy}
          onCheckedChange={() => void basculerFavori()}
        >
          <Icon name={selected ? "favorite-filled" : "favorite"} size={24} />
        </IconToggleButton>
      ) : (
        <IconButton
          label={ready ? label : "Vérification du compte"}
          disabled={!ready}
          onClick={demanderConnexion}
        >
          <Icon name="favorite" size={24} />
        </IconButton>
      )}
      {feedback === "login" && (
        <Snackbar
          className={styles.snackbar}
          actionOnNewLine
          action={<Button variant="text" href={loginHref}>Se connecter</Button>}
          dismissAction={<IconButton label="Fermer le message" onClick={() => setFeedback(null)}><Icon name="close" size={24} /></IconButton>}
        >
          Connectez-vous pour enregistrer ce prénom dans vos favoris.
        </Snackbar>
      )}
      {feedback === "added" && (
        <Snackbar
          severity="success"
          className={styles.snackbar}
          action={<Button variant="text" onClick={() => void annulerAjout()}>Annuler</Button>}
          dismissAction={<IconButton label="Fermer le message" onClick={() => setFeedback(null)}><Icon name="close" size={24} /></IconButton>}
        >
          {name} ajouté aux favoris.
        </Snackbar>
      )}
      {feedback === "limit" && (
        <Snackbar severity="warning" className={styles.snackbar}>
          Vous avez atteint la limite de 10 000 favoris. Retirez-en un avant d’en ajouter un autre.
        </Snackbar>
      )}
      {error && (
        <p className={styles.error} role="alert">
          Le service des favoris est momentanément indisponible. Vos modifications ne sont pas confirmées.
        </p>
      )}
    </div>
  );
}
