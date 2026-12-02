"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/material3/Button";
import { Card } from "@/components/material3/Card";
import { Snackbar } from "@/components/material3/Snackbar";
import { parseAdminAnalytics, type AdminAnalytics } from "@/lib/admin-analytics";
import { buildAdminAnalyticsCsv } from "@/lib/admin-analytics-csv";
import styles from "./AdminAnalyticsClient.module.css";

const numberFormatter = new Intl.NumberFormat("fr-FR");
const trendDateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: "UTC" });

function MetricCard({
  label,
  value,
  supportingText
}: Readonly<{ label: string; value: string; supportingText?: string }>) {
  return (
    <Card as="section" variant="filled" interactive={false} className={styles.adminAnalyticsMetric}>
      <p className={styles.adminAnalyticsMetricLabel}>{label}</p>
      <p className={styles.adminAnalyticsMetricValue}>{value}</p>
      {supportingText && <p className={styles.adminAnalyticsMetricSupporting}>{supportingText}</p>}
    </Card>
  );
}

export function AdminAnalyticsClient() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetch("/api/admin/analytics", { cache: "no-store" }).then(async (response) => {
      const payload: unknown = await response.json();
      if (!response.ok) {
        const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
          ? payload.error
          : "Les statistiques n'ont pas pu être chargées.";
        throw new Error(message);
      }
      if (typeof payload !== "object" || payload === null || !("analytics" in payload)) {
        throw new Error("La réponse des statistiques est invalide.");
      }
      const analyticsPayload = payload.analytics;
      if (
        typeof analyticsPayload !== "object" ||
        analyticsPayload === null ||
        !("activityTrend" in analyticsPayload) ||
        !("catalogueHealth" in analyticsPayload) ||
        !("searchMetrics" in analyticsPayload)
      ) {
        throw new Error("Les indicateurs du catalogue ou la série quotidienne sont invalides.");
      }
      return parseAdminAnalytics(analyticsPayload, analyticsPayload.activityTrend, analyticsPayload.catalogueHealth, analyticsPayload.searchMetrics);
    }).then((data) => {
      if (!active) return;
      setAnalytics(data);
      setErrorMessage(null);
    }).catch((error: unknown) => {
      if (!active) return;
      console.error("Chargement des statistiques administrateur impossible :", error);
      setErrorMessage(error instanceof Error ? error.message : "Les statistiques n'ont pas pu être chargées.");
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className={styles.adminAnalyticsState}>Chargement des statistiques…</p>;
  }

  if (errorMessage || !analytics) {
    return <Snackbar severity="error">{errorMessage ?? "Les statistiques sont indisponibles."}</Snackbar>;
  }

  const currentAnalytics = analytics;

  function exporterCsv() {
    const blob = new Blob([buildAdminAnalyticsCsv(currentAnalytics)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `namesia-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  return (
    <div className={styles.adminAnalyticsDashboard}>
      <div className={styles.adminAnalyticsHeader}>
        <p className={styles.adminAnalyticsDisclaimer}>
          Données agrégées issues des comptes, favoris, de l'historique activé, des notes, des commentaires et des interactions de recherche.
          Les recherches sont comptées sans enregistrer les termes, comptes, adresses IP, cookies, sessions ni pages consultées.
        </p>
        <Button type="button" variant="outlined" onClick={exporterCsv}>Exporter les données (CSV)</Button>
      </div>

      <section className={styles.adminAnalyticsSection} aria-labelledby="analytics-catalogue-title">
        <h2 id="analytics-catalogue-title">Catalogue et comptes</h2>
        <div className={styles.adminAnalyticsMetricsGrid}>
          <MetricCard label="Prénoms publiés" value={numberFormatter.format(analytics.publishedNames)} />
          <MetricCard label="Comptes inscrits" value={numberFormatter.format(analytics.registeredUsers)} supportingText={`${numberFormatter.format(analytics.usersLast30Days)} nouveaux sur 30 jours`} />
          <MetricCard label="Favoris enregistrés" value={numberFormatter.format(analytics.favoritesTotal)} supportingText={`${numberFormatter.format(analytics.favoritesLast30Days)} nouveaux sur 30 jours`} />
          <MetricCard label="Comptes avec historique activé" value={numberFormatter.format(analytics.historyEnabledAccounts)} />
          <MetricCard label="Entrées d'historique" value={numberFormatter.format(analytics.historyEntries)} />
        </div>
      </section>

      <section className={styles.adminAnalyticsSection} aria-labelledby="analytics-catalogue-health-title">
        <h2 id="analytics-catalogue-health-title">Santé du catalogue</h2>
        <div className={styles.adminAnalyticsMetricsGrid}>
          <MetricCard label="Prénoms référencés" value={numberFormatter.format(analytics.catalogueHealth.totalNames)} />
          <MetricCard label="Fiches publiées" value={numberFormatter.format(analytics.catalogueHealth.publishedProfiles)} />
          <MetricCard label="Brouillons à traiter" value={numberFormatter.format(analytics.catalogueHealth.draftProfiles)} />
          <MetricCard label="Versions archivées" value={numberFormatter.format(analytics.catalogueHealth.archivedProfiles)} />
          <MetricCard label="Prénoms sans fiche publiée" value={numberFormatter.format(analytics.catalogueHealth.namesWithoutPublishedProfile)} />
          <MetricCard label="Prénoms sans aucune version" value={numberFormatter.format(analytics.catalogueHealth.namesWithoutAnyProfile)} />
        </div>
      </section>

      <section className={styles.adminAnalyticsSection} aria-labelledby="analytics-community-title">
        <h2 id="analytics-community-title">Communauté</h2>
        <div className={styles.adminAnalyticsMetricsGrid}>
          <MetricCard label="Notes déposées" value={numberFormatter.format(analytics.ratingsTotal)} supportingText={`${numberFormatter.format(analytics.ratingsLast30Days)} nouvelles sur 30 jours`} />
          <MetricCard label="Note moyenne" value={`${analytics.averageRating.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} / 5`} />
          <MetricCard label="Commentaires publiés" value={numberFormatter.format(analytics.publishedComments)} supportingText={`${numberFormatter.format(analytics.commentsLast30Days)} déposés sur 30 jours`} />
          <MetricCard label="Commentaires en attente" value={numberFormatter.format(analytics.pendingComments)} />
          <MetricCard label="Commentaires refusés" value={numberFormatter.format(analytics.rejectedComments)} />
          <MetricCard label="Signalements en attente" value={numberFormatter.format(analytics.pendingReports)} />
        </div>
      </section>

      <section className={styles.adminAnalyticsSection} aria-labelledby="analytics-search-title">
        <h2 id="analytics-search-title">Qualité de recherche</h2>
        <p className={styles.adminAnalyticsTrendCaption}>Compteurs agrégés sur 30 jours UTC. Aucun terme saisi, compte, adresse IP, cookie ou session n’est conservé.</p>
        <div className={styles.adminAnalyticsMetricsGrid}>
          <MetricCard label="Recherches effectuées" value={numberFormatter.format(analytics.searchMetrics.searchesLast30Days)} />
          <MetricCard label="Sans résultat exact" value={numberFormatter.format(analytics.searchMetrics.zeroResultsLast30Days)} />
          <MetricCard label="Clics vers une fiche" value={numberFormatter.format(analytics.searchMetrics.resultClicksLast30Days)} />
          <MetricCard label="Reformulations après zéro résultat" value={numberFormatter.format(analytics.searchMetrics.reformulationsLast30Days)} />
        </div>
        <Card as="section" variant="outlined" interactive={false} className={styles.adminAnalyticsTrendCard}>
          <h3 className={styles.adminAnalyticsTrendTitle} id="analytics-search-trend-title">Activité de recherche quotidienne sur 30 jours</h3>
          <div className={styles.adminAnalyticsTrendTableContainer}>
            <table className={styles.adminAnalyticsTrendTable} aria-labelledby="analytics-search-trend-title">
              <thead><tr>
                <th className={styles.adminAnalyticsTrendCell} scope="col">Jour UTC</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Recherches</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Zéro résultat</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Clics vers fiche</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Reformulations</th>
              </tr></thead>
              <tbody>{analytics.searchMetrics.daily.map((point)=>(
                <tr key={point.date}>
                  <th className={styles.adminAnalyticsTrendCell} scope="row">{trendDateFormatter.format(new Date(point.date+"T00:00:00.000Z"))}</th>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.searches)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.zeroResults)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.resultClicks)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.reformulations)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      </section>

      <Card as="section" variant="outlined" interactive={false} className={styles.adminAnalyticsTrendCard}>
        <h2 className={styles.adminAnalyticsTrendTitle} id="analytics-trend-title">Activité quotidienne sur 30 jours</h2>
        <p className={styles.adminAnalyticsTrendCaption}>Volumes agrégés par jour UTC. Aucun parcours individuel ni page consultée n'est enregistré.</p>
        <div className={styles.adminAnalyticsTrendTableContainer}>
          <table className={styles.adminAnalyticsTrendTable} aria-labelledby="analytics-trend-title">
            <thead>
              <tr>
                <th className={styles.adminAnalyticsTrendCell} scope="col">Jour UTC</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Comptes</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Favoris</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Notes</th>
                <th className={styles.adminAnalyticsTrendCellNumeric} scope="col">Commentaires</th>
              </tr>
            </thead>
            <tbody>
              {analytics.activityTrend.map((point) => (
                <tr key={point.date}>
                  <th className={styles.adminAnalyticsTrendCell} scope="row">
                    {trendDateFormatter.format(new Date(`${point.date}T00:00:00.000Z`))}
                  </th>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.newUsers)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.favorites)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.ratings)}</td>
                  <td className={styles.adminAnalyticsTrendCellNumeric}>{numberFormatter.format(point.comments)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className={styles.adminAnalyticsRankings}>
        <Card as="section" variant="outlined" interactive={false} className={styles.adminAnalyticsRankingCard}>
          <h2>Prénoms les plus ajoutés aux favoris</h2>
          {analytics.topFavoritedNames.length === 0 ? (
            <p className={styles.adminAnalyticsEmpty}>Aucun favori enregistré pour le moment.</p>
          ) : (
            <ol className={styles.adminAnalyticsRankingList}>
              {analytics.topFavoritedNames.map((name) => (
                <li key={name.slug}>
                  <Button href={`/prenoms/${name.slug}`} variant="text">{name.name}</Button>
                  <span>{numberFormatter.format(name.count)} favoris</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card as="section" variant="outlined" interactive={false} className={styles.adminAnalyticsRankingCard}>
          <h2>Meilleures notes (3 votes minimum)</h2>
          {analytics.topRatedNames.length === 0 ? (
            <p className={styles.adminAnalyticsEmpty}>Pas encore assez de votes pour établir ce classement.</p>
          ) : (
            <ol className={styles.adminAnalyticsRankingList}>
              {analytics.topRatedNames.map((name) => (
                <li key={name.slug}>
                  <Button href={`/prenoms/${name.slug}`} variant="text">{name.name}</Button>
                  <span>{name.averageRating.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} / 5 · {numberFormatter.format(name.ratingCount)} votes</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
