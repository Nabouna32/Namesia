# Audit Material 3 — NavigationBar

- **Statut :** non-audité
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:18:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`NavigationBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt)
- [`NavigationBarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarTokens.kt)
- [`StateTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt)

## Implémentation Namesia

- `components/material3/NavigationBar.tsx`
- `components/material3/NavigationDestinations.tsx`
- `app/globals.css`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Contrat à auditer

**Prochaine vérification :** Auditer indicateur, destinations, icône/label, sélection, dimensions, cible, ripple et responsive.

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

**Action suivante :** Auditer indicateur, destinations, icône/label, sélection, dimensions, cible, ripple et responsive.
