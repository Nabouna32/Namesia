# Audit Material 3 — NavigationRail

- **Statut :** non-audité
- **Version :** 1.1
- **Mis à jour le :** 2026-11-29 07:16:58 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`NavigationRail.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationRail.kt)
- [`NavigationRailCollapsedTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailCollapsedTokens.kt)
- [`NavigationRailColorTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailColorTokens.kt)
- [`NavigationRailBaselineItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailBaselineItemTokens.kt)
- [`NavigationRailVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailVerticalItemTokens.kt)

## Implémentation Namesia

- `components/material3/NavigationRail.tsx`
- `components/material3/NavigationDestinations.tsx`
- `app/globals.css`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Contrat à auditer

**Prochaine vérification :** Auditer largeur, alignement, destinations, indicateur, labels, positionnement medium/expanded et navigation clavier.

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

**Action suivante :** Auditer largeur, alignement, destinations, indicateur, labels, positionnement medium/expanded et navigation clavier.


## Preuve du ripple — Preview PR #420

Sur le HEAD `630130447e9dcca604c999aa87278dba2c45c896`, Playwright presse la destination « Comparer » à 1280 × 900 px. La capture `navigation-rail-comparer-ripple-pressed.png` (64 × 64 px), issue de l'artefact [15295868511](https://github.com/Nabouna32/Namesia/actions/runs/46226017039/artifacts/15295868511), a été inspectée : la surface circulaire de pression apparaît autour de l'icône. Le parcours vérifie ensuite la navigation vers `/comparer`.

Cette preuve couvre la présence de l'indication pendant la pression, pas sa trajectoire complète ni les autres états, thèmes et largeurs. Le statut reste `non-audité` pour l'ensemble du composant.
