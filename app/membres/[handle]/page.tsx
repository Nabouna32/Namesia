import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/material3/Card";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ handle: string }> };
async function getPublicProfile(handle: string) {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_profile", { p_handle: handle.toLowerCase() });
  if (error) throw new Error("Impossible de charger ce profil.");
  return data?.[0] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const profile = await getPublicProfile(handle);
  return profile ? {
    title: `Profil de @${profile.handle}`,
    description: `Commentaires publics de @${profile.handle} sur Namesia.`,
    alternates: { canonical: `/membres/${profile.handle}` },
    robots: { index: false, follow: true }
  } : { robots: { index: false, follow: false } };
}

export default async function PublicMemberProfilePage({ params }: Props) {
  const { handle } = await params;
  const profile = await getPublicProfile(handle);
  if (!profile) notFound();

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_public_profile_comments", { p_handle: profile.handle });
  if (error) throw new Error("Impossible de charger les contributions publiques.");
  const contributions = data ?? [];

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container catalogue">
        <nav className="breadcrumb" aria-label="Fil d’Ariane">
          <ol>
            <li><Link className="inline-link" href="/">Accueil</Link></li>
            <li aria-current="page">Profil communautaire</li>
          </ol>
        </nav>
        <span className="eyebrow">Communauté Namesia</span>
        <h1>@{profile.handle}</h1>
        <p className="page-intro">Pseudonyme public choisi par ce membre. Seuls ses commentaires publiés sont affichés.</p>
        <section aria-labelledby="public-contributions-title">
          <h2 id="public-contributions-title">Commentaires publiés</h2>
          {contributions.length === 0 ? (
            <p>Aucun commentaire publié pour le moment.</p>
          ) : (
            <div className="profile-sections">
              {contributions.map((contribution) => (
                <Card key={contribution.comment_id} as="article" variant="outlined" interactive={false}>
                  <p>{contribution.body}</p>
                  <p className="profile-copy">
                    <Link className="inline-link" href={`/prenoms/${contribution.name_slug}`}>{contribution.name_display_name}</Link>
                    {" · "}
                    <time dateTime={contribution.created_at}>{new Date(contribution.created_at).toLocaleDateString("fr-FR", { dateStyle: "medium" })}</time>
                  </p>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
