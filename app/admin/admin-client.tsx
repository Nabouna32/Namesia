"use client";

import { useEffect, useState, type FormEvent } from "react";
import { type Session } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { FICHE_SCHEMA_VERSION, parseFichePrenom, type FichePrenomImport } from "@/lib/fiche-prenom";
import styles from "./admin.module.css";
import { AlertDialog } from "@/components/material3/AlertDialog";
import { Card } from "@/components/material3/Card";
import { Button } from "@/components/material3/Button";
import { TextField } from "@/components/material3/TextField";
import { Switch } from "@/components/material3/Switch";
import { ListItem } from "@/components/material3/ListItem";
import { Snackbar, type SnackbarSeverity } from "@/components/material3/Snackbar";
import { parseAdminCatalog, type AdminName, type AdminProfile } from "@/lib/admin-catalog";
import { parseAdminBatchImportResult, type AdminBatchImportResult } from "@/lib/admin-batch-import";
import { parseAdminCatalogueBackup, parseAdminCatalogueRestoreResult, type AdminCatalogueBackupPreview, type AdminCatalogueRestoreResult } from "@/lib/admin-catalogue-restore";
import { verifyAdminAccess } from "@/lib/admin-auth-core";
import { InstitutionalSettingsPanel } from "./institutional-settings-panel";

const supabase = createSupabaseBrowserClient();

type ImportResult = { profileId: string; version: number };
type BatchPreviewEntry = { fileName: string; fiche: FichePrenomImport | null; error: string | null };
type ProfileRow = AdminProfile;
type NameRow = AdminName;

const statusLabels: Record<ProfileRow["status"], string> = {
  brouillon: "Brouillon",
  publie: "Publié",
  archive: "Archivé"
};

