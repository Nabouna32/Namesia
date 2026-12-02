"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar } from "@/components/material3/Snackbar";
import { TextField } from "@/components/material3/TextField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import styles from "./ProfileSettings.module.css";

type InitialProfile = { handle: string; is_public: boolean } | null;
const supabase = createSupabaseBrowserClient();
const handlePattern = /^[a-z0-9][a-z0-9_-]{2,23}$/;
const reservedHandles = new Set(["admin", "api", "compte", "favoris", "historique", "membres", "prenoms", "profil", "robots", "sitemap"]);

export function ProfileSettings({ initialProfile }: Readonly<{ initialProfile: InitialProfile }>) {
  const [handle, setHandle] = useState(initialProfile?.handle ?? "");
  const [isPublic, setIsPublic] = useState(initialProfile?.is_public ?? false);
  const [isProduction, setIsProduction] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ severity: "success" | "error" | "warning"; message: string } | null>(null);

  useEffect(() => {
    setIsProduction(window.location.origin === process.env.NEXT_PUBLIC_SITE_URL);
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isProduction || busy) return;
    const normalized = handle.trim().toLowerCase();
    if (!handlePattern.test(normalized) || reservedHandles.has(normalized)) {
      setFeedback({ severity: "error", message: "Choisissez un pseudonyme de 3 à 24 caractères : lettres minuscules, chiffres, tiret ou soulignement. Ce nom est réservé ou invalide." });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("save_my_public_profile", {
        p_handle: normalized,
        p_is_public: isPublic
      });
      if (error) {
        if (error.code === "23505") throw new Error("Ce pseudonyme est déjà utilisé. Choisissez-en un autre.");
        if (error.code === "42501") throw new Error("La modification est disponible uniquement sur le site principal.");
        throw error;
      }
      setHandle(normalized);
      setFeedback({ severity: "success", message: isPublic ? "Votre profil est maintenant public." : "Vos paramètres de profil ont été enregistrés. Votre profil reste privé." });
    } catch (error) {
      console.error("Enregistrement du profil communautaire impossible :", error);
      setFeedback({ severity: "error", message: error instanceof Error ? error.message : "Le profil n'a pas pu être enregistré." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
      <h2>Identité communautaire</h2>
      <p>Votre pseudonyme est privé tant que vous n’activez pas explicitement la visibilité publique. Aucun e-mail, nom civil, avatar ou biographie n’est publié.</p>
      <form className={styles.form} onSubmit={(event) => void save(event)}>
        <TextField
          id="community-profile-handle"
          label="Pseudonyme"
          variant="outlined"
          value={handle}
          onChange={(event) => setHandle(event.target.value.toLowerCase())}
          required
          maxLength={24}
          supportingText="3 à 24 caractères : a-z, 0-9, tiret ou soulignement."
          disabled={busy}
        />
        <label className={styles.visibility}>
          <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} disabled={busy} />
          <span>
            <strong>Rendre mon profil public</strong>
            <span>Votre pseudonyme et vos commentaires publiés pourront être associés sur les fiches de prénoms.</span>
          </span>
        </label>
        <p className={styles.notice}>Vous pouvez désactiver cette visibilité à tout moment. Vos commentaires restent publiés, mais ne renvoient plus vers votre profil.</p>
        <Button type="submit" disabled={busy || !isProduction}>{busy ? "Enregistrement…" : "Enregistrer mes préférences"}</Button>
        {!isProduction && <p className={styles.notice}>Les modifications de profil sont disponibles sur le site principal, pas sur les environnements de prévisualisation.</p>}
      </form>
      {isPublic && handle && (
        <p className={styles.publicLink}>Votre page publique : <Link className="inline-link" href={`/membres/${encodeURIComponent(handle)}`}>@{handle}</Link></p>
      )}
      {feedback && <Snackbar severity={feedback.severity}>{feedback.message}</Snackbar>}
    </Card>
  );
}
