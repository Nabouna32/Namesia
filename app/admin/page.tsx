import type { Metadata } from "next";
import { AdminClient } from "./admin-client";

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
    <p className="page-intro">Gérez les paramètres des comptes et les fiches du catalogue.</p>
    <AdminClient readOnly={readOnly} />
  </div></main>;
}