export function AdminClient({ readOnly }: { readOnly: boolean }) {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [json, setJson] = useState("");
  const [preview, setPreview] = useState<FichePrenomImport | null>(null);
  const [message, setMessage] = useState<{ text: string; type: SnackbarSeverity } | null>(null);

  function afficherMessage(text: string, type: SnackbarSeverity = "info") {
    setMessage({ text, type });
  }
  const [busy, setBusy] = useState(false);
  const [catalog, setCatalog] = useState<NameRow[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogTotal, setCatalogTotal] = useState(0);
  const [catalogOffset, setCatalogOffset] = useState(0);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogFilter, setCatalogFilter] = useState("");
  const [catalogNextOffset, setCatalogNextOffset] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [imported, setImported] = useState<ImportResult | null>(null);
  const [publicationDialogOpen, setPublicationDialogOpen] = useState(false);
  const [signupEnabled, setSignupEnabled] = useState<boolean | null>(null);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupSaving, setSignupSaving] = useState(false);
  const [batchPreview, setBatchPreview] = useState<BatchPreviewEntry[]>([]);
  const [batchImported, setBatchImported] = useState<AdminBatchImportResult[]>([]);
  const [batchImporting, setBatchImporting] = useState(false);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [exportingCatalogue, setExportingCatalogue] = useState(false);
  const [restoreBackupJson, setRestoreBackupJson] = useState<string | null>(null);
  const [restorePreview, setRestorePreview] = useState<AdminCatalogueBackupPreview | null>(null);
  const [restoreResult, setRestoreResult] = useState<AdminCatalogueRestoreResult | null>(null);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [restoringCatalogue, setRestoringCatalogue] = useState(false);

  useEffect(() => {
    let active = true;
    let revision = 0;

    async function verifier(nextSession: Session | null) {
      const currentRevision = ++revision;
      setSession(nextSession);
      setChecking(true);

      if (!nextSession) {
        if (active && currentRevision === revision) {
          setAuthorized(false);
          setSignupEnabled(null);
          setCatalog([]);
          setCatalogTotal(0);
          setCatalogOffset(0);
          setCatalogNextOffset(null);
          setBatchPreview([]);
          setBatchImported([]);
          setRestoreBackupJson(null);
          setRestorePreview(null);
          setRestoreResult(null);
          setRestoreDialogOpen(false);
          setBatchDialogOpen(false);
          setCatalogLoading(false);
          setMessage(null);
          setChecking(false);
        }
        return;
      }

      try {
        const isAuthorized = await verifyAdminAccess(() => supabase.rpc("is_namesia_admin"));
        if (active && currentRevision === revision) {
          setAuthorized(isAuthorized);
          setMessage(null);
        }
      } catch {
        if (active && currentRevision === revision) {
          setAuthorized(false);
          setMessage({ text: "Impossible de vérifier les droits de ce compte. Vérifiez votre connexion puis réessayez.", type: "error" });
        }
      } finally {
        if (active && currentRevision === revision) setChecking(false);
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void verifier(nextSession);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (active && revision === 0) return verifier(data.session);
    }).catch(() => {
      if (active && revision === 0) {
        revision += 1;
        setSession(null);
        setAuthorized(false);
        setMessage({ text: "Impossible de lire la session. Vérifiez votre connexion puis réessayez.", type: "error" });
        setChecking(false);
      }
    });

    return () => {
      active = false;
      revision += 1;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || !authorized) return;
    let active = true;

    async function chargerReglageInscriptions() {
      setSignupLoading(true);
      try {
        const response = await fetch("/api/admin/settings/public-signup", {
          credentials: "same-origin",
          cache: "no-store"
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Lecture des paramètres impossible.";
          throw new Error(errorMessage);
        }
        if (
          typeof payload !== "object" ||
          payload === null ||
          !("publicSignupEnabled" in payload) ||
          typeof payload.publicSignupEnabled !== "boolean"
        ) {
          throw new Error("Le réglage des inscriptions est invalide.");
        }
        if (active) setSignupEnabled(payload.publicSignupEnabled);
      } catch (error) {
        if (active) afficherMessage(error instanceof Error ? error.message : "Lecture des paramètres impossible.", "error");
      } finally {
        if (active) setSignupLoading(false);
      }
    }

    void chargerReglageInscriptions();
    return () => {
      active = false;
    };
  }, [session?.user.id, authorized]);

  useEffect(() => {
    if (!session || !authorized) return;
    let active = true;
    const offset = catalogOffset;

    async function chargerCatalogue() {
      setCatalogLoading(true);
      try {
        const searchParams = new URLSearchParams({ offset: String(offset) });
        if (catalogFilter) searchParams.set("q", catalogFilter);
        const response = await fetch(`/api/admin/prenoms?${searchParams.toString()}`, {
          credentials: "same-origin",
          cache: "no-store"
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Chargement du catalogue impossible.";
          throw new Error(errorMessage);
        }
        const result = parseAdminCatalog(payload);
        if (active) {
          setCatalog((current) => offset === 0 ? result.names : [...current, ...result.names]);
          setCatalogTotal(result.total);
          setCatalogNextOffset(result.nextOffset);
        }
      } catch (error) {
        if (active) afficherMessage(error instanceof Error ? error.message : "Chargement du catalogue impossible.", "error");
      } finally {
        if (active) setCatalogLoading(false);
      }
    }

    void chargerCatalogue();
    return () => {
      active = false;
    };
  }, [session?.user.id, authorized, refreshKey, catalogOffset, catalogFilter]);

  async function exporterCatalogue() {
    setExportingCatalogue(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/prenoms/export", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
      });

      if (!response.ok) {
        const payload: unknown = await response.json();
        const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "La sauvegarde du catalogue a échoué.";
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `namesia-catalogue-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      afficherMessage("La sauvegarde JSON du catalogue a été téléchargée.", "success");
    } catch (error) {
      console.error("Export du catalogue impossible :", error);
      afficherMessage(error instanceof Error ? error.message : "La sauvegarde du catalogue a échoué.", "error");
    } finally {
      setExportingCatalogue(false);
    }
  }

  async function preparerRestauration(file: File | undefined) {
    setRestoreBackupJson(null);
    setRestorePreview(null);
    setRestoreResult(null);
    if (!file) return;
    if (file.size > 5_242_880) { afficherMessage("La sauvegarde ne doit pas dépasser 5 Mo.", "error"); return; }
    try {
      const raw = await file.text();
      const preview = parseAdminCatalogueBackup(JSON.parse(raw));
      setRestoreBackupJson(raw);
      setRestorePreview(preview);
      afficherMessage(`Sauvegarde valide : ${preview.nameCount} prénom(s), ${preview.profileCount} version(s) et ${preview.associationCount} association(s).`,"success");
    } catch (error) { afficherMessage(error instanceof Error ? error.message : "La sauvegarde ne respecte pas le format Namesia.","error"); }
  }

  async function restaurerCatalogue() {
    if (!restoreBackupJson || !restorePreview || readOnly) return;
    setRestoringCatalogue(true); setMessage(null);
    try {
      const response = await fetch("/api/admin/prenoms/restore",{method:"POST",headers:{"Content-Type":"application/json"},body:restoreBackupJson,credentials:"same-origin",cache:"no-store"});
      const payload: unknown = await response.json();
      if (!response.ok) {
        const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string" ? payload.error : "La restauration du catalogue a échoué.";
        throw new Error(errorMessage);
      }
      const result = parseAdminCatalogueRestoreResult(payload,restorePreview.nameCount);
      setRestoreResult(result); setRestoreBackupJson(null); setRestorePreview(null); rechargerCatalogue();
      afficherMessage(`Restauration terminée : ${result.namesRestored} prénom(s) ajouté(s), ${result.namesSkipped} déjà présent(s) ignoré(s).`,"success");
    } catch (error) {
      console.error("Restauration du catalogue impossible :",error);
      afficherMessage(error instanceof Error ? error.message : "La restauration du catalogue a échoué.","error");
    } finally { setRestoringCatalogue(false); }
  }

  async function preparerLot(files: FileList | null) {
    if (!files || files.length === 0) {
      setBatchPreview([]);
      setBatchImported([]);
      return;
    }

    const selectedFiles = Array.from(files);
    if (selectedFiles.length > 20) {
      setBatchPreview([]);
      setBatchImported([]);
      afficherMessage("Sélectionnez au maximum 20 fichiers JSON par lot.", "error");
      return;
    }

    const totalBytes = selectedFiles.reduce((total, file) => total + file.size, 0);
    if (totalBytes > 1_048_576) {
      setBatchPreview([]);
      setBatchImported([]);
      afficherMessage("La taille totale du lot ne doit pas dépasser 1 Mo.", "error");
      return;
    }

    const entries = await Promise.all(selectedFiles.map(async (file): Promise<BatchPreviewEntry> => {
      try {
        const fiche = parseFichePrenom(JSON.parse(await file.text()));
        return { fileName: file.name, fiche, error: null };
      } catch (error) {
        return {
          fileName: file.name,
          fiche: null,
          error: error instanceof Error ? error.message : "Le fichier ne respecte pas le contrat Namesia."
        };
      }
    }));

    const slugCounts = new Map<string, number>();
    for (const entry of entries) {
      if (entry.fiche) {
        slugCounts.set(entry.fiche.identity.slug, (slugCounts.get(entry.fiche.identity.slug) ?? 0) + 1);
      }
    }

    setBatchPreview(entries.map((entry) => {
      if (entry.fiche && (slugCounts.get(entry.fiche.identity.slug) ?? 0) > 1) {
        return { ...entry, error: "Ce prénom apparaît plusieurs fois dans le lot." };
      }
      return entry;
    }));
    setBatchImported([]);
    setMessage(null);
  }

  async function importerLot() {
    if (!session || readOnly || batchPreview.length === 0 || batchPreview.some((entry) => !entry.fiche || entry.error)) return;

    setBatchImporting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/prenoms/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fiches: batchPreview.map((entry) => entry.fiche) }),
        credentials: "same-origin"
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "L'import du lot a échoué.";
        throw new Error(errorMessage);
      }

      const imports = parseAdminBatchImportResult(payload, batchPreview.length);
      setBatchImported(imports);
      setBatchPreview([]);
      rechargerCatalogue();
      afficherMessage(`${imports.length} fiches enregistrées en brouillon dans une seule transaction. Aucune fiche n'a été publiée.`, "success");
    } catch (error) {
      console.error("Import par lot impossible :", error);
      afficherMessage(error instanceof Error ? error.message : "L'import du lot a échoué.", "error");
    } finally {
      setBatchImporting(false);
    }
  }

  function previsualiser() {
    try {
      setPreview(parseFichePrenom(JSON.parse(json)));
      setImported(null);
      afficherMessage("Structure valide. Cette vérification ne confirme pas l'exactitude des informations.", "success");
    } catch (error) {
      setPreview(null);
      afficherMessage(error instanceof Error ? error.message : "Le JSON ne respecte pas le contrat Namesia.", "error");
    }
  }

  async function previsualiserVersion(profile: ProfileRow) {
    if (!session) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/prenoms/${profile.id}`, {
        credentials: "same-origin",
          cache: "no-store"
      });
      const result = await response.json() as {
        fiche?: FichePrenomImport;
        status?: ProfileRow["status"];
        version?: number;
        error?: string;
      };
      if (!response.ok || !result.fiche) throw new Error(result.error ?? "Prévisualisation impossible.");

      const fiche = parseFichePrenom(result.fiche);
      setJson(JSON.stringify(fiche, null, 2));
      setPreview(fiche);
      setImported(result.status === "brouillon"
        ? { profileId: profile.id, version: result.version ?? profile.version }
        : null);
      afficherMessage(result.status === "brouillon"
        ? "Brouillon chargé. Tu peux le corriger en important une nouvelle version ou le publier."
        : `Version ${profile.version} en lecture seule.`, "info");
    } catch (error) {
      setPreview(null);
      setImported(null);
      afficherMessage(error instanceof Error ? error.message : "Prévisualisation impossible.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function changerInscriptions(enabled: boolean) {
    setSignupSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings/public-signup", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicSignupEnabled: enabled }),
        credentials: "same-origin"
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const errorMessage = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "Modification du réglage impossible.";
        throw new Error(errorMessage);
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("publicSignupEnabled" in payload) ||
        typeof payload.publicSignupEnabled !== "boolean"
      ) {
        throw new Error("La réponse du réglage des inscriptions est invalide.");
      }
      setSignupEnabled(payload.publicSignupEnabled);
      afficherMessage(
        payload.publicSignupEnabled ? "La création de comptes est activée." : "La création de comptes est désactivée.",
        "success"
      );
    } catch (error) {
      afficherMessage(error instanceof Error ? error.message : "Modification du réglage impossible.", "error");
    } finally {
      setSignupSaving(false);
    }
  }

  function rechargerCatalogue() {
    setCatalog([]);
    setCatalogTotal(0);
    setCatalogOffset(0);
    setCatalogNextOffset(null);
    setRefreshKey((current) => current + 1);
  }

  async function importer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || readOnly) return;

    let fiche: FichePrenomImport;
    try {
      fiche = parseFichePrenom(JSON.parse(json));
      setPreview(fiche);
    } catch (error) {
      setPreview(null);
      afficherMessage(error instanceof Error ? error.message : "Le format de la fiche est invalide.", "error");
      return;
    }

    setBusy(true);
    setMessage(null);
    setImported(null);
    try {
      const response = await fetch("/api/admin/prenoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fiche),
        credentials: "same-origin"
      });
      const result = await response.json() as ImportResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Import impossible.");
      setImported({ profileId: result.profileId, version: result.version });
      rechargerCatalogue();
      afficherMessage(`La version ${result.version} est enregistrée en brouillon. Elle n'est pas publique.`, "success");
    } catch (error) {
      afficherMessage(error instanceof Error ? error.message : "Import impossible.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function publier() {
    if (!session || !imported || readOnly) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/prenoms/${imported.profileId}/publication`, {
        method: "POST",
        credentials: "same-origin"
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Publication impossible.");
      afficherMessage("La fiche est publiée. La version précédente, si elle existait, est archivée.", "success");
      setImported(null);
      rechargerCatalogue();
    } catch (error) {
      afficherMessage(error instanceof Error ? error.message : "Publication impossible.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function deconnecter() {
    setPublicationDialogOpen(false);
    await supabase.auth.signOut();
    setImported(null);
    setPreview(null);
    setCatalog([]);
    setCatalogTotal(0);
    setCatalogOffset(0);
    setCatalogSearch("");
    setCatalogFilter("");
    setCatalogNextOffset(null);
    setBatchPreview([]);
    setBatchImported([]);
    setBatchDialogOpen(false);
    setRestoreBackupJson(null);
    setRestorePreview(null);
    setRestoreResult(null);
    setRestoreDialogOpen(false);
    afficherMessage("Déconnexion effectuée.", "info");
  }

  if (checking) return <p className={styles.notice} role="status">Vérification de la session…</p>;

  if (!session) {
    return <Card as="section" variant="outlined" interactive={false} className={styles.accessCard} data-testid="admin-panel">
      <h2>Connexion à l'administration</h2>
      <p>Utilisez votre compte Namesia habituel. Les droits d'administration sont attribués séparément et ne sont pas accordés à la création du compte.</p>
      <Button href="/compte?redirect=%2Fadmin">Se connecter avec mon compte</Button>
      {message && <Snackbar severity={message.type}>{message.text}</Snackbar>}
    </Card>;
  }

  if (!authorized) {
    return <Card as="section" variant="outlined" interactive={false} className={styles.accessCard} data-testid="admin-panel">
      <h2>Accès non autorisé</h2>
      <p>Ce compte est connecté, mais ne figure pas dans la liste des administrateurs Namesia.</p>
      {message && <Snackbar severity={message.type}>{message.text}</Snackbar>}
      <Button type="button" onClick={deconnecter}>Se déconnecter</Button>
    </Card>;
  }

  return <div className={styles.adminContent}>
    <section className={styles.settings} aria-labelledby="signup-settings-title">
      <div className={styles.settingsHeading}>
        <h2 id="signup-settings-title">Paramètres des comptes</h2>
        {readOnly && <span className={styles.readOnlyStatus}>Lecture seule</span>}
      </div>
      {signupEnabled === null ? (
        <p className={styles.notice} role="status">{signupLoading ? "Chargement des paramètres…" : "Les paramètres sont indisponibles."}</p>
      ) : (
        <ListItem
          className={styles.signupSetting}
          headline={<span id="signup-switch-title">Autoriser la création de comptes</span>}
          supportingContent={<span id="signup-switch-description">Lorsque cette option est désactivée, les nouveaux comptes ne peuvent plus être créés. Les comptes existants conservent leur accès.</span>}
          trailingContent={<Switch checked={signupEnabled} disabled={readOnly || signupLoading || signupSaving} labelledBy="signup-switch-title" describedBy="signup-switch-description" onChange={(checked) => void changerInscriptions(checked)} />}
          disabled={readOnly || signupLoading || signupSaving}
        />
      )}
    </section>
    <InstitutionalSettingsPanel readOnly={readOnly} />
    <div className={styles.heading}>
      <div><h2>Importer une fiche</h2><p>Connecté en tant que {session.user.email}</p></div>
      <Button variant="outlined" type="button" onClick={deconnecter}>Déconnexion</Button>
    </div>
    <form className={styles.form} onSubmit={importer}>
      <label htmlFor="fiche-fichier">Importer un fichier JSON</label>
      <input id="fiche-fichier" type="file" accept="application/json,.json" disabled={readOnly || busy} onChange={async (event) => {
        const file = event.target.files?.[0];
        if (file) {
          setJson(await file.text());
          setPreview(null);
          setImported(null);
        }
      }} />
      <TextField id="fiche-json" label={`Fiche JSON (version ${FICHE_SCHEMA_VERSION})`} variant="outlined" labelContainerSurface="surface-container-low" multiline rows={18} spellCheck={false} required supportingText="Collez ou importez le JSON de la fiche générée en amont." value={json} disabled={readOnly || busy} className={styles.jsonField} onChange={(event) => {
        setJson(event.target.value);
        setPreview(null);
        setImported(null);
      }} />
      <div className={styles.actions}>
        <Button variant="outlined" type="button" disabled={readOnly || busy || !json.trim()} onClick={previsualiser}>Prévisualiser</Button>
        <Button type="submit" disabled={readOnly || busy || !preview}>{busy ? "Import…" : "Enregistrer en brouillon"}</Button>
      </div>
    </form>

    <Card as="section" variant="outlined" interactive={false} className={styles.batchImport}>
      <h2 id="batch-import-title">Importer plusieurs fiches</h2>
      <p>Choisissez jusqu'à 20 fichiers JSON (1 Mo au total). Chaque fiche est contrôlée avant l'envoi ; toutes les versions sont créées en brouillon dans une transaction unique. Une erreur annule le lot entier.</p>
      <label htmlFor="fiche-lot-fichiers">Fichiers JSON</label>
      <input
        id="fiche-lot-fichiers"
        type="file"
        accept="application/json,.json"
        multiple
        disabled={readOnly || batchImporting}
        onChange={(event) => void preparerLot(event.target.files)}
      />
      {batchPreview.length > 0 && (
        <>
          <p>{batchPreview.filter((entry) => entry.fiche !== null && entry.error === null).length} fiche(s) valide(s) sur {batchPreview.length}</p>
          <ul className={styles.batchPreviewList}>
            {batchPreview.map((entry, index) => (
              <li className={styles.batchPreviewEntry} key={`${entry.fileName}-${index}`}>
                <span>{entry.fileName}{entry.fiche ? ` · ${entry.fiche.identity.display_name}` : ""}</span>
                {entry.error
                  ? <span className={styles.batchPreviewError}>{entry.error}</span>
                  : <span className={styles.batchPreviewValid}>Structure valide</span>}
              </li>
            ))}
          </ul>
          <div className={styles.actions}>
            <Button
              type="button"
              disabled={readOnly || batchImporting || batchPreview.some((entry) => !entry.fiche || entry.error !== null)}
              onClick={() => setBatchDialogOpen(true)}
            >Enregistrer {batchPreview.length} brouillon(s)</Button>
            <Button type="button" variant="text" disabled={batchImporting} onClick={() => setBatchPreview([])}>Effacer la sélection</Button>
          </div>
        </>
      )}
      {batchImported.length > 0 && (
        <div className={styles.batchImportResults}>
          <strong>{batchImported.length} brouillon(s) enregistré(s)</strong>
          <ul>
            {batchImported.map((entry) => <li key={entry.profileId}>{entry.displayName} · version {entry.version}</li>)}
          </ul>
          <p>Les fiches sont disponibles dans la bibliothèque ci-dessous pour prévisualisation et publication individuelle.</p>
        </div>
      )}
    </Card>

    <Card as="section" variant="outlined" interactive={false} className={styles.batchImport}>
      <h2 id="catalogue-restore-title">Restaurer une sauvegarde du catalogue</h2>
      <p>Importez une sauvegarde Namesia JSON (5 Mo maximum). La restauration ajoute uniquement les prénoms absents : les slugs déjà présents sont ignorés, sans écraser ni supprimer de données. Les versions, statuts et associations sont conservés.</p>
      <label htmlFor="catalogue-restore-file">Fichier de sauvegarde JSON</label>
      <input id="catalogue-restore-file" type="file" accept="application/json,.json" disabled={readOnly || restoringCatalogue}
        onChange={(event) => void preparerRestauration(event.target.files?.[0])} />
      {restorePreview && <>
        <p>Fichier valide · export du {new Date(restorePreview.exportedAt).toLocaleString("fr-FR")}</p>
        <p>{restorePreview.nameCount} prénom(s) · {restorePreview.profileCount} version(s) · {restorePreview.associationCount} association(s)</p>
        <div className={styles.actions}>
          <Button type="button" disabled={readOnly || restoringCatalogue} onClick={() => setRestoreDialogOpen(true)}>Restaurer les prénoms absents</Button>
          <Button type="button" variant="text" disabled={restoringCatalogue} onClick={() => {setRestoreBackupJson(null);setRestorePreview(null);}}>Effacer la sélection</Button>
        </div>
      </>}
      {restoreResult && <div className={styles.batchImportResults}><strong>Dernière restauration</strong>
        <p>{restoreResult.namesRestored} prénom(s) ajouté(s), {restoreResult.namesSkipped} ignoré(s), {restoreResult.profilesRestored} version(s) et {restoreResult.associationsRestored} association(s) restaurée(s).</p>
      </div>}
    </Card>

    {batchDialogOpen && batchPreview.length > 0 && (
      <AlertDialog
        open={batchDialogOpen}
        title={`Enregistrer ${batchPreview.length} brouillon(s) ?`}
        text="Les fiches seront enregistrées ensemble. Si une seule fiche échoue, toute l'opération sera annulée. Aucune fiche ne sera publiée automatiquement."
        onDismissRequest={() => setBatchDialogOpen(false)}
        confirmButton={
          <Button variant="text" disabled={batchImporting} onClick={() => {
            setBatchDialogOpen(false);
            void importerLot();
          }}>Enregistrer les brouillons</Button>
        }
        dismissButton={
          <Button variant="text" disabled={batchImporting} onClick={() => setBatchDialogOpen(false)}>Annuler</Button>
        }
      />
    )}

    {restoreDialogOpen && restorePreview && (
      <AlertDialog open={restoreDialogOpen} title={`Restaurer ${restorePreview.nameCount} prénom(s) ?`}
        text="Cette opération est additive et atomique. Les slugs déjà présents seront ignorés ; aucune donnée existante ne sera remplacée ou supprimée. Les versions, leurs statuts et leurs associations seront conservés."
        onDismissRequest={() => setRestoreDialogOpen(false)}
        confirmButton={<Button variant="text" disabled={restoringCatalogue} onClick={() => {setRestoreDialogOpen(false);void restaurerCatalogue();}}>{restoringCatalogue ? "Restauration…" : "Restaurer"}</Button>}
        dismissButton={<Button variant="text" disabled={restoringCatalogue} onClick={() => setRestoreDialogOpen(false)}>Annuler</Button>}
      />
    )}

    {preview && <article><Card as="div" variant="filled" interactive={false} className={styles.preview}>
      <span className={styles.previewLabel}>Aperçu · {preview.identity.gender}</span>
      <h3>{preview.identity.display_name}</h3>
      <p>{preview.content.introduction}</p>
      {preview.content.origin && <section><h4>Origine & signification</h4><p>{preview.content.origin}</p></section>}
      {preview.content.history && <section><h4>Histoire du prénom</h4><p>{preview.content.history}</p></section>}
      {preview.content.usage && <section><h4>Variantes & usages</h4><p>{preview.content.usage}</p></section>}
      {preview.content.symbolic_associations.map((symbol) => <section key={`${symbol.category}-${symbol.value}`}><h4>{symbol.category} · {symbol.value}</h4><p>{symbol.context_note}</p></section>)}
      <Snackbar severity="warning" className={styles.previewWarning}>La validation porte sur la structure du JSON, pas sur la véracité des contenus générés.</Snackbar>
    </Card></article>}

    {imported && !readOnly && <Card as="div" variant="outlined" interactive={false} className={styles.publish}>
      <p>La version {imported.version} est enregistrée en brouillon. Après vérification de l'aperçu, tu peux la publier.</p>
      <Button type="button" disabled={busy} onClick={() => setPublicationDialogOpen(true)}>Publier cette version</Button>
    </Card>}

    {imported && !readOnly && (
      <AlertDialog
        open={publicationDialogOpen}
        title="Publier cette fiche ?"
        text={"La version " + imported.version + " sera rendue publique. La version publiée précédente sera archivée."}
        onDismissRequest={() => setPublicationDialogOpen(false)}
        confirmButton={
          <Button variant="text" onClick={() => {
            setPublicationDialogOpen(false);
            void publier();
          }}>Publier</Button>
        }
        dismissButton={
          <Button variant="text" onClick={() => setPublicationDialogOpen(false)}>Annuler</Button>
        }
      />
    )}

    <section className={styles.library}>
      <h3>Fiches et versions enregistrées</h3>
      <div className={styles.catalogTools}>
        <p>Conserve une sauvegarde JSON de toutes les fiches et de leurs versions, y compris les brouillons et les archives.</p>
        <Button type="button" variant="outlined" disabled={readOnly || exportingCatalogue} onClick={() => void exporterCatalogue()}>
          {exportingCatalogue ? "Préparation de la sauvegarde…" : "Télécharger une sauvegarde JSON"}
        </Button>
      </div>
      <form className={styles.catalogSearch} onSubmit={(event) => {
        event.preventDefault();
        setCatalog([]);
        setCatalogTotal(0);
        setCatalogOffset(0);
        setCatalogNextOffset(null);
        setCatalogFilter(catalogSearch.trim());
        setRefreshKey((current) => current + 1);
      }}>
        <TextField
          id="admin-catalog-search"
          label="Rechercher un prénom ou un slug"
          variant="outlined"
          value={catalogSearch}
          disabled={catalogLoading}
          onChange={(event) => setCatalogSearch(event.target.value)}
        />
        <Button type="submit" variant="outlined" disabled={catalogLoading}>Rechercher</Button>
        {catalogFilter && (
          <Button type="button" variant="text" disabled={catalogLoading} onClick={() => {
            setCatalogSearch("");
            setCatalogFilter("");
            setCatalog([]);
            setCatalogTotal(0);
            setCatalogOffset(0);
            setCatalogNextOffset(null);
            setRefreshKey((current) => current + 1);
          }}>Effacer la recherche</Button>
        )}
      </form>
      {catalogFilter && <p>Résultats pour « {catalogFilter} »</p>}
      <p>{catalog.length} fiche{catalog.length > 1 ? "s" : ""} affichée{catalog.length > 1 ? "s" : ""} sur {catalogTotal}</p>
      {catalogLoading && <p className={styles.notice} role="status">Chargement du catalogue…</p>}
      {!catalogLoading && catalog.length === 0 && <p className={styles.notice} role="status">{catalogFilter ? "Aucun prénom ne correspond à cette recherche." : "Aucune fiche enregistrée."}</p>}
      {catalog.map((name) => <article className={styles.entry} key={name.id}>
        <div className={styles.entryHeading}>
          <strong>{name.display_name}</strong>
          <span>{name.slug}</span>
        </div>
        {[...name.name_profiles].sort((a, b) => b.version - a.version).map((profile) => <div className={styles.versionRow} key={profile.id}>
          <span>Version {profile.version} · {statusLabels[profile.status]} · {new Date(profile.created_at).toLocaleDateString("fr-FR")}</span>
          <Button variant="outlined" type="button" disabled={busy} onClick={() => void previsualiserVersion(profile)}>Prévisualiser</Button>
        </div>)}
      </article>)}
      {catalogNextOffset !== null && <Button variant="outlined" type="button" disabled={catalogLoading} onClick={() => setCatalogOffset(catalogNextOffset)}>Charger les fiches suivantes</Button>}
    </section>
    {message && <Snackbar severity={message.type}>{message.text}</Snackbar>}
  </div>;
}
