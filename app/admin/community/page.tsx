import type { Metadata } from "next";
import { AdminAccessGate } from "@/components/features/admin/AdminAccessGate";
import { AdminCommunityClient } from "@/components/features/admin/AdminCommunityClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Modération de la communauté",
  robots: { index: false, follow: false }
};

export default function AdminCommunityPage() {
  const readOnly = process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview";

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Espace privé</span>
        <h1>Modération</h1>
        <p className="page-intro">Validez les commentaires et traitez les signalements envoyés par les membres.</p>
        <AdminAccessGate redirectPath="/admin/community" readOnly={readOnly}>
          <AdminCommunityClient readOnly={readOnly} />
        </AdminAccessGate>
      </div>
    </main>
  );
}
