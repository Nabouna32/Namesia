import type { Metadata } from "next";
import { Button } from "@/components/material3/Button";
import { AdminClient } from "./admin-client";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false }
};

export default function Administration() {
  const readOnly = process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview";

  return <main id="contenu" tabIndex={-1} className="page-main"><div className="container">
    <span className="eyebrow">Espace privé</span>
    <h1>Administration</h1>
    <p className="page-intro">Gérez les paramètres, le catalogue, la communauté et les statistiques.</p>
    <nav className={styles.actions} aria-label="Autres outils administrateur">
      <Button href="/admin/community" variant="outlined">Modération de la communauté</Button>
      <Button href="/admin/analytics" variant="outlined">Statistiques</Button>
      <Button href="/admin/accounts" variant="outlined">Comptes</Button>
    </nav>
    <AdminClient readOnly={readOnly} />
  </div></main>;
}
