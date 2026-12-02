"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar } from "@/components/material3/Snackbar";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { verifyAdminAccess } from "@/lib/admin-auth-core";
import styles from "./AdminAccessGate.module.css";

const supabase = createSupabaseBrowserClient();

export function AdminAccessGate({
  children,
  redirectPath,
  readOnly
}: Readonly<{
  children: ReactNode;
  redirectPath: string;
  readOnly: boolean;
}>) {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkAccess(nextSession: Session | null) {
      if (!active) return;
      setSession(nextSession);
      setChecking(true);
      setMessage(null);

      if (!nextSession) {
        setAuthorized(false);
        setChecking(false);
        return;
      }

      try {
        const allowed = await verifyAdminAccess(() => supabase.rpc("is_namesia_admin"));
        if (!active) return;
        setAuthorized(allowed);
      } catch (error) {
        if (!active) return;
        console.error("La vérification du rôle administrateur a échoué :", error);
        setAuthorized(false);
        setMessage("L'accès administrateur n'a pas pu être vérifié.");
      } finally {
        if (active) setChecking(false);
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void checkAccess(nextSession);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      return checkAccess(data.session);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Impossible de lire la session administrateur :", error);
      setMessage("La session n'a pas pu être vérifiée.");
      setChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (checking) {
    return (
      <Card as="section" variant="outlined" interactive={false} className={styles.adminAccessGateStateCard}>
        <p className={styles.adminAccessGateDescription}>Vérification de l'accès administrateur…</p>
      </Card>
    );
  }

  if (!session) {
    return (
      <Card as="section" variant="outlined" interactive={false} className={styles.adminAccessGateStateCard}>
        <h2 className={styles.adminAccessGateTitle}>Connexion requise</h2>
        <p className={styles.adminAccessGateDescription}>Connectez-vous avec un compte administrateur pour accéder à cet espace.</p>
        <Button href={`/compte?redirect=${encodeURIComponent(redirectPath)}`} variant="filled">
          Se connecter
        </Button>
      </Card>
    );
  }

  if (!authorized) {
    return (
      <Card as="section" variant="outlined" interactive={false} className={styles.adminAccessGateStateCard}>
        <h2 className={styles.adminAccessGateTitle}>Accès réservé</h2>
        <p className={styles.adminAccessGateDescription}>{message ?? "Ce compte ne possède pas les droits administrateur."}</p>
        <Button href="/admin" variant="outlined">Retour à l'administration</Button>
      </Card>
    );
  }

  return (
    <div className={styles.adminAccessGateContent}>
      {readOnly && (
        <Snackbar severity="warning">
          Aperçu en lecture seule : les actions de modération sont désactivées.
        </Snackbar>
      )}
      {children}
    </div>
  );
}
