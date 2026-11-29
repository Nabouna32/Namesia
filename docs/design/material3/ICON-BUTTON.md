# Audit Material 3 — IconButton

- **Statut :** partiel
- **Version :** 1.5
- **Mis à jour le :** 2026-11-29 21:10:09 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `icon-button`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

- [`IconButton.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButton.kt) — anatomie, cible interactive, clipping, rôle et indication.
- [`IconButtonDefaults.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButtonDefaults.kt) — dimensions du conteneur standard et forme par défaut.
- [`IconButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/IconButtonTokens.kt) — rôles de couleur et opacité désactivée.
- [`SmallIconButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SmallIconButtonTokens.kt) — dimensions, forme, taille d'icône et espacements.

## 2. Contrat AndroidX relevé

L'overload standard `IconButton(onClick, ...)` délègue à `IconButtonImpl` avec `IconButtonDefaults.standardShape` et `IconButtonDefaults.smallContainerSize()`.

| Propriété | Contrat AndroidX 1.5.0 |
|---|---|
| Surface standard | 40 × 40 dp |
| Cible interactive minimale | 48 × 48 dp via `minimumInteractiveComponentSize()` |
| Icône usuelle | 24 × 24 dp |
| Espacement horizontal | 8 dp de chaque côté de l'icône |
| Forme standard | `CornerFull` |
| Clipping | La surface est clippée à sa forme avant le fond et le clic |
| Conteneur par défaut | Transparent |
| Couleur de contenu par défaut | `LocalContentColor.current` |
| Contenu désactivé | `LocalContentColor` à 38 % |
| Indication | Ripple Material 3, avec la forme de la surface comme forme de focus |

Nuance d'API : les overloads expressifs acceptent des formes morphologiques selon l'interaction. L'overload standard audité ici conserve la forme standard ronde ; il ne faut pas lui appliquer automatiquement la forme pressée des variantes expressives.

Les tokens standard donnent `onSurfaceVariant` pour les couleurs repos/survol/focus/pression et `onSurface` pour la couleur désactivée. Toutefois, `iconButtonColors()` applique par défaut `LocalContentColor.current` au contenu ; les rôles tokenisés `onSurfaceVariant` sont utilisés par les couleurs vibrantes. Le port Namesia hérite lui aussi de la couleur du contexte via `color: inherit`, ce qui correspond à l'API standard et non à une omission de couleur.

## 3. Implémentation Namesia observée

- `components/material3/IconButton.tsx` rend un vrai élément HTML `button`, avec `type="button"`, `aria-label`, `disabled` et callback d'action.
- `components/material3/IconButton.module.css` réserve 48 × 48 px ; les pseudo-éléments de surface sont inset de 4 px, soit une surface visuelle de 40 × 40 px.
- L'icône SVG est dimensionnée à 24 × 24 px.
- `useRipple` est borné et reçoit des insets de 4 px : le point d'origine et le rayon sont calculés dans la surface visuelle de 40 px, pas sur la cible de 48 px.
- Le focus et le survol utilisent une couche d'opacité séparée ; la pression utilise le ripple, sans couche pressée concurrente.
- L'état désactivé réduit la couleur héritée à 38 % et le bouton natif empêche l'activation.

## 4. Comparaison et écarts

| Point | AndroidX | Namesia | État |
|---|---|---|---|
| Sémantique | Action avec rôle Button | Élément `button` natif et nom accessible | Correspondance |
| Cible | 48 × 48 dp | 48 × 48 px | Correspondance déclarée, test navigateur ajouté |
| Surface | 40 × 40 dp | Pseudo-éléments inset 4 px dans 48 px | Correspondance déclarée |
| Icône | 24 × 24 dp usuelle | SVG 24 × 24 px | Correspondance déclarée |
| Forme | CornerFull | Token `corner-full` | À comparer visuellement |
| Couleur | Héritée par `LocalContentColor` pour l'API standard | `currentColor` hérité | Correspondance d'API |
| Désactivé | Contenu 38 %, non interactif | Couleur 38 %, bouton natif disabled | Contrat CSS, capture réelle à produire |
| Hover/focus | Couches d'état et indication ripple | Pseudo-élément d'opacité et focus natif | Partiel |
| Pression | Ripple borné dans la surface clippée | Ripple borné, insets 4 px | Capture pressée inspectée ; timings/trajectoire non comparés |
| Variantes expressives | Plusieurs tailles et formes morphologiques | Non exposées | Hors périmètre actuel ; aucun usage produit identifié |

Le contenu désactivé suit `LocalContentColor` à 38 % d'opacité, y compris lorsque le contrôle toggle sélectionné devient temporairement indisponible. Le port CSS partage `--md-comp-icon-button-disabled-content-opacity`, dérivé de `StandardIconButtonTokens.DisabledOpacity`.

Le composant Namesia `IconButton` reste réservé à une action simple et ne porte pas l'état toggle. Le contrôle toggle AndroidX distinct est porté par [IconToggleButton](ICON-TOGGLE-BUTTON.md). Le composant Namesia ne propose pas les variantes Filled, Tonal, Outlined ou les variantes Expressive d'AndroidX. L'usage actuel est une action simple d'effacement de recherche ; l'ajout d'une API plus large n'est pas justifié sans besoin réel.

## 5. Contrôles et preuves

- `tests/ui-components.test.mjs` — structure et styles du composant.
- `tests/design-source-pins.test.mjs` — sources AndroidX épinglées.
- `tests/e2e/material3-interactions.spec.mjs` — pression réelle sur le bouton d'effacement ; mesure 48 × 48 px, surface inset 4 px et icône 24 × 24 px ajoutée dans cette PR.
- Capture `icon-button-effacer-recherche-ripple-pressed.png`, artefact [15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543) : cible mobile 390 × 844 px ; état pressé inspecté visuellement.

Le contrôle Playwright mesure la cible 48 × 48 px, la surface inset 4 px et l'icône 24 × 24 px. Il vérifie désormais aussi le focus par opacité sans contour navigateur. La validation CI/Preview du nouveau SHA reste attendue. Les captures focus, hover et disabled restent à produire et inspecter, en clair et sombre.

## 6. Conclusion

Le statut reste `partiel` : anatomie, dimensions et sémantique standard sont sourcées ; l'état pressé est visuellement inspecté. Il manque la comparaison complète des états, thèmes, viewports et variantes effectivement utilisées.


### Focus clavier — suppression du contour générique

La règle globale `button:focus-visible` ajoutait un contour de navigateur au-dessus de la couche M3 `::after`. `IconButton.module.css` neutralise maintenant uniquement ce contour pour ce composant ; l'indication de focus par opacité reste visible. Le test Playwright vérifie l'outline calculé et l'opacité du token.


## Validation Preview — 29 novembre 2026

- HEAD de code et documentation : `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61`.
- Artefact [15327328258](https://github.com/Nabouna32/Namesia/actions/runs/46304635566/artifacts/15327328258), 192 fichiers : le cœur IconButton non sélectionné est visible à 320 × 740 px dans la fiche Alice, sans libellé permanent. Le scénario vérifie une cible 48 px et un glyphe 24 px.
- Le token d'opacité désactivée est maintenant centralisé et correspond à `StandardIconButtonTokens.DisabledOpacity` (0,38), appliqué à la couleur héritée.
- Limite : la matrice visuelle complète focus/hover/pressed/disabled et les thèmes reste à terminer. Statut `partiel`.

