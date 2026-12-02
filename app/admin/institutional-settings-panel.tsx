"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { TextField } from "@/components/material3/TextField";
import {
  INSTITUTIONAL_SETTINGS_GROUPS,
  createEmptyInstitutionalSettings,
  normalizeInstitutionalSettings,
  type InstitutionalSettingsDraft,
  type InstitutionalSettingsKey
} from "@/lib/institutional-settings.mjs";
import styles from "./institutional-settings-panel.module.css";

type Feedback = { kind: "success" | "error"; text: string };

type SettingsResponse = {
  content?: unknown;
  updatedAt?: unknown;
  error?: unknown;
};

function isSettingsResponse(value: unknown): value is SettingsResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function InstitutionalSettingsPanel({ readOnly }: { readOnly: boolean }) {
  const [content, setContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [savedContent, setSavedContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(content) !== JSON.stringify(savedContent),
    [content, savedContent]
  );

  useEffect(() => {
    let active = true;

    if (readOnly) {
      setLoading(false);
      return () => { active = false; };
    }

    async function loadSettings() {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await fetch("/api/admin/settings/institutional", {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" }
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message = isSettingsResponse(payload) && typeof payload.error === "string"
            ? payload.error
            : "Les informations institutionnelles sont indisponibles.";
          throw new Error(message);
        }
        if (!isSettingsResponse(payload)) {
          throw new Error("La réponse des informations institutionnelles est invalide.");
        }
        const normalized = normalizeInstitutionalSettings(payload.content ?? {});
        if (!normalized.ok) throw new Error(normalized.error);

        if (active) {
          setContent(normalized.value);
          setSavedContent(normalized.value);
          setUpdatedAt(typeof payload.updatedAt === "string" ? payload.updatedAt : null);
          setFeedback(null);
        }
      } catch (error) {
        if (active) {
          setLoadError(error instanceof Error ? error.message : "Le chargement a échoué.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSettings();
    return () => { active = false; };
  }, [readOnly]);

  function updateField(key: InstitutionalSettingsKey, value: string) {
    setContent((current) => ({ ...current, [key]: value }));
    setFeedback(null);
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || loading || loadError || saving || !isDirty) return;

    const normalized = normalizeInstitutionalSettings(content);
    if (!normalized.ok) {
      setFeedback({ kind: "error", text: normalized.error });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/settings/institutional", {
        method: "PATCH",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ content: normalized.value })
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = isSettingsResponse(payload) && typeof payload.error === "string"
          ? payload.error
          : "L'enregistrement du brouillon a échoué.";
        throw new Error(message);
      }
      if (!isSettingsResponse(payload)) {
        throw new Error("La réponse après enregistrement est invalide.");
      }

      const saved = normalizeInstitutionalSettings(payload.content ?? normalized.value);
      if (!saved.ok) throw new Error(saved.error);

      setContent(saved.value);
      setSavedContent(saved.value);
      setUpdatedAt(typeof payload.updatedAt === "string" ? payload.updatedAt : null);
      setFeedback({ kind: "success", text: "Brouillon enregistré. Aucune information n'a été publiée." });
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "L'enregistrement du brouillon a échoué."
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card as="section" variant="outlined" interactive={false} className={styles.card} aria-labelledby="institutional-settings-title">
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id="institutional-settings-title">Informations institutionnelles</h2>
          <p>Centralisez ici les informations qui serviront aux pages de présentation, mentions légales et confidentialité.</p>
        </div>
        <span className={styles.status}>Brouillon privé · non publié</span>
      </header>

      <div className={`${styles.noticeBase} ${styles.institutionalNotice}`} role="note">
        <strong>Important — rien n'est publié depuis cette section.</strong>
        <p>Les exemples sont fictifs et servent uniquement à expliquer le format attendu. Ne renseignez que des informations exactes, vérifiées et destinées à être publiques. Les pages publiques seront traitées séparément après confirmation des informations de l'éditeur.</p>
      </div>

      {readOnly && (
        <p className={`${styles.noticeBase} ${styles.readOnlyNotice}`} role="status">
          Cette prévisualisation ne charge pas le brouillon privé. Les informations institutionnelles sont accessibles uniquement depuis l'administration de production.
        </p>
      )}

      {readOnly ? null : loading ? (
        <p className={styles.loading} role="status">Chargement du brouillon institutionnel…</p>
      ) : loadError ? (
        <div className={`${styles.noticeBase} ${styles.loadError}`} role="alert">
          <p>{loadError}</p>
          <p>Actualisez la page pour réessayer. L'enregistrement reste désactivé tant que le brouillon n'a pas été chargé.</p>
        </div>
      ) : (
        <form className={styles.form} onSubmit={saveSettings}>
          {INSTITUTIONAL_SETTINGS_GROUPS.map((group) => (
            <section className={styles.group} key={group.id} aria-labelledby={`institutional-group-${group.id}`}>
              <div className={styles.groupHeading}>
                <h3 id={`institutional-group-${group.id}`}>{group.title}</h3>
                <p>{group.description}</p>
              </div>
              <div className={styles.fields}>
                {group.fields.map((field) => (
                  <TextField
                    key={field.key}
                    id={`institutional-${field.key}`}
                    label={field.label}
                    variant="outlined"
                    labelContainerSurface="surface-container-low"
                    value={content[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    type={field.type ?? "text"}
                    autoComplete={field.autoComplete}
                    multiline={field.multiline}
                    rows={field.rows}
                    maxLength={field.maxLength}
                    supportingText={field.supportingText}
                    readOnly={readOnly}
                    disabled={saving}
                    className={field.multiline ? styles.wideField : undefined}
                  />
                ))}
              </div>
            </section>
          ))}

          <footer className={styles.footer}>
            <p className={styles.savedAt}>
              {updatedAt
                ? `Dernière sauvegarde : ${new Date(updatedAt).toLocaleString("fr-FR")}`
                : "Aucun brouillon enregistré pour le moment."}
              {isDirty ? " · Modifications non enregistrées" : ""}
            </p>
            <Button type="submit" disabled={readOnly || saving || !isDirty}>
              {saving ? "Enregistrement…" : "Enregistrer le brouillon"}
            </Button>
          </footer>

          {feedback && (
            <p className={`${styles.feedback} ${feedback.kind === "error" ? styles.feedbackError : styles.feedbackSuccess}`}
              role={feedback.kind === "error" ? "alert" : "status"} aria-live="polite">
              {feedback.text}
            </p>
          )}
        </form>
      )}
    </Card>
  );
}
