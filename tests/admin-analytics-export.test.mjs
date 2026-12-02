import assert from "node:assert/strict";
import test from "node:test";
import { buildAdminAnalyticsCsv } from "../lib/admin-analytics-csv.ts";
import { readFile } from "node:fs/promises";

const client = await readFile(new URL("../components/features/admin/AdminAnalyticsClient.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../components/features/admin/AdminAnalyticsClient.module.css", import.meta.url), "utf8");

const analytics = {
  publishedNames: 4,
  registeredUsers: 2,
  usersLast30Days: 1,
  favoritesTotal: 3,
  favoritesLast30Days: 2,
  historyEnabledAccounts: 1,
  historyEntries: 8,
  ratingsTotal: 2,
  ratingsLast30Days: 1,
  averageRating: 4.5,
  publishedComments: 1,
  pendingComments: 2,
  rejectedComments: 0,
  commentsLast30Days: 3,
  pendingReports: 1,
  catalogueHealth: {
    totalNames: 6,
    publishedProfiles: 4,
    draftProfiles: 2,
    archivedProfiles: 1,
    namesWithoutPublishedProfile: 2,
    namesWithoutAnyProfile: 0
  },
  searchMetrics:{
    searchesLast30Days:12,zeroResultsLast30Days:3,resultClicksLast30Days:5,reformulationsLast30Days:2,
    daily:[{date:"2026-12-02",searches:12,zeroResults:3,resultClicks:5,reformulations:2}]
  },
  activityTrend: [{
    date: "2026-12-02",
    newUsers: 1,
    favorites: 2,
    ratings: 3,
    comments: 4
  }],
  topFavoritedNames: [{
    name: '=HYPERLINK("https://example.com";"cliquer")',
    slug: "amelie",
    count: 3
  }, {
    name: ' =1+1',
    slug: "formula",
    count: 1
  }],
  topRatedNames: [{
    name: "Prénom; test",
    slug: "prenom-test",
    averageRating: 4.5,
    ratingCount: 3
  }]
};

test("l'export contient la synthèse, la santé du catalogue, les tendances et les classements", () => {
  const csv = buildAdminAnalyticsCsv(analytics);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /\"Catégorie\";\"Date UTC\";\"Indicateur\";\"Valeur\";\"Prénom\";\"Slug\"/);
  assert.match(csv, /Prénoms référencés/);
  assert.match(csv, /Brouillons à traiter/);
  assert.match(csv, /Activité quotidienne/);
  assert.match(csv, /Recherches effectuées sur 30 jours/);
  assert.match(csv, /Recherche quotidienne/);
  assert.match(csv, /2026-12-02/);
  assert.match(csv, /Classement favoris/);
  assert.match(csv, /Classement notes/);
});

test("l'export protège les cellules contre l'injection de formules CSV et échappe les guillemets", () => {
  const csv = buildAdminAnalyticsCsv(analytics);
  assert.ok(csv.includes("\"'=HYPERLINK(\"\"https://example.com\"\";\"\"cliquer\"\")\""));
  assert.ok(csv.includes("\"' =1+1\""));
  assert.ok(csv.includes("\"Prénom; test\""));
  assert.ok(!csv.includes("\"=HYPERLINK"));
});

test("l'export reste agrégé et ne contient aucun identifiant ou e-mail de compte", () => {
  const csv = buildAdminAnalyticsCsv(analytics);
  assert.doesNotMatch(csv, /user_id|email|@gmx\.fr/i);
});

test("le tableau de bord propose un téléchargement CSV utilisable sur mobile", () => {
  assert.match(client, /Exporter les données \(CSV\)/);
  assert.match(client, /Qualité de recherche/);
  assert.match(client, /analytics\.searchMetrics\.daily\.map/);
  assert.match(client, /buildAdminAnalyticsCsv\(currentAnalytics\)/);
  assert.match(client, /text\/csv;charset=utf-8/);
  assert.match(client, /link\.click\(\)/);
  assert.match(client, /URL\.revokeObjectURL\(url\)/);
  assert.match(styles, /\.adminAnalyticsHeader/);
  assert.match(styles, /@media \(max-width: 640px\)/);
});
