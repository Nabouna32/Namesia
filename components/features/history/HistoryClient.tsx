"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import Link from "next/link";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar, type SnackbarSeverity } from "@/components/material3/Snackbar";
import { Switch } from "@/components/material3/Switch";
import styles from "./HistoryClient.module.css";

const supabase = createSupabaseBrowserClient();

export type HistoryEntry = {
  nameId: string;
  slug: string;
  name: string;
  lastViewedAt: string;
};

type Props = {
  userId: string;
  initialEnabled: boolean;
  initialEntries: HistoryEntry[];
};

export function HistoryClient({ userId, initialEnabled, initialEntries }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [entries, setEntries] = useState(initialEntries);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; severity: SnackbarSeverity } | null>(null);

  async function changeEnabled(nextEnabled: boolean) {
    setBusy(true);
    setMessage(null);
    try {
      const { data, error } = await supabase
        .rpc("set_name_history_enabled", { p_enabled: nextEnabled });
      if (error) throw error;
      if (data !== nextEnabled) throw new Error("La préférence d’historique n’a pas été confirmée.");
      setEnabled(nextEnabled);
      if (!nextEnabled) setEntries([]);
      setMessage({
        text: nextEnabled
          ? "Votre historique est activé. Les prochaines fiches consultées seront enregistrées."
          : "Votre historique est désactivé et les consultations enregistrées ont été effacées.",
        severity: "success"
      });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "La préférence n’a pas pu être modifiée.",
        severity: "error"
      });
    } finally {
      setBusy(false);
    }
  }

  async function removeEntry(nameId: string) {
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await (await import("@/lib/supabase/browser")).createSupabaseBrowserClient()
        .from("user_name_history")
        .delete()
        .eq("user_id", userId)
        .eq("name_id", nameId);
      if (error) throw error;
      setEntries((current) => current.filter((entry) => entry.nameId !== nameId));
      setMessage({ text: "Cette consultation a été retirée.", severity: "success" });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "La consultation n’a pas pu être retirée.",
        severity: "error"
      });
    } finally {
      setBusy(false);
    }
  }

  async function clearHistory() {
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await (await import("@/lib/supabase/browser")).createSupabaseBrowserClient()
        .from("user_name_history")
        .delete()
        .eq("user_id", userId);
      if (error) throw error;
      setEntries([]);
      setMessage({ text: "Votre historique a été effacé.", severity: "success" });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "L’historique n’a pas pu être effacé.",
        severity: "error"
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.container}>
      <Card as="section" variant="outlined" interactive={false} className={styles.preferenceCard}>
        <div className={styles.preferenceCopy}>
          <h2 id="history-setting-title">Historique de consultation</h2>
          <p id="history-setting-description">
            Enregistrez les fiches que vous consultez pour les retrouver sur vos appareils.
            L’historique est désactivé tant que vous ne l’activez pas.
          </p>
          <p className={styles.retention}>Conservation maximale de 30 jours et 1 000 prénoms. Vous pouvez retirer chaque entrée ou tout effacer à tout moment.</p>
        </div>
        <Switch
          checked={enabled}
          disabled={busy}
          labelledBy="history-setting-title"
          describedBy="history-setting-description"
          onChange={(value) => void changeEnabled(value)}
        />
      </Card>

      {enabled ? (
        <section className={styles.historySection} aria-labelledby="history-list-title">
          <div className={styles.heading}>
            <div>
              <h2 id="history-list-title">Vos dernières fiches</h2>
              <p>{entries.length} {entries.length > 1 ? "consultations" : "consultation"}</p>
            </div>
            {entries.length > 0 && (
              <Button variant="text" disabled={busy} onClick={() => void clearHistory()}>
                Tout effacer
              </Button>
            )}
          </div>
          {entries.length > 0 ? (
            <ul className={styles.list}>
              {entries.map((entry) => (
                <li key={entry.nameId}>
                  <div className={styles.entry}>
                    <Link href={`/prenoms/${entry.slug}`} className={styles.name}>{entry.name}</Link>
                    <time dateTime={entry.lastViewedAt}>
                      {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.lastViewedAt))}
                    </time>
                  </div>
                  <Button variant="text" disabled={busy} onClick={() => void removeEntry(entry.nameId)}>
                    Retirer
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <Card as="div" variant="filled" interactive={false} className={styles.empty}>
              <p>Aucune fiche enregistrée pour le moment. Les prochaines consultations apparaîtront ici.</p>
              <Button href="/prenoms" variant="text">Explorer le catalogue</Button>
            </Card>
          )}
        </section>
      ) : (
        <Card as="section" variant="filled" interactive={false} className={styles.empty}>
          <h2>Votre historique est désactivé</h2>
          <p>Aucune consultation n’est enregistrée tant que vous n’avez pas activé cette préférence.</p>
        </Card>
      )}

      {message && <Snackbar severity={message.severity}>{message.text}</Snackbar>}
    </div>
  );
}
