"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { AlertDialog } from "@/components/material3/AlertDialog";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { DeleteAccountSection } from "@/components/features/account/DeleteAccountSection";
import { AccountContributions } from "@/components/features/account/AccountContributions";
import { Snackbar } from "@/components/material3/Snackbar";
import { TextField } from "@/components/material3/TextField";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { validatePassword } from "@/lib/auth-password";
import { readAllPersonalDataPages } from "@/lib/personal-data-export";
import { verifyAdminAccess } from "@/lib/admin-auth-core";
import styles from "./account.module.css";

export type AccountMode = "login" | "register" | "forgot" | "recovery" | "change";

type Props = {
  redirectTo: string;
  initialMode: AccountMode;
  emailConfirmed: boolean;
  signupEnabled: boolean;
};

type Feedback = { text: string; type: "info" | "success" | "error" };

const supabase = createSupabaseBrowserClient();

export function AccountClient({ redirectTo, initialMode, emailConfirmed, signupEnabled }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<AccountMode>(initialMode);
  const [session, setSession] = useState<Session | null>(null);
  const [adminAccess, setAdminAccess] = useState<"checking" | "authorized" | "denied" | "error">("checking");
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(
    emailConfirmed ? { text: "Adresse e-mail confirmée.", type: "success" } : null
  );
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sessionsDialogOpen, setSessionsDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setMode("recovery");
        setFeedback({ text: "Choisissez votre nouveau mot de passe.", type: "info" });
      } else if (event === "SIGNED_IN") {
        setMode("login");
      }
    });

    const recoveryUrl = new URL(window.location.href);
    const recoveryFragment = new URLSearchParams(recoveryUrl.hash.slice(1));
    const recoveryTokens = recoveryFragment.getAll("token_hash");
    const recoveryTypes = recoveryFragment.getAll("type");

    if (recoveryFragment.has("token_hash") || recoveryFragment.has("type")) {
      recoveryUrl.hash = "";
      window.history.replaceState(window.history.state, "", recoveryUrl.pathname + recoveryUrl.search);
      setMode("recovery");

      if (recoveryTokens.length !== 1 || recoveryTypes.length !== 1 || recoveryTypes[0] !== "recovery" || !recoveryTokens[0]) {
        setFeedback({ text: "Le lien de récupération est invalide. Demandez un nouveau lien pour continuer.", type: "error" });
        setChecking(false);
      } else {
        void supabase.auth.verifyOtp({
          token_hash: recoveryTokens[0],
          type: "recovery"
        }).then(({ data, error }) => {
          if (!active) return;
          if (error || !data.session) {
            setSession(null);
            setFeedback({ text: "Ce lien de récupération est invalide, expiré ou déjà utilisé. Demandez un nouveau lien pour continuer.", type: "error" });
            setChecking(false);
            return;
          }

          setSession(data.session);
          setMode("recovery");
          setFeedback({ text: "Lien validé. Choisissez votre nouveau mot de passe.", type: "info" });
          setChecking(false);
        }).catch(() => {
          if (!active) return;
          setSession(null);
          setFeedback({ text: "La validation du lien de récupération a échoué. Demandez un nouveau lien pour continuer.", type: "error" });
          setChecking(false);
        });
      }
    } else {
      void supabase.auth.getSession().then(({ data, error }) => {
        if (error) throw error;
        if (!active) return;
        setSession(data.session);
        if (data.session && initialMode !== "recovery") setMode("login");
        setChecking(false);
      }).catch(() => {
        if (!active) return;
        setFeedback({ text: "Impossible de vérifier votre session. Réessayez dans un instant.", type: "error" });
        setChecking(false);
      });
    }

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initialMode]);

  useEffect(() => {
    let active = true;

    if (!session) {
      setAdminAccess("denied");
      return () => {
        active = false;
      };
    }

    setAdminAccess("checking");
    void verifyAdminAccess(() => supabase.rpc("is_namesia_admin"))
      .then((authorized) => {
        if (active) setAdminAccess(authorized ? "authorized" : "denied");
      })
      .catch(() => {
        if (!active) return;
        setAdminAccess("error");
        setFeedback({
          text: "Impossible de vérifier vos droits administrateur. Le raccourci reste masqué.",
          type: "error"
        });
      });

    return () => {
      active = false;
    };
  }, [session?.user.id]);

  useEffect(() => {
    if (!checking && session && redirectTo !== "/" && mode !== "recovery" && mode !== "change") {
      router.replace(redirectTo);
    }
  }, [checking, mode, redirectTo, router, session]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);

    try {
      if (mode === "register" || mode === "recovery") {
        const passwordError = validatePassword(password);
        if (passwordError) {
          setFeedback({ text: passwordError, type: "error" });
          return;
        }
        if (password !== confirmation) {
          setFeedback({ text: "Les deux mots de passe ne correspondent pas.", type: "error" });
          return;
        }
      }

      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + "/compte?redirect=" + encodeURIComponent(redirectTo) + "&confirmed=1"
          }
        });
        if (error) {
          setFeedback({
            text: error.status === 403
              ? "Les créations de compte sont temporairement indisponibles."
              : "L'inscription n'a pas pu être finalisée. Vérifiez les informations et réessayez plus tard.",
            type: "error"
          });
        } else {
          setFeedback({ text: "Consultez votre boîte e-mail pour confirmer votre compte.", type: "success" });
        }
        setPassword("");
        setConfirmation("");
        return;
      }

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) {
          setFeedback({ text: "Adresse e-mail ou mot de passe incorrect.", type: "error" });
        } else {
          setPassword("");
          if (redirectTo !== "/") router.replace(redirectTo);
          else setFeedback({ text: "Vous êtes connecté à votre compte Namesia.", type: "success" });
        }
        return;
      }

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + "/compte?redirect=" + encodeURIComponent(redirectTo) + "&mode=recovery"
        });
        setFeedback({
          text: error
            ? "La demande n'a pas pu être traitée pour le moment. Réessayez plus tard."
            : "Si un compte correspond à cette adresse, un lien de récupération sera envoyé.",
          type: error ? "error" : "success"
        });
        return;
      }

      if (mode === "recovery") {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          setFeedback({ text: "Le nouveau mot de passe n'a pas pu être enregistré. Le lien a peut-être expiré.", type: "error" });
        } else {
          setPassword("");
          setConfirmation("");
          setMode("login");
          setFeedback({ text: "Votre mot de passe a été modifié.", type: "success" });
        }
      }
    } catch {
      setFeedback({ text: "Le service de compte est momentanément indisponible. Réessayez plus tard.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);

    const passwordError = validatePassword(password);
    if (passwordError) {
      setFeedback({ text: passwordError, type: "error" });
      setBusy(false);
      return;
    }
    if (password !== confirmation) {
      setFeedback({ text: "Les deux mots de passe ne correspondent pas.", type: "error" });
      setBusy(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password,
        current_password: currentPassword
      });
      if (error) {
        setFeedback({ text: "Le mot de passe actuel est incorrect ou la modification a échoué.", type: "error" });
      } else {
        setPassword("");
        setConfirmation("");
        setCurrentPassword("");
        setMode("login");
        setFeedback({ text: "Votre mot de passe a été modifié.", type: "success" });
      }
    } catch {
      setFeedback({ text: "Le service de compte est momentanément indisponible.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session?.user.email) {
      setFeedback({ text: "L'adresse e-mail actuelle du compte est indisponible.", type: "error" });
      return;
    }

    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail === session.user.email.toLowerCase()) {
      setFeedback({ text: "Saisissez une adresse e-mail différente de l'adresse actuelle.", type: "error" });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const { error: verificationError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password: emailCurrentPassword
      });
      if (verificationError) {
        setFeedback({ text: "Le mot de passe actuel est incorrect.", type: "error" });
        return;
      }

      const { error } = await supabase.auth.updateUser(
        { email: normalizedEmail },
        { emailRedirectTo: window.location.origin + "/compte?redirect=" + encodeURIComponent("/") + "&confirmed=1" }
      );
      if (error) {
        setFeedback({ text: "La demande de changement d'adresse e-mail n'a pas pu être enregistrée. Vérifiez l'adresse et réessayez.", type: "error" });
        return;
      }

      setNewEmail("");
      setEmailCurrentPassword("");
      setFeedback({
        text: "Demande enregistrée. Suivez le lien de confirmation envoyé par Supabase Auth ; votre adresse actuelle reste active jusque-là.",
        type: "success"
      });
    } catch {
      setFeedback({ text: "Le service de compte est momentanément indisponible. Réessayez plus tard.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    const { error } = await supabase.auth.signOut({ scope: "local" });
    setBusy(false);
    if (error) {
      setFeedback({ text: "La déconnexion n'a pas pu être finalisée. Réessayez.", type: "error" });
      return;
    }
    setSession(null);
    setMode("login");
    setFeedback({ text: "Vous êtes déconnecté.", type: "success" });
    router.refresh();
  }

  async function signOutOtherSessions() {
    if (!session || busy) return;

    setBusy(true);
    setFeedback(null);

    try {
      const { error } = await supabase.auth.signOut({ scope: "others" });
      if (error) throw error;
      setSessionsDialogOpen(false);
      setFeedback({ text: "Les autres sessions ont été déconnectées. Cette session reste active.", type: "success" });
    } catch {
      setFeedback({ text: "Les autres sessions n'ont pas pu être déconnectées. Réessayez.", type: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function exportPersonalData() {
    if (!session || exporting || busy) return;
    if (!session.user.email) {
      setFeedback({ text: "L'adresse e-mail du compte est indisponible.", type: "error" });
      return;
    }

    setExporting(true);
    setFeedback(null);

    try {
      const [
        favorites,
        preferencesResult,
        history,
        ratings,
        comments,
        reports,
        profileResult
      ] = await Promise.all([
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.from("user_favorites")
            .select("name_id, created_at", includeExactCount ? { count: "exact" } : undefined)
            .order("created_at", { ascending: false })
            .order("name_id", { ascending: true })
            .range(start, end)
        ),
        supabase.from("user_preferences").select("history_enabled, updated_at").maybeSingle(),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.from("user_name_history")
            .select("name_id, last_viewed_at, created_at", includeExactCount ? { count: "exact" } : undefined)
            .order("last_viewed_at", { ascending: false })
            .order("name_id", { ascending: true })
            .range(start, end)
        ),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_ratings", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("updated_at", { ascending: false })
            .order("name_id", { ascending: true })
            .range(start, end)
        ),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_comments", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(start, end)
        ),
        readAllPersonalDataPages((start, end, includeExactCount) =>
          supabase.rpc("get_my_name_comment_reports", {}, includeExactCount ? { count: "exact" } : undefined)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(start, end)
        ),
        supabase.from("user_profiles")
          .select("handle, is_public, created_at, updated_at")
          .maybeSingle()
      ]);

      if (preferencesResult.error) throw preferencesResult.error;
      if (profileResult.error) throw profileResult.error;

      const exportData = {
        format: "namesia-personal-data",
        version: 1,
        exportedAt: new Date().toISOString(),
        account: {
          email: session.user.email,
          createdAt: session.user.created_at
        },
        preferences: preferencesResult.data,
        communityProfile: profileResult.data,
        favorites: favorites,
        history: history,
        ratings: ratings,
        comments: comments,
        reports: reports
      };

      const file = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `namesia-donnees-personnelles-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setFeedback({ text: "Votre export de données personnelles a été préparé.", type: "success" });
    } catch (error) {
      console.error("Export des données personnelles impossible :", error);
      setFeedback({ text: "L'export de vos données n'a pas pu être préparé. Réessayez plus tard.", type: "error" });
    } finally {
      setExporting(false);
    }
  }

  const pageTitle = session
    ? mode === "change" ? "Modifier le mot de passe" : mode === "recovery" ? "Choisir un nouveau mot de passe" : "Vous êtes connecté"
    : mode === "register" ? "Créer un compte" : mode === "forgot" ? "Mot de passe oublié" : mode === "recovery" ? "Réinitialiser le mot de passe" : "Connexion";
  const pageDescription = mode === "register"
    ? "Créez un compte pour retrouver vos favoris sur tous vos appareils."
    : mode === "forgot"
      ? "Recevez un lien pour réinitialiser votre mot de passe."
      : mode === "recovery" || mode === "change"
        ? "Choisissez un nouveau mot de passe pour votre compte."
        : session
          ? "Retrouvez vos favoris et gérez votre accès."
          : "Connectez-vous pour retrouver vos favoris sur tous vos appareils. Les fiches restent accessibles sans compte.";

  return (
    <div className={styles.accountContainer} data-testid="account-container">
      <header className={styles.pageHeading}>
        <h1 className={styles.pageTitle}>Votre compte</h1>
        <p className={styles.pageDescription}>{pageDescription}</p>
      </header>

      {checking ? (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}><p className={styles.loading} role="status">Vérification de votre session…</p></Card>
      ) : session && mode === "change" ? (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
          <h2>{pageTitle}</h2>
          <form className={styles.form} onSubmit={changePassword}>
            <TextField id="account-current-password" label="Mot de passe actuel" variant="outlined" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
            <TextField id="account-new-password" label="Nouveau mot de passe" variant="outlined" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} supportingText="8 caractères minimum, avec au moins une majuscule et un chiffre." />
            <TextField id="account-confirm-password" label="Confirmer le nouveau mot de passe" variant="outlined" type="password" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer le mot de passe"}</Button>
          </form>
          <div className={styles.actions}>
            <Button variant="text" type="button" disabled={busy} onClick={() => setMode("login")}>Annuler</Button>
          </div>
          {feedback && <Snackbar severity={feedback.type}>{feedback.text}</Snackbar>}
        </Card>
      ) : session && mode === "recovery" ? (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
          <h2>{pageTitle}</h2>
          <form className={styles.form} onSubmit={submit}>
            <TextField id="account-recovery-password" label="Nouveau mot de passe" variant="outlined" type="password" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} supportingText="8 caractères minimum, avec au moins une majuscule et un chiffre." />
            <TextField id="account-recovery-confirm-password" label="Confirmer le nouveau mot de passe" variant="outlined" type="password" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
            <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Réinitialiser mon mot de passe"}</Button>
          </form>
          {feedback && <Snackbar severity={feedback.type}>{feedback.text}</Snackbar>}
        </Card>
      ) : session && mode !== "recovery" ? (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
          <h2>{pageTitle}</h2>
          <p className={styles.accountEmail}>{session.user.email}</p>
          <section className={styles.accountSection} aria-labelledby="account-email-heading">
            <h3 id="account-email-heading" className={styles.accountSectionTitle}>Modifier l’adresse e-mail</h3>
            <form className={styles.form} onSubmit={(event) => void changeEmail(event)}>
              <TextField id="account-new-email" label="Nouvelle adresse e-mail" variant="outlined" type="email" autoComplete="email" required value={newEmail} onChange={(event) => setNewEmail(event.target.value)} />
              <TextField id="account-email-current-password" label="Mot de passe actuel" variant="outlined" type="password" autoComplete="current-password" required value={emailCurrentPassword} onChange={(event) => setEmailCurrentPassword(event.target.value)} />
              <Button type="submit" disabled={busy || exporting}>{busy ? "Enregistrement…" : "Demander le changement d’adresse"}</Button>
            </form>
          </section>
          <div className={styles.actions}>
            <Button type="button" onClick={() => {
              setMode("change");
              setPassword("");
              setConfirmation("");
              setCurrentPassword("");
              setFeedback(null);
            }}>Modifier le mot de passe</Button>
            {adminAccess === "authorized" && <Button href="/admin" variant="outlined">Tableau de bord administrateur</Button>}
            <Button href="/compte/profil" variant="text">Profil communautaire</Button>
            <Button href="/favoris" variant="text">Mes favoris</Button>
            <Button href="/historique" variant="text">Historique de consultation</Button>
            <Button type="button" variant="outlined" disabled={busy || exporting} onClick={() => void exportPersonalData()}>{exporting ? "Préparation de l’export…" : "Télécharger mes données"}</Button>
            <Button variant="text" type="button" disabled={busy} onClick={() => void signOut()}>Se déconnecter</Button>
            <Button variant="text" type="button" disabled={busy || exporting} onClick={() => setSessionsDialogOpen(true)}>Déconnecter les autres appareils</Button>
          </div>
          <AccountContributions userId={session.user.id} />
          <DeleteAccountSection />
          <AlertDialog
            open={sessionsDialogOpen}
            onDismissRequest={() => setSessionsDialogOpen(false)}
            title="Déconnecter les autres appareils ?"
            text="Les autres appareils devront se reconnecter. Les jetons d’accès déjà émis peuvent rester valides jusqu’à leur expiration."
            confirmButton={<Button type="button" disabled={busy} onClick={() => void signOutOtherSessions()}>Déconnecter les autres appareils</Button>}
            dismissButton={<Button type="button" variant="text" disabled={busy} onClick={() => setSessionsDialogOpen(false)}>Annuler</Button>}
          />
          {feedback && <Snackbar severity={feedback.type}>{feedback.text}</Snackbar>}
        </Card>
      ) : mode === "recovery" && !session ? (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
          <h2>{pageTitle}</h2>
          {feedback && <Snackbar severity={feedback.type}>{feedback.text}</Snackbar>}
          <div className={styles.actions}>
            <Button variant="outlined" type="button" disabled={busy} onClick={() => {
              setMode("forgot");
              setFeedback(null);
              setPassword("");
              setConfirmation("");
            }}>Demander un nouveau lien</Button>
          </div>
        </Card>
      ) : (
        <Card as="section" variant="outlined" interactive={false} className={styles.panel}>
          <h2>{pageTitle}</h2>
          <form className={styles.form} onSubmit={submit}>
            <TextField id="account-email" label="Adresse e-mail" variant="outlined" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            {mode !== "forgot" && <>
              <TextField id="account-password" label="Mot de passe" variant="outlined" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required value={password} onChange={(event) => setPassword(event.target.value)} supportingText={mode === "register" ? "8 caractères minimum, avec au moins une majuscule et un chiffre." : undefined} />
              {mode === "register" && <TextField id="account-password-confirm" label="Confirmer le mot de passe" variant="outlined" type="password" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />}
            </>}
            {mode === "login" && (
              <div className={styles.forgotAction}>
                <Button variant="text" type="button" disabled={busy} onClick={() => {
                  setMode("forgot");
                  setFeedback(null);
                  setPassword("");
                }}>Mot de passe oublié ?</Button>
              </div>
            )}
            <Button type="submit" disabled={busy}>{busy ? "Veuillez patienter…" : mode === "register" ? "Créer mon compte" : mode === "forgot" ? "Envoyer le lien de récupération" : "Se connecter"}</Button>
          </form>
          <div className={styles.actions}>
            {mode !== "login" && <Button variant="text" type="button" disabled={busy} onClick={() => {
              setMode("login");
              setFeedback(null);
              setPassword("");
              setConfirmation("");
            }}>Retour à la connexion</Button>}
            {mode === "login" && (
              signupEnabled
                ? <Button variant="text" type="button" disabled={busy} onClick={() => {
                    setMode("register");
                    setFeedback(null);
                    setPassword("");
                  }}>Créer un compte</Button>
                : <Button variant="text" type="button" disabled>Créer un compte</Button>
            )}
          </div>
          {feedback && <Snackbar severity={feedback.type}>{feedback.text}</Snackbar>}
        </Card>
      )}
    </div>
  );
}
