import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileSettings } from "@/components/features/account/ProfileSettings";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profil communautaire",
  description: "Gérez la visibilité facultative de votre pseudonyme Namesia.",
  robots: { index: false, follow: false }
};

export default async function AccountProfilePage() {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError) throw new Error("Impossible de vérifier votre session.");
  if (!user) redirect("/compte?redirect=%2Fcompte%2Fprofil");

  const { data: profile, error } = await supabase
    .from("user_profiles")
    .select("handle, is_public")
    .maybeSingle();

  if (error) throw new Error("Impossible de charger vos préférences de profil.");

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Votre espace personnel</span>
        <h1>Profil communautaire</h1>
        <p className="page-intro">Choisissez si votre pseudonyme et vos commentaires peuvent être associés publiquement.</p>
        <ProfileSettings initialProfile={profile} />
      </div>
    </main>
  );
}
