# Audit Material 3 — Switch

- **Statut :** partiel
- **Version :** 1.4
- **Mis à jour le :** 2026-11-30 17:20:00 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `switch`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

- [`Switch.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Switch.kt)
- [`SwitchTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SwitchTokens.kt)
- [`MotionScheme.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt)
- [`CommonRipple.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/CommonRipple.kt)
- [`ListItem.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ListItem.kt)
- [`ListItemDefaults.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ListItemDefaults.kt)
- [`ListTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ListTokens.kt)

## 2. Contrat AndroidX relevé

- Piste : 52 × 32 dp, forme `CornerFull`, contour 2 dp.
- Cible interactive minimale : 48 dp.
- Poignée : 16 dp non sélectionnée, 24 dp sélectionnée, 28 dp pressée.
- Position de la poignée calculée depuis les dimensions de piste et les tokens AndroidX, sans déduction depuis une capture.
- Sélection : piste `Primary`, poignée `OnPrimary`.
- Repos non sélectionné : piste `SurfaceContainerHighest`, contour et poignée `Outline`.
- Focus et survol : couleurs de poignée issues des rôles `OnSurfaceVariant` / `PrimaryContainer`, focus indiqué par `Secondary`.
- Désactivation : opacités AndroidX 38 % et 12 %, compositées sur `Surface`.
- Ripple non borné centré sur la poignée, rayon fixe 20 dp (`StateLayerSize / 2`).
- Mouvement de la poignée : `MotionSchemeKeyTokens.FastSpatial`.

## 3. Implémentation Namesia

La ligne de préférence du tableau de bord utilise le composant officiel `ListItem` du port Web `components/material3/ListItem.tsx`, avec `Switch` dans le slot `trailing`. Elle suit l'anatomie deux lignes AndroidX : hauteur minimale 72 dp, padding horizontal 16 dp, padding vertical 10 dp par défaut et 12 dp pour un pointeur précis. Cette composition de page n'introduit aucune primitive métier supplémentaire.

- `components/material3/Switch.tsx`
- `components/material3/Switch.module.css`
- `components/material3/useRipple.tsx`
- Sources de composition de la ligne : `ListItem.kt`, `ListItemDefaults.kt`, `ListTokens.kt`

API actuelle : `checked`, `disabled`, `labelledBy`, `describedBy`, `onChange`. Le Switch est placé dans le slot trailing du `ListItem`. `aria-labelledby` et `aria-describedby` relient son input natif au headline et au supporting content ; seule la cible du Switch est interactive, le ListItem reste une ligne de présentation statique. Le contrôle utilise un `input type="checkbox"` natif avec le rôle `switch`, un état contrôlé et une cible 52 × 48 px.

Les dimensions et les couleurs proviennent des tokens AndroidX relevés. Le ripple réutilise le moteur partagé avec la poignée comme cible et comme conteneur de couche : `rippleLayer` est rendu à l'intérieur de la poignée, de sorte que son repère, sa taille et son origine correspondent réellement à sa géométrie. Le rayon non borné reste de 20 px. Le scénario Playwright contrôle que les limites de la couche correspondent à celles de la poignée et que l'origine est centrée. L'animation CSS de la poignée utilise les tokens de durée/courbe Web disponibles ; elle ne reproduit pas encore mathématiquement le ressort AndroidX `FastSpatial`. Cet écart est explicite et maintient le statut à `partiel`.

## 4. Contrôles

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `scripts/verify-design-sources.mjs`
- `tests/e2e/material3-interactions.spec.mjs` — fixture `/test-fixtures/material3/controls`, focus clavier, pression, origine et bornes du ripple.

## 5. Comparaison et écarts

| Point vérifié | Contrat AndroidX | Port Namesia | Écart / justification |
|---|---|---|---|
| Piste et cible | 52 × 32 dp ; cible minimale 48 dp | Piste 52 × 32 px ; racine 52 × 48 px | Adaptation px/dp au viewport Web |
| Poignée | 16 / 24 / 28 dp | 16 / 24 / 28 px | Géométrie portée par les tokens relevés |
| Couleurs | Rôles AndroidX et opacités compositées sur Surface | Variables Material 3 Fidelity et `color-mix` sur Surface | À inspecter en clair/sombre |
| Focus | Indication de focus liée à la piste, couleur Secondary | Contour interne Secondary | Équivalence visuelle à confirmer |
| Pression | Ripple non borné, centré sur la poignée, rayon 20 dp | Couche partagée rendue dans la poignée, rayon 20 px ; géométrie et origine contrôlées par Playwright | Durées et trajectoire à comparer |
| Mouvement | `FastSpatial` | Transition CSS `medium1` | Adaptation Web, non équivalente au ressort |
| Sémantique | Rôle Switch et état checked | Input natif checkbox avec rôle switch | Label parent obligatoire |

## 6. Preuves visuelles et validation

Aucune capture de Preview n'a encore été inspectée pour ce composant.

- **SHA Namesia audité :** non renseigné
- **Run CI :** en attente
- **Run Preview :** en attente
- **Captures inspectées :** aucune

La validation devra couvrir checked/unchecked, hover, focus clavier, pressed, disabled, clair/sombre et les viewports 320, 390, 600, 840 et 1280 px.

## 7. Conclusion et suivi

Le statut reste `partiel`. La source AndroidX et les tokens sont épinglés et vérifiés par CI, mais la fidélité visuelle et le mouvement FastSpatial ne sont pas encore validés sur Preview.

**Action suivante :** inspecter les captures et comparer le mouvement de poignée au comportement AndroidX avant toute promotion du statut.
