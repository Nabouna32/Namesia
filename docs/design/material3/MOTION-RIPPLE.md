# Audit de fondation — Mouvement et ripple Material 3

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-28 21:01:00 (Europe/Paris)
- **Révision AndroidX :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c` — Compose Material 3 1.5.0
- **Fichiers Namesia :** `components/material3/useRipple.tsx`, `components/material3/Ripple.module.css`

## Sources épinglées

- [RippleNodeConfiguration.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleNodeConfiguration.kt)
- [Ripple.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/Ripple.kt)
- [CommonRipple.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/CommonRipple.kt)
- [RippleAnimation.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleAnimation.kt)
- [StateTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt)
- Les sources de Button, IconButton, Card, Checkbox et Chip définissent la configuration propre à chaque composant.

## Contrat relevé

- Ripple borné : origine au point de pression, expansion vers le centre, rayon initial égal à 30 % de la plus grande dimension, rayon final couvrant la surface avec 10 dp supplémentaires.
- Ripple non borné : origine centrée, sans clipping ; Checkbox utilise un rayon fixe de 20 dp.
- Apparition : 75 ms.
- Expansion : 225 ms.
- Disparition : 150 ms.
- Alpha pressé par défaut : 0,1.
- Relâchement pendant l'expansion : l'onde conserve l'alpha pressé final, termine son expansion, puis démarre la disparition.
- Réduction des mouvements : durée ramenée à 1 ms dans le port Web.

## Implémentation et test

- Le hook partagé `useRipple` gère les pressions pointeur et clavier.
- Les composants Button, IconButton, FilterChip, InputChip, Card, Checkbox et navigation réutilisent ce mécanisme avec leurs paramètres de bornage et d'insets.
- `tests/e2e/material3-interactions.spec.mjs` presse réellement TextButton, IconButton, FilterChip et Card, vérifie l'onde et ses phases, et produit des captures diagnostiques.
- `tests/ui-components.test.mjs` protège les paramètres géométriques, les timings, l'alpha et les événements de cycle de vie.

## Découverte Playwright et correction

La Preview [#46183568035](https://github.com/Nabouna32/Namesia/actions/runs/46183568035) a révélé que le FilterChip restait en phase `expanding` après relâchement. Une première correction a déplacé l'écoute vers le cercle, mais la Preview a montré que CSS Modules renomme les keyframes : comparer `event.animationName` aux noms source ne fonctionne donc pas. Le port sépare maintenant `.circle` (géométrie/rayon) et `.fill` (opacité), avec un événement de fin propre à chaque élément. Le cycle n'est plus dépendant des noms de keyframes transformés.

Cette correction est dans la PR #420 et doit être confirmée par une nouvelle CI/Preview. Le résultat de la Preview précédente reste un échec réel, pas une validation.

## Écarts et prochaine étape

- Inspecter visuellement les captures de pression sur les quatre composants.
- Ajouter une preuve visuelle spécifique au ripple non borné de Checkbox.
- Vérifier hover, focus clavier, annulation de pression, drag et reduced motion.
- Comparer les timings et la trajectoire à la source AndroidX, pas seulement la présence d'un cercle.

Le statut reste `partiel` jusqu'à la réussite des tests et à l'inspection visuelle des captures.
