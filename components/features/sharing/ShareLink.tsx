"use client";

import { useState } from "react";
import { Button } from "@/components/material3/Button";
import { IconButton } from "@/components/material3/IconButton";
import { Icon } from "@/components/material3/Icon";

type Props = { title: string; text: string; label: string; queryParameters?: string[]; iconOnly?: boolean };

export function ShareLink({ title, text, label, queryParameters = [], iconOnly = false }: Props) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function partager() {
    setMessage("");
    setError("");

    const url = new URL(window.location.pathname, window.location.origin);
    const recherche = new URL(window.location.href).searchParams;
    for (const parameter of queryParameters) {
      const value = recherche.get(parameter);
      if (value) url.searchParams.set(parameter, value);
    }

    if (typeof navigator.share !== "function") {
      setError("Le partage n’est pas disponible sur cet appareil.");
      return;
    }

    try {
      await navigator.share({ title, text, url: url.toString() });
      setMessage("Partage terminé.");
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError("Le partage n’a pas abouti. Réessayez.");
    }
  }

  return (
    <div className="profile-share">
      {iconOnly ? (
        <IconButton label={label} onClick={partager}>
          <Icon name="share" size={24} />
        </IconButton>
      ) : (
        <Button variant="tonal" type="button" onClick={partager}>{label}</Button>
      )}
      {message && <span className="share-feedback" role="status">{message}</span>}
      {error && <span className="share-error" role="alert">{error}</span>}
    </div>
  );
}

export function ShareProfile({ name }: { name: string }) {
  return (
    <ShareLink
      title={`${name} · Namesia`}
      text={`Découvrez le prénom ${name} sur Namesia.`}
      label="Partager la fiche"
      iconOnly
    />
  );
}
