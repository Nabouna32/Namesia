import type { Metadata } from "next";
import { AdminAccessGate } from "@/components/features/admin/AdminAccessGate";
import { AdminAccountContributionsClient } from "@/components/features/admin/AdminAccountContributionsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contributions du compte",
  robots: { index: false, follow: false }
};

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminAccountContributionsPage({ params }: Props) {
  const { id } = await params;
  const readOnly = process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview";

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Espace privé</span>
        <h1>Contributions du compte</h1>
        <p className="page-intro">Consultez les commentaires et notes déposés par ce compte.</p>
        <AdminAccessGate redirectPath={`/admin/accounts/${id}`} readOnly={readOnly}>
          <AdminAccountContributionsClient accountId={id} />
        </AdminAccessGate>
      </div>
    </main>
  );
}
