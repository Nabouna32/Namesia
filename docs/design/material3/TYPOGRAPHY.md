# Audit de fondation — Typographie Material 3

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:01:00 (Europe/Paris)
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

## Écarts et limites connus

- La CI vérifie les valeurs déclarées, pas la métrique réelle des glyphes dans chaque moteur de navigateur.
- Les différences de hinting, rasterisation, fallback de police, chargement réseau et métriques de plateforme peuvent subsister.
- Les retours à la ligne et hauteurs de blocs doivent être revus dans les composants, thèmes clair/sombre et largeurs compact/medium/expanded.

## Prochaine étape

Capturer et inspecter les rôles dans les composants qui les utilisent, vérifier les textes longs et les retours à la ligne à 320, 390, 600, 840 et 1280 px, puis relever le SHA et les captures dans le registre. Le statut reste `partiel` jusqu'à cette revue.
