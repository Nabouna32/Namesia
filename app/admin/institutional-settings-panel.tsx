"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertDialog } from "@/components/material3/AlertDialog";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { TextField } from "@/components/material3/TextField";
import {
  INSTITUTIONAL_SETTINGS_GROUPS,
  createEmptyInstitutionalSettings,
  getInstitutionalPublicationReadiness,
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
  isPublished?: unknown;
  hasUnpublishedChanges?: unknown;
  error?: unknown;
};

function isSettingsResponse(value: unknown): value is SettingsResponse {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function InstitutionalSettingsPanel({ readOnly }: { readOnly: boolean }) {
  const [content, setContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [savedContent, setSavedContent] = useState<InstitutionalSettingsDraft>(createEmptyInstitutionalSettings());
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(false);
  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [unpublishDialogOpen, setUnpublishDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(content) !== JSON.stringify(savedContent),
    [content, savedContent]
  );
  const publicationReadiness = useMemo(
    () => getInstitutionalPublicationReadiness(content),
    [content]
  );

  const applyPublicationStatus = useCallback((payload: SettingsResponse) => {
    setPublishedAt(typeof payload.publishedAt === "string" ? payload.publishedAt : null);
    setIsPublished(payload.isPublished === true);
    setHasUnpublishedChanges(payload.hasUnpublishedChanges === true);
  }, []);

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
          applyPublicationStatus(payload);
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
  }, [applyPublicationStatus, readOnly]);

  function updateField(key: InstitutionalSettingsKey, value: string) {
    setContent((current) => ({ ...current, [key]: value }));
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
      if (!isSettingsResponse(payload)) {
        throw new Error("La réponse après enregistrement est invalide.");
      }

      const saved = normalizeInstitutionalSettings(payload.content ?? normalized.value);
      if (!saved.ok) throw new Error(saved.error);

      setContent(saved.value);
      setSavedContent(saved.value);
      setUpdatedAt(typeof payload.updatedAt === "string" ? payload.updatedAt : null);
      applyPublicationStatus(payload);
      setFeedback({ kind: "success", text: "Brouillon enregistré. Le snapshot public reste inchangé jusqu'à une publication explicite." });
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "L'enregistrement du brouillon a échoué."
      });
    } finally {
      setSaving(false);
    }
  }

  async function changePublication(action: "publish" | "unpublish") {
    if (readOnly || loading || loadError || saving || publishing) return;
    if (action === "publish" && (!publicationReadiness.ok || isDirty || (isPublished && !hasUnpublishedChanges))) return;

    setPublishing(true);
    setFeedback(null);
    try {
      const confirmation = action === "publish" ? "PUBLIER" : "RETIRER";
      const response = await fetch(`/api/admin/settings/institutional/${action}`, {
        method: "POST",
        cache: "no-store",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ confirmation })
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = isSettingsResponse(payload) && typeof payload.error === "string"
          ? payload.error
          : action === "publish" ? "La publication a échoué." : "Le retrait de publication a échoué.";
        throw new Error(message);
      }
      if (!isSettingsResponse(payload)) {
        throw new Error("La réponse de publication est invalide.");
      }

      applyPublicationStatus(payload);
      setFeedback({
        kind: "success",
        text: action === "publish"
          ? "Les pages institutionnelles sont publiées. Seul le snapshot vérifié est public."
          : "Le snapshot public a été retiré. Les pages ne sont plus accessibles ni indexées."
      });
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof Error ? error.message : "L'action de publication a échoué."
      });
    } finally {
      setPublishing(false);
    }
  }

  const statusText = readOnly
    ? "Lecture seule · prévisualisation"
    : !isPublished
      ? "Brouillon privé · non publié"
      : hasUnpublishedChanges
        ? "Modifications non publiées"
        : "Publié";
  const canPublish = !readOnly
    && !loading
    && !loadError
    && !saving
    && !publishing
    && !isDirty
    && publicationReadiness.ok
    && (!isPublished || hasUnpublishedChanges);
  const canUnpublish = !readOnly && !loading && !loadError && !saving && !publishing && isPublished;

  return (
    <Card as="section" variant="outlined" interactive={false} className={styles.card} aria-labelledby="institutional-settings-title">
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id="institutional-settings-title">Informations institutionnelles</h2>
          <p>Centralisez les informations qui alimenteront les pages de présentation, mentions légales et confidentialité.</p>
        </div>
        <span className={styles.status}>{statusText}</span>
      </header>

      <div className={`${styles.noticeBase} ${styles.institutionalNotice}`} role="note">
        <strong>Le brouillon reste privé.</strong>
        <p>Seul un snapshot explicitement publié depuis l'administration de production est accessible au public. Les exemples sont fictifs : ne renseignez que des informations exactes, vérifiées et destinées à être publiques.</p>
      </div>

      {readOnly && (
        <p className={`${styles.noticeBase} ${styles.readOnlyNotice}`} role="status">
          Cette prévisualisation ne charge pas le brouillon privé et ne permet aucune publication. Les informations institutionnelles sont accessibles uniquement depuis l'administration de production.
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
                    label={field.requiredForPublication ? `${field.label} · requis pour publier` : field.label}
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
            <div className={styles.footerMeta}>
              <p className={styles.savedAt}>
                {updatedAt
                  ? `Dernière sauvegarde : ${new Date(updatedAt).toLocaleString("fr-FR")}`
                  : "Aucun brouillon enregistré pour le moment."}
                {isDirty ? " · Modifications non enregistrées" : ""}
              </p>
              {publishedAt ? (
                <p className={styles.publishedAt}>Dernière publication : {new Date(publishedAt).toLocaleString("fr-FR")}</p>
              ) : null}
            </div>
            <div className={styles.actions}>
              <Button type="submit" disabled={readOnly || saving || publishing || !isDirty}>
                {saving ? "Enregistrement…" : "Enregistrer le brouillon"}
              </Button>
              <Button type="button" disabled={!canPublish} onClick={() => setPublishDialogOpen(true)}>
                {publishing ? "Publication…" : isPublished ? "Publier les modifications" : "Publier les pages"}
              </Button>
              {isPublished ? (
                <Button type="button" disabled={!canUnpublish} onClick={() => setUnpublishDialogOpen(true)}>
                  Retirer la publication
                </Button>
              ) : null}
            </div>
          </footer>

          {!publicationReadiness.ok ? (
            <div className={`${styles.noticeBase} ${styles.readiness}`} role="status">
              <strong>Publication indisponible : vérifiez les informations suivantes.</strong>
              {publicationReadiness.error ? <p>{publicationReadiness.error}</p> : null}
              {publicationReadiness.missing.length > 0 ? (
                <ul>{publicationReadiness.missing.map((label) => <li key={label}>{label}</li>)}</ul>
              ) : null}
            </div>
          ) : isDirty ? (
            <p className={styles.readinessHint} role="status">Enregistrez le brouillon avant de publier ses modifications.</p>
          ) : null}

          {feedback && (
            <p className={`${styles.feedback} ${feedback.kind === "error" ? styles.feedbackError : styles.feedbackSuccess}`}
              role={feedback.kind === "error" ? "alert" : "status"} aria-live="polite">
              {feedback.text}
            </p>
          )}
        </form>
      )}

      <AlertDialog
        open={publishDialogOpen}
        onDismissRequest={() => setPublishDialogOpen(false)}
        title="Publier les pages institutionnelles ?"
        text="Cette action rendra accessibles les pages À propos, Mentions légales et Confidentialité et les ajoutera au sitemap. Vérifiez que chaque champ correspond à une information exacte et autorisée à être publiée."
        confirmButton={
          <Button type="button" disabled={!canPublish} onClick={() => {
            setPublishDialogOpen(false);
            void changePublication("publish");
          }}>
            Confirmer la publication
          </Button>
        }
        dismissButton={
          <Button type="button" disabled={publishing} onClick={() => setPublishDialogOpen(false)}>
            Annuler
          </Button>
        }
      />

      <AlertDialog
        open={unpublishDialogOpen}
        onDismissRequest={() => setUnpublishDialogOpen(false)}
        title="Retirer les pages institutionnelles ?"
        text="Le snapshot public sera supprimé. Les trois pages retourneront une réponse 404 et disparaîtront du sitemap. Le brouillon privé sera conservé."
        confirmButton={
          <Button type="button" disabled={!canUnpublish} onClick={() => {
            setUnpublishDialogOpen(false);
            void changePublication("unpublish");
          }}>
            Confirmer le retrait
          </Button>
        }
        dismissButton={
          <Button type="button" disabled={publishing} onClick={() => setUnpublishDialogOpen(false)}>
            Annuler
          </Button>
        }
      />
    </Card>
  );
}
