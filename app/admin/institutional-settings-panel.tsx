"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Checkbox } from "@/components/material3/Checkbox";
import { TextField } from "@/components/material3/TextField";
import {
  INSTITUTIONAL_SETTINGS_GROUPS,
  createEmptyInstitutionalSettings,
  getInstitutionalPublicationMissingFields,
  normalizeInstitutionalSettings,
  type InstitutionalSettingsDraft,
  type InstitutionalSettingsKey
} from "@/lib/institutional-settings.mjs";
import styles from "./institutional-settings-panel.module.css";

type Feedback = { kind: "success" | "error"; text: string };

type SettingsResponse = {
  content?: unknown;
  updatedAt?: unknown;
  publishedAt?: unknown;
  error?: unknown;
};

function isSettingsResponse(value: unknown): value is SettingsResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readTimestamp(value: unknown, label: string) {
  if (value === null) return null;
  if (typeof value !== "string" || Number.isNaN(new Date(value).getTime())) {
    throw new Error(`La date « ${label} » est invalide.`);
  }
  return value;
}

export function InstitutionalSettingsPanel({ readOnly }: { readOnly: boolean }) {
  const [content, setContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [savedContent, setSavedContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publicationConfirmed, setPublicationConfirmed] = useState(false);
  const [unpublicationConfirmed, setUnpublicationConfirmed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(content) !== JSON.stringify(savedContent),
    [content, savedContent]
  );
  const missingPublicationFields = useMemo(
    () => getInstitutionalPublicationMissingFields(content),
    [content]
  );
  const isPublished = publishedAt !== null;
  const publicationIsOutdated = isPublished && updatedAt !== null
    && new Date(updatedAt).getTime() > new Date(publishedAt).getTime();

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
        if (!isSettingsResponse(payload) || !("content" in payload)
          || !("updatedAt" in payload) || !("publishedAt" in payload)) {
          throw new Error("La réponse des informations institutionnelles est invalide.");
        }
        const normalized = normalizeInstitutionalSettings(payload.content);
        if (!normalized.ok) throw new Error(normalized.error);
        const nextUpdatedAt = readTimestamp(payload.updatedAt, "dernière sauvegarde");
        const nextPublishedAt = readTimestamp(payload.publishedAt, "dernière publication");

        if (active) {
          setContent(normalized.value);
          setSavedContent(normalized.value);
          setUpdatedAt(nextUpdatedAt);
          setPublishedAt(nextPublishedAt);
          setPublicationConfirmed(false);
          setUnpublicationConfirmed(false);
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
    setPublicationConfirmed(false);
    setUnpublicationConfirmed(false);
    setFeedback(null);
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || loading || loadError || saving || publishing || !isDirty) return;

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
      if (!isSettingsResponse(payload) || !("content" in payload) || !("updatedAt" in payload)) {
        throw new Error("La réponse après enregistrement est invalide.");
      }

      const saved = normalizeInstitutionalSettings(payload.content);
      if (!saved.ok) throw new Error(saved.error);
      const nextUpdatedAt = readTimestamp(payload.updatedAt, "dernière sauvegarde");
      if (nextUpdatedAt === null) throw new Error("La date de sauvegarde est absente.");

      setContent(saved.value);
      setSavedContent(saved.value);
      setUpdatedAt(nextUpdatedAt);
      setPublicationConfirmed(false);
      setFeedback({
        kind: "success",
        text: isPublished
          ? "Brouillon enregistré. La version publique reste inchangée jusqu'à une nouvelle publication."
          : "Brouillon enregistré. Aucune information n'a été publiée."
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "L'enregistrement du brouillon a échoué."
      });
    } finally {
      setSaving(false);
    }
  }

  async function updatePublication(action: "publish" | "unpublish") {
    if (readOnly || loading || loadError || saving || publishing || isDirty) return;
    if (action === "publish" && (!publicationConfirmed || missingPublicationFields.length > 0)) return;
    if (action === "unpublish" && !unpublicationConfirmed) return;

    setPublishing(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/admin/settings/institutional", {
        method: action === "publish" ? "POST" : "DELETE",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ confirmed: true })
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = isSettingsResponse(payload) && typeof payload.error === "string"
          ? payload.error
          : "La publication institutionnelle n'a pas pu être modifiée.";
        throw new Error(message);
      }
      if (!isSettingsResponse(payload) || !("publishedAt" in payload)) {
        throw new Error("La réponse de publication institutionnelle est invalide.");
      }

      const nextPublishedAt = readTimestamp(payload.publishedAt, "publication");
      if (action === "publish" && nextPublishedAt === null) {
        throw new Error("La base n'a pas confirmé la publication.");
      }
      if (action === "unpublish" && nextPublishedAt !== null) {
        throw new Error("La base n'a pas confirmé le retrait de la publication.");
      }

      setPublishedAt(nextPublishedAt);
      setPublicationConfirmed(false);
      setUnpublicationConfirmed(false);
      setFeedback({
        kind: "success",
        text: action === "publish"
          ? "Les informations institutionnelles sont publiées."
          : "Les informations institutionnelles ne sont plus accessibles publiquement."
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "La publication institutionnelle n'a pas pu être modifiée."
      });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Card as="section" variant="outlined" interactive={false} className={styles.card} aria-labelledby="institutional-settings-title">
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id="institutional-settings-title">Informations institutionnelles</h2>
          <p>Centralisez les informations destinées aux pages de présentation, mentions légales et confidentialité.</p>
        </div>
        <span className={styles.status}>
          {readOnly ? "Lecture seule" : isPublished ? publicationIsOutdated ? "Brouillon modifié · publication en ligne" : "Publié" : "Non publié"}
        </span>
      </header>

      <div className={`${styles.noticeBase} ${styles.institutionalNotice}`} role="note">
        <strong>Le brouillon reste privé.</strong>
        <p>Seule une publication explicite rend les informations visibles. Les exemples sont fictifs : ne renseignez que des informations exactes, vérifiées et destinées à être publiques. La complétude technique ne constitue pas une validation juridique.</p>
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
          <p>Actualisez la page pour réessayer. L'enregistrement et la publication restent désactivés tant que le brouillon n'a pas été chargé.</p>
        </div>
      ) : (
        <>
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
                      disabled={saving || publishing}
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
              <Button type="submit" disabled={readOnly || saving || publishing || !isDirty}>
                {saving ? "Enregistrement…" : "Enregistrer le brouillon"}
              </Button>
            </footer>
          </form>

          <section className={styles.publication} aria-labelledby="institutional-publication-title">
            <div className={styles.groupHeading}>
              <h3 id="institutional-publication-title">Publication publique</h3>
              <p>
                {publishedAt
                  ? `Dernière publication : ${new Date(publishedAt).toLocaleString("fr-FR")}`
                  : "Aucune version publique n'est actuellement disponible."}
              </p>
            </div>

            {publicationIsOutdated && (
              <p className={styles.publicationNotice} role="status">
                Le brouillon a changé depuis la dernière publication. La version publique reste inchangée tant qu'une nouvelle publication n'est pas confirmée.
              </p>
            )}

            {missingPublicationFields.length > 0 && (
              <div className={styles.institutionalMissingFields}>
                <p>Champs à compléter avant publication :</p>
                <ul>
                  {missingPublicationFields.map((field) => <li key={field}>{field}</li>)}
                </ul>
              </div>
            )}

            <label className={styles.confirmation}>
              <Checkbox
                checked={publicationConfirmed}
                disabled={saving || publishing || isDirty || missingPublicationFields.length > 0}
                onChange={setPublicationConfirmed}
              />
              <span>Je confirme avoir vérifié l'exactitude des informations et souhaite les rendre publiques.</span>
            </label>
            <div className={styles.publicationActions}>
              <Button
                type="button"
                disabled={saving || publishing || isDirty || !publicationConfirmed || missingPublicationFields.length > 0}
                onClick={() => updatePublication("publish")}
              >
                {publishing ? "Publication…" : isPublished ? "Mettre à jour la publication" : "Publier les informations"}
              </Button>
              {isPublished && (
                <>
                  <label className={styles.confirmation}>
                    <Checkbox
                      checked={unpublicationConfirmed}
                      disabled={saving || publishing}
                      onChange={setUnpublicationConfirmed}
                    />
                    <span>Je confirme retirer les informations actuellement publiques.</span>
                  </label>
                  <Button
                    type="button"
                    variant="outlined"
                    disabled={saving || publishing || !unpublicationConfirmed}
                    onClick={() => updatePublication("unpublish")}
                  >
                    Retirer la publication
                  </Button>
                </>
              )}
            </div>
          </section>
        </>
      )}

      {feedback && (
        <p className={`${styles.feedback} ${feedback.kind === "error" ? styles.feedbackError : styles.feedbackSuccess}`}
          role={feedback.kind === "error" ? "alert" : "status"} aria-live="polite">
          {feedback.text}
        </p>
      )}
    </Card>
  );
}
