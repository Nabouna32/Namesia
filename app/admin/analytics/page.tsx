import type { Metadata } from "next";
import { AdminAccessGate } from "@/components/features/admin/AdminAccessGate";
import { AdminAnalyticsClient } from "@/components/features/admin/AdminAnalyticsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Statistiques administrateur",
  robots: { index: false, follow: false }
};

export default function AdminAnalyticsPage() {
  const readOnly = process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview";

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Espace privé</span>
        <h1>Statistiques</h1>
        <p className="page-intro">Suivez l'activité du catalogue et les contributions de la communauté.</p>
        <AdminAccessGate redirectPath="/admin/analytics" readOnly={readOnly}>
          <AdminAnalyticsClient />
        </AdminAccessGate>
      </div>
    </main>
  );
}
