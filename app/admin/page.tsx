import type { Metadata } from "next";
import { AdminClient } from "./admin-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administration",
  robots: { index: false, follow: false }
};

export default function Administration() {
  return <main id="contenu" tabIndex={-1} className="page-main"><div className="container">
    <span className="eyebrow">Espace privé</span>
    <h1>Administration</h1>
    <p className="page-intro">Importer une fiche JSON, la vérifier, puis décider explicitement de sa publication.</p>
    {process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview" ? (
      <p className="page-intro">Attention : cette Preview utilise le projet Supabase de production. Les imports créent de vrais brouillons et une publication modifie le catalogue public.</p>
    ) : null}
    <AdminClient />
  </div></main>;
}
