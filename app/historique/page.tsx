import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HistoryClient, type HistoryEntry } from "@/components/features/history/HistoryClient";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getNamesIndex } from "@/lib/names";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Historique de consultation",
  description: "Retrouvez les fiches de prénoms consultées depuis votre compte Namesia.",
  robots: { index: false, follow: false }
};

export default async function HistoryPage() {
  const supabase = createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError) throw new Error("Impossible de vérifier votre session.");
  if (!user) redirect("/compte?redirect=%2Fhistorique");

  const { data: preference, error: preferenceError } = await supabase
    .from("user_preferences")
    .select("history_enabled")
    .eq("user_id", user.id)
    .maybeSingle();

  if (preferenceError) throw new Error("Impossible de lire vos préférences de confidentialité.");

  let entries: HistoryEntry[] = [];
  if (preference?.history_enabled) {
    const [historyResult, names] = await Promise.all([
      supabase
        .from("user_name_history")
        .select("name_id,last_viewed_at")
        .eq("user_id", user.id)
        .order("last_viewed_at", { ascending: false })
        .limit(1000),
      getNamesIndex()
    ]);

    if (historyResult.error || !historyResult.data) {
      throw new Error("Impossible de charger votre historique de consultation.");
    }

    const namesById = new Map(names.map((name) => [name.id, name]));
    entries = historyResult.data.flatMap((row) => {
      const name = namesById.get(row.name_id);
      return name
        ? [{ nameId: row.name_id, slug: name.slug, name: name.name, lastViewedAt: row.last_viewed_at }]
        : [];
    });
  }

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container catalogue">
        <span className="eyebrow">Votre espace personnel</span>
        <h1>Votre historique</h1>
        <p className="page-intro">Retrouvez les fiches que vous avez consultées. Vous gardez le contrôle sur leur enregistrement et leur suppression.</p>
        <HistoryClient userId={user.id} initialEnabled={preference?.history_enabled ?? false} initialEntries={entries} />
      </div>
    </main>
  );
}
