import type { Metadata } from "next";
import { AdminAccessGate } from "@/components/features/admin/AdminAccessGate";
import { AdminAccountsClient } from "@/components/features/admin/AdminAccountsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Comptes administrateur",
  robots: { index: false, follow: false }
};

export default function AdminAccountsPage() {
  const readOnly = process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview";

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Espace privé</span>
        <h1>Comptes</h1>
        <p className="page-intro">Consultez les comptes inscrits et leurs contributions.</p>
        <AdminAccessGate redirectPath="/admin/accounts" readOnly={readOnly}>
          <AdminAccountsClient />
        </AdminAccessGate>
      </div>
    </main>
  );
}
