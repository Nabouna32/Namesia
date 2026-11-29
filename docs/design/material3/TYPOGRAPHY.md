# Audit de fondation — Typographie Material 3

- **Statut :** partiel
- **Version :** 2.1
- **Mis à jour le :** 2026-11-29 13:42:00 (Europe/Paris)
- **Révision AndroidX :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c` — Compose Material 3 1.5.0
- **Fichiers Namesia :** `styles/material3/tokens.css`, `app/layout.tsx`

## Sources épinglées

- [Typography.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Typography.kt) — construction des rôles MaterialTheme.
- [TypographyTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypographyTokens.kt) — liaison des rôles aux tokens.
- [TypeScaleTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypeScaleTokens.kt) — taille, interligne, tracking et poids des rôles.
- [TypefaceTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TypefaceTokens.kt) — familles et poids de référence.

## Contrat vérifié

Les 15 rôles standards sont protégés par CI sur cinq propriétés. Les valeurs sont exprimées en px CSS, équivalents aux dp dans le viewport Web standard.

| Rôle | Taille | Interligne | Graisse | Tracking |
|---|---:|---:|---:|---:|
| Display Large | 57 | 64 | 400 | -0.25 |
| Display Medium | 45 | 52 | 400 | 0 |
| Display Small | 36 | 44 | 400 | 0 |
| Headline Large | 32 | 40 | 400 | 0 |
| Headline Medium | 28 | 36 | 400 | 0 |
| Headline Small | 24 | 32 | 400 | 0 |
| Title Large | 22 | 28 | 400 | 0 |
| Title Medium | 16 | 24 | 500 | 0.15 |
| Title Small | 14 | 20 | 500 | 0.1 |
| Body Large | 16 | 24 | 400 | 0.5 |
| Body Medium | 14 | 20 | 400 | 0.25 |
| Body Small | 12 | 16 | 400 | 0.4 |
| Label Large | 14 | 20 | 500 | 0.1 |
| Label Medium | 12 | 16 | 500 | 0.5 |
| Label Small | 11 | 16 | 500 | 0.5 |

Les 15 rôles utilisent `--font-roboto`. AndroidX définit `TypefaceTokens.Plain` comme `FontFamily.SansSerif` ; Namesia charge Roboto explicitement pour obtenir le rendu Android attendu dans les navigateurs.

## Preuves automatisées

- `scripts/verify-design-sources.mjs` vérifie les sources AndroidX épinglées et les 75 propriétés de rôle (15 rôles × cinq propriétés).
- `tests/design-source-pins.test.mjs` verrouille le nombre de sources et le registre.
- `tests/ui-components.test.mjs` compare les cinq propriétés CSS de chacun des 15 rôles aux valeurs de référence relevées dans TypeScaleTokens.
- `tests/design-contract.test.mjs` contrôle les usages typographiques structurants.
- `tests/e2e/material3-interactions.spec.mjs` vérifie dans Chromium que le token runtime Headline Large vaut `0px` et que `getComputedStyle().letterSpacing` renvoie `normal`, sérialisation CSSOM normative d'un espacement nul.

## Usage mapping audité — première passe

Les tokens déclarés ne suffisent pas : chaque usage doit sélectionner le bon rôle et appliquer ses cinq propriétés. Cette première passe couvre les titres de page et la page Tendances.

| Usage | Rôle attendu | Implémentation | État |
|---|---|---|---|
| Titre principal de l'accueil | Display Small | `.hero h1` | Conforme |
| Titres des pages dans `.page-main` | Headline Large | `.page-main h1` | Corrigé : famille, taille, poids, interligne et tracking explicites |
| Titres de section généraux | Headline Medium | `.section-heading h2` | Conforme |
| Sections de la fiche prénom | Headline Small | `.profile-section-heading h2` | Conforme |
| Sous-titres de notes de fiche | Title Medium | `.profile-note-heading h2` | Conforme |
| Sections de classement Tendances | Title Large | `.sectionHeading h2` | Corrigé : Title Large est en poids 400, pas 500 |
| Libellés et rangs Tendances | Label Large | `.sectionHeading > span`, `.rank` | Corrigé : cinq propriétés explicites |
| Nom dans un classement | Title Medium | `.name strong` | Corrigé |
| Catégorie d'un nom | Body Small | `.name > span` | Corrigé |
| Nombre de naissances | Body Medium | `.births` | Corrigé |
| Source du classement | Body Small | `.source` | Corrigé |
| Titre de l'état vide des favoris | Title Large | `.emptyTitle` | Corrigé : les cinq propriétés sont explicites, sans graisse native h2 |

### Défaut de poids HTML corrigé

Les pages Tendances et Compte utilisaient un titre `h1` sans poids M3 explicite. Le navigateur appliquait donc sa graisse native, plus forte que Headline Large (400). La règle partagée `.page-main h1` applique maintenant les cinq propriétés Headline Large ; elle couvre les titres de ces pages sans ajouter de style local dans leurs composants.

La page Tendances applique désormais les cinq propriétés de chaque rôle aux titres de section, rangs, noms, catégories, nombres et sources. Le test `tests/design-contract.test.mjs` verrouille cette correspondance et vérifie que les pages Tendances et Compte utilisent bien le conteneur `page-main`.

## Suppression de l'emphase éditoriale non AndroidX

L'arbitrage humain [#422](https://github.com/Nabouna32/Namesia/issues/422) a validé l'option A : fidélité Material 3 stricte. La règle globale `h1 em, h2 em` ne colore plus les éléments `em` en `primary`, ne leur impose plus une graisse 500 et neutralise l'italique natif. Les éléments conservent leur sémantique HTML d'emphase, mais héritent désormais de la couleur et de la graisse du rôle typographique du titre ; `font-style: normal` empêche le navigateur d'introduire un italique absent du contrat AndroidX.

Cette correction retire une exception de marque qui déformait Headline/Display et rend le rendu des titres cohérent avec les cinq propriétés des rôles M3.

## Correction des tokens de tracking nul

La première Preview du lot Card a révélé que les tokens de tracking nul étaient déclarés sans unité (`0`). Cette valeur n'est pas une longueur CSS valide pour `letter-spacing` : Chromium calculait `normal`, au lieu de `0px`, malgré les assertions statiques sur la valeur du token. Les six rôles concernés sont déclarés `0px` dans la source et les tests statiques attendent cette unité. La Preview [#46190629724](https://github.com/Nabouna32/Namesia/actions/runs/46190629724) confirme que le token Headline Large vaut bien `0px` après compilation. Chromium renvoie cependant `normal` pour `getComputedStyle().letterSpacing` lorsque la longueur calculée est zéro : c'est la sérialisation historique explicitement conservée par CSS Text 3 ([référence normative](https://drafts.csswg.org/css-text-3/#letter-spacing-property)), pas une perte du token ni un défaut visuel. Le test Playwright vérifie désormais le token runtime `0px` et attend `normal` pour la valeur CSSOM résolue ; le contrat statique vérifie que la règle du titre consomme bien le token. Le tracking nul est donc conforme sur ce point ; la fidélité visuelle des quinze rôles, des métriques et des retours à la ligne reste à inspecter. La Preview [#46190887000](https://github.com/Nabouna32/Namesia/actions/runs/46190887000) confirme les 8 scénarios Playwright sans retry sur le HEAD `9073065bddf4d0b7e1b4dfb9e3fa2f3fa88e9840` ; CI et sécurité sont également vertes.

## Écarts et limites connus

- La CI vérifie les valeurs déclarées, pas la métrique réelle des glyphes dans chaque moteur de navigateur.
- Les différences de hinting, rasterisation, fallback de police, chargement réseau et métriques de plateforme peuvent subsister.
- Les retours à la ligne et hauteurs de blocs doivent être revus dans les composants, thèmes clair/sombre et largeurs compact/medium/expanded.

## Prochaine étape

Capturer et inspecter les rôles dans les composants qui les utilisent, vérifier les textes longs et les retours à la ligne à 320, 390, 600, 840 et 1280 px, puis relever le SHA et les captures dans le registre. Le statut reste `partiel` jusqu'à cette revue.


## Validation sur le HEAD courant

Sur le HEAD de code testé `30aabee05436924cff77b8599fbe1af46448fa50`, CI [#46193177775](https://github.com/Nabouna32/Namesia/actions/runs/46193177775), sécurité [#46193177903](https://github.com/Nabouna32/Namesia/actions/runs/46193177903) et Preview [#46193177733](https://github.com/Nabouna32/Namesia/actions/runs/46193177733) sont réussies. Les 255 tests statiques et les 9 scénarios Playwright passent sans retry. L'artefact [#15282498495](https://github.com/Nabouna32/Namesia/actions/runs/46193177733/artifacts/15282498495) contient les captures diagnostiques générées. Leur inspection visuelle reste à faire : la fidélité des métriques, des glyphes, des retours à la ligne et des hauteurs de ligne n'est pas certifiée.


## Correction du titre d'état vide des favoris — 2026-11-29 07:51:08 (Europe/Paris)

La capture mobile des favoris a révélé que le titre « Retrouvez vos favoris partout » héritait de la graisse native du navigateur : la règle locale ne définissait que margin. Le titre HTML h2 pouvait donc utiliser la graisse UA 700, au lieu du rôle M3 prévu.

La classe .emptyTitle applique maintenant explicitement les cinq propriétés de Title Large (famille, taille, graisse, tracking, interligne) et la couleur on-surface. Le contrat statique vérifie chacune des cinq propriétés pour empêcher une régression. La correction est validée sur le HEAD `df0d95d2dfe9722d6d2b69af88703913b5f7cf65` : CI [#46235357549](https://github.com/Nabouna32/Namesia/actions/runs/46235357549), sécurité [#46235357573](https://github.com/Nabouna32/Namesia/actions/runs/46235357573), Preview [#46235357623](https://github.com/Nabouna32/Namesia/actions/runs/46235357623) réussies ; Playwright 14/14 sans retry. Artefact [15299716296](https://github.com/Nabouna32/Namesia/actions/runs/46235357623/artifacts/15299716296) inspecté : le titre apparaît désormais en graisse régulière Title Large, avec un interligne plus adapté. La fidélité de la typographie globale reste partielle.
