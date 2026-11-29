# Audit Material 3 — Snackbar

- **Statut :** non-audité
- **Version :** 1.4
- **Mis à jour le :** 2026-11-29 21:10:09 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`Snackbar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Snackbar.kt)
- [`SnackbarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SnackbarTokens.kt)
- [`ElevationTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt)

## Implémentation Namesia

- `components/material3/Snackbar.tsx`
- `components/material3/Snackbar.module.css`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Portée de la Snackbar dans le parcours Favoris

La primitive `Snackbar` ne gère pas elle-même un hôte ni une durée de vie ; AndroidX Compose sépare le visuel `Snackbar` de `SnackbarHostState` et de `SnackbarHost`. Dans le parcours Favoris, le composant métier pilote l'affichage temporaire (10 secondes lorsqu'une action est proposée, 4 secondes sans action pour l'adaptation Web), l'action de connexion unique, sans bouton de fermeture supplémentaire. La Snackbar est positionnée au-dessus de la NavigationBar sur compact et dans la zone de contenu sur medium/expanded. Cette gestion locale ne constitue pas encore un hôte global partagé ; ne pas la généraliser sans audit du cycle de vie, de la file de messages, de l'accessibilité et des ancrages.

## Contrat à auditer

**Prochaine vérification :** Auditer une/deux lignes, action, dismiss, couleurs, élévation, durée et annonce accessible.

Relever l'API et l'anatomie, variantes, dimensions, formes, couleurs, typographie, élévation, états repos/survol/focus/pression/sélection/désactivé, ripple, sémantique HTML, accessibilité clavier et tactile, thèmes clair/sombre et viewports 320/390/600/840/1280 px. Marquer explicitement les états non applicables.

## Tableau de comparaison

| Point | AndroidX | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Anatomie et API | À relever | À relever | À auditer | |
| Variantes | À relever | À relever | À auditer | |
| Géométrie et forme | À relever | À relever | À auditer | |
| Typographie et couleurs | À relever | À relever | À auditer | |
| États et ripple | À relever | À relever | À auditer | |
| Sémantique et accessibilité | À relever | À relever | À auditer | |
| Responsive et thèmes | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture n'est validée par la création de cette fiche. Ajouter uniquement des captures réellement inspectées, avec viewport, thème, état, SHA Namesia, run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `non-audité`. Une source citée ou une CI verte ne suffit pas à déclarer le composant conforme.

**Action suivante :** Auditer une/deux lignes, action, dismiss, couleurs, élévation, durée et annonce accessible.


## Validation Preview — 29 novembre 2026

- Artefact [15327328258](https://github.com/Nabouna32/Namesia/actions/runs/46304635566/artifacts/15327328258), HEAD `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61`.
- Capture `fiche-alice-favori-snackbar-mobile-etroit.png` : message lisible sur deux lignes, action unique « Se connecter », sans bouton de fermeture supplémentaire, au-dessus de la NavigationBar.
- La Snackbar ne provoque pas de déplacement de la fiche ; son recouvrement temporaire du contenu inférieur correspond à son ancrage flottant. L'action et la présence du message sont couvertes par Playwright.
- Limites : le délai de disparition, le focus prolongé, les annonces des technologies d'assistance et les interruptions restent à auditer. Statut `partiel`.

