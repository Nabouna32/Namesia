import assert from "node:assert/strict";
import test from "node:test";
import { parseAdminAnalytics } from "../lib/admin-analytics.ts";

const baseAnalytics = {
  publishedNames: 2,
  registeredUsers: 1,
  usersLast30Days: 0,
  favoritesTotal: 0,
  favoritesLast30Days: 0,
  historyEnabledAccounts: 0,
  historyEntries: 0,
  ratingsTotal: 0,
  ratingsLast30Days: 0,
  averageRating: 0,
  publishedComments: 0,
  pendingComments: 0,
  rejectedComments: 0,
  commentsLast30Days: 0,
  pendingReports: 0,
  topFavoritedNames: [],
  topRatedNames: []
};

const trend = Array.from({ length: 30 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10),
  newUsers: 0,
  favorites: 0,
  ratings: 0,
  comments: 0
}));

const searchMetrics = {
  searchesLast30Days:0, zeroResultsLast30Days:0, resultClicksLast30Days:0, reformulationsLast30Days:0,
  daily:Array.from({length:30},(_,index)=>({
    date:new Date(Date.UTC(2026,0,index+1)).toISOString().slice(0,10),
    searches:0,zeroResults:0,resultClicks:0,reformulations:0
  }))
};

const catalogueHealth = {
  totalNames: 6,
  publishedProfiles: 4,
  draftProfiles: 2,
  archivedProfiles: 1,
  namesWithoutPublishedProfile: 2,
  namesWithoutAnyProfile: 0
};

test("le parseur retourne les indicateurs de santé du catalogue", () => {
  const result = parseAdminAnalytics(baseAnalytics, trend, catalogueHealth, searchMetrics);
  assert.deepEqual(result.catalogueHealth, catalogueHealth);
});

test("le parseur refuse une métrique de catalogue absente, négative ou mal typée", () => {
  for (const value of [
    null,
    {},
    { ...catalogueHealth, draftProfiles: -1 },
    { ...catalogueHealth, totalNames: "6" },
    { ...catalogueHealth, namesWithoutAnyProfile: 1.5 }
  ]) {
    assert.throws(() => parseAdminAnalytics(baseAnalytics, trend, value, searchMetrics));
  }
});

test("le parseur exige des compteurs de recherche cohérents sur 30 jours",()=>{
  assert.throws(()=>parseAdminAnalytics(baseAnalytics,trend,catalogueHealth,{...searchMetrics,daily:[]}));
  assert.throws(()=>parseAdminAnalytics(baseAnalytics,trend,catalogueHealth,{...searchMetrics,searchesLast30Days:1}));
});
