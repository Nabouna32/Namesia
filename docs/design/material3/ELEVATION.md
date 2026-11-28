# Audit de fondation Material 3 — Élévation et surfaces

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:18:00 (Europe/Paris)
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

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Contrat et vérifications à mener

**Prochaine vérification :** Vérifier niveaux, tonal elevation, shadow, hover/pressed et absence d'ombres décoratives.

Comparer chaque rôle et token applicable aux sources primaires, vérifier les thèmes clair/sombre, les composants consommateurs, les états, les classes de fenêtres et les captures navigateur. Consigner séparément les valeurs AndroidX, le port Namesia, les adaptations Web nécessaires et les écarts. Ne pas inventer de token ni déduire une valeur depuis une capture lorsqu'une source existe.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Tokens et valeurs | À relever | À relever | À auditer | |
| Thèmes et états | À relever | À relever | À auditer | |
| Composants consommateurs | À relever | À relever | À auditer | |
| Responsive et navigateurs | À relever | À relever | À auditer | |
| Accessibilité / mouvement | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture n'est validée par la création de cette fiche. Ajouter uniquement des captures réellement inspectées, avec viewport, thème, état, SHA Namesia, run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Vérifier niveaux, tonal elevation, shadow, hover/pressed et absence d'ombres décoratives.
