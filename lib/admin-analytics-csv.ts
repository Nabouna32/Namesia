import type { AdminAnalytics } from "@/lib/admin-analytics";

type CsvValue = string | number;

function escapeCsvCell(value: CsvValue): string {
  const raw = String(value);
  const safe = /^[\s\u0000-\u001F]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildAdminAnalyticsCsv(analytics: AdminAnalytics): string {
  const rows: CsvValue[][] = [
    ["Catégorie", "Date UTC", "Indicateur", "Valeur", "Prénom", "Slug"],
    ["Synthèse", "", "Prénoms publiés", analytics.publishedNames, "", ""],
    ["Synthèse", "", "Comptes inscrits", analytics.registeredUsers, "", ""],
    ["Synthèse", "", "Nouveaux comptes sur 30 jours", analytics.usersLast30Days, "", ""],
    ["Synthèse", "", "Favoris enregistrés", analytics.favoritesTotal, "", ""],
    ["Synthèse", "", "Nouveaux favoris sur 30 jours", analytics.favoritesLast30Days, "", ""],
    ["Synthèse", "", "Comptes avec historique activé", analytics.historyEnabledAccounts, "", ""],
    ["Synthèse", "", "Entrées d'historique", analytics.historyEntries, "", ""],
    ["Synthèse", "", "Notes déposées", analytics.ratingsTotal, "", ""],
    ["Synthèse", "", "Nouvelles notes sur 30 jours", analytics.ratingsLast30Days, "", ""],
    ["Synthèse", "", "Note moyenne sur 5", analytics.averageRating, "", ""],
    ["Synthèse", "", "Commentaires publiés", analytics.publishedComments, "", ""],
    ["Synthèse", "", "Commentaires en attente", analytics.pendingComments, "", ""],
    ["Synthèse", "", "Commentaires refusés", analytics.rejectedComments, "", ""],
    ["Synthèse", "", "Commentaires déposés sur 30 jours", analytics.commentsLast30Days, "", ""],
    ["Synthèse", "", "Signalements en attente", analytics.pendingReports, "", ""],
    ["Recherche", "", "Recherches effectuées sur 30 jours", analytics.searchMetrics.searchesLast30Days, "", ""],
    ["Recherche", "", "Recherches sans résultat exact sur 30 jours", analytics.searchMetrics.zeroResultsLast30Days, "", ""],
    ["Recherche", "", "Clics vers une fiche sur 30 jours", analytics.searchMetrics.resultClicksLast30Days, "", ""],
    ["Recherche", "", "Reformulations après zéro résultat sur 30 jours", analytics.searchMetrics.reformulationsLast30Days, "", ""],
    ["Catalogue", "", "Prénoms référencés", analytics.catalogueHealth.totalNames, "", ""],
    ["Catalogue", "", "Fiches publiées", analytics.catalogueHealth.publishedProfiles, "", ""],
    ["Catalogue", "", "Brouillons à traiter", analytics.catalogueHealth.draftProfiles, "", ""],
    ["Catalogue", "", "Versions archivées", analytics.catalogueHealth.archivedProfiles, "", ""],
    ["Catalogue", "", "Prénoms sans fiche publiée", analytics.catalogueHealth.namesWithoutPublishedProfile, "", ""],
    ["Catalogue", "", "Prénoms sans aucune version", analytics.catalogueHealth.namesWithoutAnyProfile, "", ""]
  ];

  for (const point of analytics.searchMetrics.daily) {
    rows.push(
      ["Recherche quotidienne",point.date,"Recherches effectuées",point.searches,"",""],
      ["Recherche quotidienne",point.date,"Sans résultat exact",point.zeroResults,"",""],
      ["Recherche quotidienne",point.date,"Clics vers une fiche",point.resultClicks,"",""],
      ["Recherche quotidienne",point.date,"Reformulations",point.reformulations,"",""]
    );
  }
  for (const point of analytics.activityTrend) {
    rows.push(
      ["Activité quotidienne", point.date, "Nouveaux comptes", point.newUsers, "", ""],
      ["Activité quotidienne", point.date, "Nouveaux favoris", point.favorites, "", ""],
      ["Activité quotidienne", point.date, "Nouvelles notes", point.ratings, "", ""],
      ["Activité quotidienne", point.date, "Nouveaux commentaires", point.comments, "", ""]
    );
  }

  for (const name of analytics.topFavoritedNames) {
    rows.push(["Classement favoris", "", "Nombre de favoris", name.count, name.name, name.slug]);
  }

  for (const name of analytics.topRatedNames) {
    rows.push(
      ["Classement notes", "", "Note moyenne sur 5", name.averageRating, name.name, name.slug],
      ["Classement notes", "", "Nombre de notes", name.ratingCount, name.name, name.slug]
    );
  }

  return `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(";")).join("\r\n")}`;
}
