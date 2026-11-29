# Audit de fondation — Liens textuels et navigation Material 3

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:01:00 (Europe/Paris)
- **Révision AndroidX :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c` — Compose Material 3 1.5.0

## Sources épinglées

- [Text.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Text.kt) — `rememberTextLinkStyles()` applique `MaterialTheme.colorScheme.primary` et `TextDecoration.Underline` aux liens annotés.
- [Button.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Button.kt) — variantes Filled, Outlined, Text et FilledTonal.
- [Surface.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Surface.kt) — sémantique et comportement des surfaces interactives.

## Conclusion sur la « pastille »

Non : les sources AndroidX épinglées ne définissent pas une pastille universelle pour tous les liens Web. Un lien inline est un texte de rôle primaire souligné. Une action de navigation autonome peut être un TextButton. Une destination complexe peut être une Card navigable. Une chip sert à un filtre ou à une sélection, pas à décorer tous les liens.

Il faut donc distinguer la fonction du lien plutôt que donner la même apparence à tous les éléments cliquables.

## Port Web Namesia

- Les liens inline utilisent une vraie ancre `a`/Next Link avec la classe `inline-link`, la couleur `--md-sys-color-primary` et un soulignement.
- Les actions autonomes utilisent le composant partagé Button en variante `text`.
- Les destinations de sommaire de fiche utilisent Button en variante `outlined`.
- Les cartes de prénom navigables utilisent Card interactive et conservent une vraie destination.
- Les filtres utilisent FilterChip ; ils ne sont pas substitués à des liens.

## Preuves automatisées

`tests/ui-components.test.mjs` vérifie la règle primary + underline, les liens externes Insee, les liens de source, le fil d'Ariane et le sommaire de fiche. `tests/design-source-pins.test.mjs` protège la source Text.kt épinglée.

## Écarts et prochaine étape

Les différences de focus, hover, visited, ouverture externe, clavier et affichage dans les moteurs de navigateur doivent être vérifiées visuellement. Le statut reste `partiel` jusqu'à l'inspection des captures clair/sombre et des états clavier.
