"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar } from "@/components/material3/Snackbar";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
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
        const result = await verifyAdminAccess(nextSession.access_token);
        if (!active) return;
        setAuthorized(result.allowed);
        setMessage(result.error ?? null);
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
      <Card as="section" variant="outlined" interactive={false} className={styles.stateCard}>
        <p>Vérification de l'accès administrateur…</p>
      </Card>
    );
  }

  if (!session) {
    return (
      <Card as="section" variant="outlined" interactive={false} className={styles.stateCard}>
        <h2>Connexion requise</h2>
        <p>Connectez-vous avec un compte administrateur pour accéder à cet espace.</p>
        <Button href={`/compte?redirect=${encodeURIComponent(redirectPath)}`} variant="filled">
          Se connecter
        </Button>
      </Card>
    );
  }

  if (!authorized) {
    return (
      <Card as="section" variant="outlined" interactive={false} className={styles.stateCard}>
        <h2>Accès réservé</h2>
        <p>{message ?? "Ce compte ne possède pas les droits administrateur."}</p>
        <Button href="/admin" variant="outlined">Retour à l'administration</Button>
      </Card>
    );
  }

  return (
    <div className={styles.content}>
      {readOnly && (
        <Snackbar severity="warning">
          Aperçu en lecture seule : les actions de modération sont désactivées.
        </Snackbar>
      )}
      {children}
    </div>
  );
}
