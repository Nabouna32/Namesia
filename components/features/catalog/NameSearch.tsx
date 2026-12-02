"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { NameIndexEntry } from "@/lib/names";
import { GenderLabel } from "@/components/features/names/GenderLabel";
import styles from "./NameSearch.module.css";
import { compareRelevance, normalizeSearchTerm, suggestSimilarNames } from "@/lib/name-search";
import { creerUrlCatalogueDepuisRecherche, creerUrlFicheDepuisCatalogue } from "@/lib/navigation-prenoms";
import { Icon } from "@/components/material3/Icon";
import { SearchBar } from "@/components/material3/SearchBar";
import { Button } from "@/components/material3/Button";
import { ShareLink } from "@/components/features/sharing/ShareLink";
import { FilterChip } from "@/components/material3/FilterChip";
import { Snackbar } from "@/components/material3/Snackbar";
import { Card } from "@/components/material3/Card";

type SearchMetricEvent = "search_performed" | "search_zero_results" | "search_result_clicked" | "search_reformulated";

function getProductionOrigin(): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl === undefined) throw new Error("NEXT_PUBLIC_SITE_URL est requis pour mesurer la recherche.");
  return new URL(siteUrl).origin;
}

function sendSearchMetric(eventType: SearchMetricEvent) {
  if (window.location.origin !== getProductionOrigin()) return;
  void fetch("/api/search/metrics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventType }),
    credentials: "omit",
    cache: "no-store",
    keepalive: true,
    referrerPolicy: "no-referrer"
  }).then((response) => {
    if (!response.ok && response.status !== 429) console.error("La mesure agrégée de recherche n’a pas été enregistrée.", response.status);
  }).catch((error: unknown) => console.error("La mesure agrégée de recherche est indisponible.", error));
}

type Props = {
  names: NameIndexEntry[];
  compact?: boolean;
  syncUrl?: boolean;
  initialSearch?: string;
  initialGender?: string | null;
  initialLetter?: string | null;
  initialVisibleCount?: number;
};

