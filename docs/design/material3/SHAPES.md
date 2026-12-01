# Audit de fondation Material 3 — Formes

- **Statut :** partiel
- **Version :** 1.3
- **Mis à jour le :** 2026-12-01 20:30:06 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources épinglées

- [`Shapes.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Shapes.kt) — API `Shapes` et `ShapeDefaults`, valeurs par défaut et correspondance des clés
- [`ShapeTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt) — géométries, valeurs et formes directionnelles
- [`ShapeKeyTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeKeyTokens.kt) — identifiants de forme employés par les composants

## Implémentation Namesia

- `styles/material3/tokens.css`
- `components/material3/TextField.module.css`
- `components/material3/ListItem.module.css`
- `app/globals.css`

## Contrôles existants

- `tests/design-contract.test.mjs` — valeurs CSS, rayons et exceptions géométriques
- `tests/design-source-pins.test.mjs` — présence des sources épinglées
- `scripts/verify-design-sources.mjs` — contenu des sources AndroidX vérifié par marqueurs

## Échelle et correspondance des valeurs

Les valeurs AndroidX sont exprimées en dp. Le port CSS utilise les px CSS du viewport Web standard, selon la convention dp/px documentée par Namesia.

| Forme | Source AndroidX | Valeur | Token CSS |
|---|---|---:|---|
| None | `RectangleShape` / `CornerValueNone` | 0 dp | `--md-sys-shape-corner-none: 0px` |
| Extra Small | `CornerExtraSmall` | 4 dp | `--md-sys-shape-corner-extra-small: 4px` |
| Small | `CornerSmall` | 8 dp | `--md-sys-shape-corner-small: 8px` |
| Medium | `CornerMedium` | 12 dp | `--md-sys-shape-corner-medium: 12px` |
| Large | `CornerLarge` | 16 dp | `--md-sys-shape-corner-large: 16px` |
| Large Increased | `CornerLargeIncreased` | 20 dp | `--md-sys-shape-corner-large-increased: 20px` |
| Extra Large | `CornerExtraLarge` | 28 dp | `--md-sys-shape-corner-extra-large: 28px` |
| Extra Large Increased | `CornerExtraLargeIncreased` | 32 dp | `--md-sys-shape-corner-extra-large-increased: 32px` |
| Extra Extra Large | `CornerExtraExtraLarge` | 48 dp | `--md-sys-shape-corner-extra-extra-large: 48px` |
| Full | `CircleShape` / `CornerFull` | 50 % du plus petit côté | `--md-sys-shape-corner-full: 9999px` (adaptation CSS pill) |

Les variantes directionnelles `CornerExtraSmallTop`, `CornerExtraLargeTop`, `CornerLargeTop`, `CornerLargeStart` et `CornerLargeEnd` composent les mêmes valeurs avec des coins à zéro ; elles ne constituent pas des rayons supplémentaires. `CornerNone` est un rectangle, tandis que `CornerFull` est une forme circulaire qui devient une capsule dans un conteneur rectangulaire.

Les variantes increased et extra-extra-large font partie de l'API standard `Shapes` de la révision épinglée ; les déclarer comme tokens ne signifie pas que Namesia introduit Material 3 Expressive ni qu'un composant actuel les consomme déjà.

## Mapping des composants vérifié dans AndroidX

| Composant / contrat | Forme AndroidX | Port Namesia |
|---|---|---|
| Button small, selected | `CornerFull` | `corner-full` |
| Button small pressé | `CornerSmall` | `corner-small` |
| Card Filled / Elevated / Outlined | `CornerMedium` | `corner-medium` |
| AlertDialog | `CornerExtraLarge` | `corner-extra-large` |
| SearchBar repliée | `CornerFull` | `corner-full` |
| SearchView docked / plein écran | `CornerExtraLarge` / `CornerNone` | tokens disponibles ; vue expanded non portée |
| TextField Outlined / Filled | `CornerExtraSmall` / `CornerExtraSmallTop` | coins inférieurs Filled explicitement à `corner-none` |
| FilterChip / InputChip | `CornerSmall` | `corner-small` |
| Snackbar | `CornerExtraSmall` | `corner-extra-small` |
| NavigationBar / NavigationRail | `CornerNone` pour le conteneur, `CornerFull` pour l'indicateur | coins nuls natifs et indicateur pill |
| ListItem | `CornerNone` | coin nul explicite |
| Checkbox | indicateur `RoundedCornerShape(2.dp)`, anneau de focus `RoundedCornerShape(25)` | exception locale source-vérifiée dans `Checkbox.module.css` |

La vérification de sources inclut maintenant `Shapes.kt`, `ShapeTokens.kt` et `ShapeKeyTokens.kt` (78 fichiers AndroidX contrôlés en CI). Les tests de contrat contrôlent les dix tokens, l'usage des coins nuls sur les composants cités et l'exception Checkbox. Aucune valeur de rayon locale non sourcée n'est admise.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Échelle et valeurs | `Shapes.kt`, `ShapeTokens.kt` | tokens CSS centralisés | Valeurs dp transposées en px CSS selon le viewport Web standard | CI : source vérifiée et tests de contrat |
| Clés et variantes | `ShapeKeyTokens.kt` et tokens composants | Mapping Button, Card, Dialog, SearchBar, TextField, Chips, Snackbar et navigation | SearchView expanded n'est pas porté ; aucune fausse surface expanded n'est ajoutée | Source AndroidX et registre des composants |
| Coins nuls et découpes | `CornerNone`, formes directionnelles | TextField Filled, ListItem, NavigationBar et NavigationRail | Aucun rayon visuel ajouté ; token explicite pour éviter les zéros arbitraires | Tests de contrat |
| Exception Checkbox | `Checkbox.kt`, `RoundedCornerShape(2.dp)` | rayon isolé 2 px ; anneau 25 % | Adaptation Web documentée, pas un token global | Tests de source et contrat |
| Responsive et thèmes | Sources AndroidX | CSS tokens communs | Revue visuelle clair/sombre et responsive non effectuée | À inspecter sur Preview |

## Preuves et conclusion

- **SHA de code audité :** `74b1f27263f92ce7a4b7a3c527c3baec70508741` (le commit documentaire suivant ne modifie pas le code).
- **CI :** [run #46724505646](https://github.com/Nabouna32/Namesia/actions/runs/46724505646), **277/277 tests**, audits production et complets, vérification des 78 sources AndroidX, TypeScript et build réussis.
- **Preview :** [run #46724505493](https://github.com/Nabouna32/Namesia/actions/runs/46724505493), [URL Preview](https://pr-442-namesia.nabouna.workers.dev), contrôle HTTP réussi et **24 tests Playwright réussis** ; deux tests de captures diagnostiques ont été ignorés car le label `diagnostic-playwright` n'était pas activé.
- **Fusion main :** commit `9cb2fa3b20ac227d67710f782547d5aa62dc8971`.
- **CI de fusion :** [#46726434801](https://github.com/Nabouna32/Namesia/actions/runs/46726434801) réussie.
- **Production :** déploiement [#46726434845](https://github.com/Nabouna32/Namesia/actions/runs/46726434845) réussi ; Worker `namesia` version 108 à 100 %, ressource Open Graph `200 image/png`.
- **Captures inspectées :** aucune. Aucun diagnostic n'a été activé, car cette passe n'introduit aucun changement visuel ; la revue visuelle reste à faire avant de déclarer la fondation conforme.

Le statut reste `partiel`. Les sources et valeurs sont maintenant vérifiables, mais aucune capture de Preview n'a été inspectée. Une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** inspecter les formes réelles en clair/sombre sur 320, 390, 600, 840 et 1280 px, notamment les cartes, dialogues, champs, chips, snackbar et navigation ; contrôler clipping et coins asymétriques avant toute promotion.
