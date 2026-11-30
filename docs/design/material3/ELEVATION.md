# Audit de fondation Material 3 — Élévation et surfaces

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-30 15:19:42 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources épinglées

- [`ElevationTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt)
- [`ElevatedCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevatedCardTokens.kt)
- [`FilledCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledCardTokens.kt)
- [`OutlinedCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedCardTokens.kt)

## Implémentation Namesia

- `styles/material3/tokens.css`
- `components/material3/Card.module.css`
- `components/material3/Button.module.css`
- `app/tendances/page.tsx`
- `components/features/popularity/NamePopularityCard.tsx`
- `components/features/favorites/FavoritesList.tsx`
- `components/features/catalog/NameSearch.tsx`
- `app/admin/admin-client.tsx`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs`

## Contrat et vérifications à mener

**Prochaine vérification :** Inspecter les captures Card en clair/sombre et vérifier les transitions au survol/pression sur les pages de production.

Comparer chaque rôle et token applicable aux sources primaires, vérifier les thèmes clair/sombre, les composants consommateurs, les états, les classes de fenêtres et les captures navigateur. Consigner séparément les valeurs AndroidX, le port Namesia, les adaptations Web nécessaires et les écarts. Ne pas inventer de token ni déduire une valeur depuis une capture lorsqu'une source existe.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Niveaux d'élévation | Level0/1/2/3/4 = 0/1/3/6/8 dp dans `ElevationTokens.kt` | Variables et ombres CSS centralisées dans `Card.module.css` | Adaptation dp → px ; équivalence visuelle à inspecter | Tests de contrat et fixture Card |
| FilledCard | Surface `surface-container-highest` ; repos 0, hover 1, drag 3 | Conteneur tonal sans contour ; élévation au survol | Conforme au mapping documenté ; capture à inspecter | Fixture Card + Playwright |
| ElevatedCard | Surface `surface-container-low` ; repos 1, hover 2, drag 4 | Surface tonale et ombre CSS animée | Transitions et ombres à comparer en clair/sombre | Fixture Card + Playwright |
| OutlinedCard | Surface `surface`, contour `outline-variant` 1 dp ; repos et hover 0 | Contour 1 px, aucune ombre au repos/survol | Le hover token isolé vaut 1, mais `CardDefaults` retourne l'élévation par défaut 0 | Test Playwright et fixture Card |
| Mapping background/surface | Tokens Fidelity AndroidX | Les rôles `background` et `surface` ont la même tonalité | Comportement attendu ; la distinction OutlinedCard repose sur le contour. Ne pas inventer un fond alternatif | `FOUNDATIONS.md` et fixture Card |
| Composition | Les variantes Card ne prescrivent pas de cartes imbriquées | Aucun Card englobant les grilles de Card | Utiliser section HTML, ListItem et séparateurs | Tests statiques et captures pages |
| Responsive et navigateurs | Dimensions AndroidX adaptées au viewport Web | Cards utilisées sur les pages compact/medium/expanded | Vérifier les captures 320–1280 px | Captures Preview à inspecter |
| Accessibilité / mouvement | États AndroidX et sémantique native | Ancres pour cartes navigables, surfaces statiques sémantiques | Cibles et transitions à contrôler sur toutes les variantes | Tests E2E |

## Preuves et conclusion

La fixture `/test-fixtures/material3/card` produit des captures libellées Filled/Elevated/Outlined en clair et sombre, et les parcours publics capturent les usages réels. Aucune capture de cette nouvelle matrice n'est encore considérée comme inspectée : ajouter uniquement des images réellement examinées, avec viewport, thème, état, SHA Namesia, run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Inspecter l'artefact de Preview contenant `card-variants-light.png`, `card-variants-dark.png` et `filled-card-hover.png`, puis vérifier les usages de chaque variante sur les pages réelles.