export function NameSearch({
  names,
  compact = false,
  syncUrl = false,
  initialSearch = "",
  initialGender = null,
  initialLetter = null,
  initialVisibleCount = 24
}: Props) {
  const nombreVisibleParDefaut = compact ? 6 : 24;
  const nombreVisibleInitial = compact ? Math.min(initialVisibleCount, nombreVisibleParDefaut) : initialVisibleCount;
  const [recherche, setRecherche] = useState(initialSearch);
  const [genreActif, setGenreActif] = useState(initialGender);
  const [lettreActive, setLettreActive] = useState(initialLetter);
  const [nombreVisible, setNombreVisible] = useState(nombreVisibleInitial);
  const [messageCopie, setMessageCopie] = useState("");
  const [erreurCopie, setErreurCopie] = useState("");
  const generationCopie = useRef(0);
  const lastMeasuredSearch = useRef("");
  const previousSearchHadNoResults = useRef(false);

  const genres = useMemo(
    () => [...new Set(names.map((name) => name.gender))].sort((a, b) => a.localeCompare(b, "fr")),
    [names]
  );
  const lettres = useMemo(
    () => [...new Set(names.map((name) => normalizeSearchTerm(name.initial)))].sort((a, b) => a.localeCompare(b, "fr")),
    [names]
  );

  const resultats = useMemo(() => {
    const terme = normalizeSearchTerm(recherche);
    return names
      .filter((name) => {
        const correspondAuNom = !terme || normalizeSearchTerm(name.name).includes(terme);
        const correspondAuGenre = !genreActif || name.gender === genreActif;
        const correspondALaLettre = !lettreActive || normalizeSearchTerm(name.initial) === lettreActive;
        return correspondAuNom && correspondAuGenre && correspondALaLettre;
      })
      .sort((a, b) => compareRelevance(a, b, terme));
  }, [genreActif, lettreActive, names, recherche]);

  const suggestions = useMemo(() => {
    if (resultats.length > 0) return [];
    const candidats = names.filter((name) => (
      (!genreActif || name.gender === genreActif)
      && (!lettreActive || normalizeSearchTerm(name.initial) === lettreActive)
    ));
    return suggestSimilarNames(candidats, recherche);
  }, [genreActif, lettreActive, names, recherche, resultats.length]);

  useEffect(() => {
    if (compact || !syncUrl || window.location.origin !== getProductionOrigin()) return;
    const normalizedSearchTerm = normalizeSearchTerm(recherche);
    if (normalizedSearchTerm.length < 2) {
      lastMeasuredSearch.current = "";
      previousSearchHadNoResults.current = false;
      return;
    }
    if (normalizedSearchTerm === lastMeasuredSearch.current) return;
    const timeout = window.setTimeout(() => {
      if (normalizedSearchTerm === lastMeasuredSearch.current) return;
      if (previousSearchHadNoResults.current) sendSearchMetric("search_reformulated");
      sendSearchMetric("search_performed");
      if (resultats.length === 0) sendSearchMetric("search_zero_results");
      previousSearchHadNoResults.current = resultats.length === 0;
      lastMeasuredSearch.current = normalizedSearchTerm;
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [compact, recherche, resultats.length, syncUrl]);

  const filtresActifs = Boolean(recherche.trim() || genreActif || lettreActive);
  const contexteRetour = syncUrl
    ? { q: recherche, genre: genreActif, lettre: lettreActive, limite: nombreVisible }
    : null;

  function mettreAJourUrl(
    rechercheSuivante: string,
    genreSuivant: string | null,
    lettreSuivante: string | null,
    nombreVisibleSuivant = 24
  ) {
    if (!syncUrl) return;

    const url = new URL(window.location.href);
    const parametres: [string, string][] = [
      ["q", rechercheSuivante.trim()],
      ["genre", genreSuivant ?? ""],
      ["lettre", lettreSuivante ?? ""],
      ["limite", nombreVisibleSuivant > 24 ? String(nombreVisibleSuivant) : ""]
    ];

    for (const [cle, valeur] of parametres) {
      if (valeur) url.searchParams.set(cle, valeur);
      else url.searchParams.delete(cle);
    }

    window.history.replaceState(null, "", url.toString());
  }

  function effacerFeedbackCopie() {
    generationCopie.current += 1;
    setMessageCopie("");
    setErreurCopie("");
  }

  function changerRecherche(value: string) {
    effacerFeedbackCopie();
    setNombreVisible(nombreVisibleParDefaut);
    setRecherche(value);
    mettreAJourUrl(value, genreActif, lettreActive);
  }

  function changerGenre(value: string | null) {
    effacerFeedbackCopie();
    setNombreVisible(nombreVisibleParDefaut);
    setGenreActif(value);
    mettreAJourUrl(recherche, value, lettreActive);
  }

  function changerLettre(value: string | null) {
    effacerFeedbackCopie();
    setNombreVisible(nombreVisibleParDefaut);
    setLettreActive(value);
    mettreAJourUrl(recherche, genreActif, value);
  }

  function effacerFiltres() {
    effacerFeedbackCopie();
    setNombreVisible(nombreVisibleParDefaut);
    setRecherche("");
    setGenreActif(null);
    setLettreActive(null);
    mettreAJourUrl("", null, null);
  }

  function recordSearchResultClick() {
    if (compact || !syncUrl || normalizeSearchTerm(recherche).length < 2) return;
    sendSearchMetric("search_result_clicked");
  }

  function chargerPlus() {
    const suivant = nombreVisible + 24;
    setNombreVisible(suivant);
    mettreAJourUrl(recherche, genreActif, lettreActive, suivant);
  }
  async function copierResultats() {
    const generation = ++generationCopie.current;
    setMessageCopie("");
    setErreurCopie("");

    if (!navigator.clipboard?.writeText) {
      if (generation === generationCopie.current) {
        setErreurCopie("La copie n’est pas disponible sur cet appareil ou a été refusée.");
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(resultats.map((name) => name.name).join("\n"));
      if (generation === generationCopie.current) {
        setMessageCopie(`${resultats.length} ${resultats.length > 1 ? "prénoms copiés" : "prénom copié"} dans le presse-papiers.`);
      }
    } catch {
      if (generation === generationCopie.current) {
        setErreurCopie("La copie n’est pas disponible sur cet appareil ou a été refusée.");
      }
    }
  }


  return (
    <div className={compact ? "search search-compact" : "search"}>
      <SearchBar
        id={compact ? "recherche-accueil" : "recherche-catalogue"}
        label="Rechercher un prénom"
        placeholder={compact ? "Rechercher" : "Rechercher un prénom"}
        value={recherche}
        onChange={changerRecherche}
      />

      {!compact && (
        <Card as="div" variant="outlined" interactive={false} className={styles.filters}>
          {genres.length > 1 && (
            <fieldset className="filter-group">
              <legend>Explorer par genre</legend>
              <div className="filter-options">
                <FilterChip label="Tous" selected={genreActif === null} onClick={() => changerGenre(null)} />
                {genres.map((genre) => (
                  <FilterChip
                    key={genre}
                    label={genre}
                    selected={genreActif === genre}
                    onClick={() => changerGenre(genre)}
                  />
                ))}
              </div>
            </fieldset>
          )}

          {lettres.length > 1 && (
            <fieldset className="filter-group">
              <legend>Explorer par initiale</legend>
              <div className="filter-options filter-letters">
                <FilterChip label="Toutes" selected={lettreActive === null} onClick={() => changerLettre(null)} />
                {lettres.map((lettre) => (
                  <FilterChip
                    key={lettre}
                    label={lettre.toLocaleUpperCase("fr")}
                    selected={lettreActive === lettre}
                    onClick={() => changerLettre(lettre)}
                  />
                ))}
              </div>
            </fieldset>
          )}

          {filtresActifs && (
            <Button variant="text" className="filter-action" type="button" onClick={effacerFiltres}>
              Réinitialiser les filtres
            </Button>
          )}
        </Card>
      )}

      {!compact && syncUrl && (filtresActifs || nombreVisible > 24) && (
        <ShareLink
          title="Recherche de prénoms · Namesia"
          text="Retrouvez cette sélection de prénoms sur Namesia."
          label="Partager cette recherche"
          queryParameters={["q", "genre", "lettre", "limite"]}
        />
      )}

      {(!compact || recherche.trim()) && (
        <div className="search-results">
          <p className={compact ? "results-meta sr-only" : "results-meta"} role="status">
            {resultats.length > 0
              ? `${resultats.length} ${resultats.length > 1 ? "prénoms trouvés" : "prénom trouvé"} · ${Math.min(resultats.length, nombreVisible)} ${Math.min(resultats.length, nombreVisible) > 1 ? "affichés" : "affiché"}`
              : suggestions.length > 0
                ? `${suggestions.length} suggestions proches`
                : `0 résultat affiché sur ${names.length}`}
          </p>
          {!compact && resultats.length > 0 && (
            <div className={styles.resultActions}>
              <Button variant="tonal" type="button" onClick={copierResultats}>
                {resultats.length > 1 ? `Copier les ${resultats.length} prénoms` : "Copier le prénom"}
              </Button>
              {messageCopie && <Snackbar severity="success">{messageCopie}</Snackbar>}
              {erreurCopie && <Snackbar severity="error">{erreurCopie}</Snackbar>}
            </div>
          )}
          {resultats.length > 0 ? (
            <>
              <div className={styles.resultsGrid}>
                {resultats.slice(0, nombreVisible).map((name) => (
                  <article className={styles.resultCard} key={name.slug} onClick={recordSearchResultClick}>
                    <Card variant="elevated" interactive className="name-card" href={creerUrlFicheDepuisCatalogue(name.slug, contexteRetour)}>
                      <span className="name-initial">{name.initial}</span>
                      <span>
                        <strong>{name.name}</strong>
                        <GenderLabel gender={name.gender} />
                      </span>
                      <span className="card-arrow" aria-hidden="true"><Icon name="chevron-right" size={24} /></span>
                    </Card>

                  </article>
                ))}
              </div>
            {compact && resultats.length > nombreVisible && (
              <Button href={creerUrlCatalogueDepuisRecherche(recherche)} variant="text">
                Voir tous les résultats dans le catalogue <Icon name="chevron-right" size={18} />
              </Button>
            )}
            {!compact && resultats.length > nombreVisible && (
              <Button variant="text"
                className="filter-action"
                type="button"
                onClick={chargerPlus}
              >
                Afficher les {Math.min(24, resultats.length - nombreVisible)} prénoms suivants
              </Button>
            )}
            </>
          ) : suggestions.length > 0 ? (
            <>
              <Card as="div" variant="filled" interactive={false} className="empty-results">
              <p className="empty-state">
                Aucun résultat exact pour « {recherche.trim()} ». Voici les prénoms les plus proches :
              </p>
              </Card>
              <div className={styles.resultsGrid}>
                {suggestions.map((name) => (
                  <article className={styles.resultCard} key={name.slug} onClick={recordSearchResultClick}>
                    <Card variant="elevated" interactive className="name-card" href={creerUrlFicheDepuisCatalogue(name.slug, contexteRetour)}>
                      <span className="name-initial">{name.initial}</span>
                      <span>
                        <strong>{name.name}</strong>
                        <GenderLabel gender={name.gender} />
                      </span>
                      <span className="card-arrow" aria-hidden="true"><Icon name="chevron-right" size={24} /></span>
                    </Card>

                  </article>
                ))}
              </div>
            </>
          ) : (
            <Card as="div" variant="filled" interactive={false} className="empty-results">
              <p className="empty-state">
                {filtresActifs
                  ? "Aucun prénom ne correspond à ces critères. Essayez d’élargir votre recherche."
                  : "Aucun prénom n’est encore publié."}
              </p>
              {filtresActifs && (
                <Button variant="text" className="filter-action" type="button" onClick={effacerFiltres}>
                  Voir tous les prénoms
                </Button>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
