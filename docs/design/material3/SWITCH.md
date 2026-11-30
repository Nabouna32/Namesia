# Audit Material 3 — Switch

- **Statut :** partiel
- **Version :** 1.9
- **Mis à jour le :** 2026-11-30 20:51:31 (Europe/Paris)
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
- `components/material3/useMotionSpring.ts`
- `lib/material3-motion.mjs`, `lib/material3-motion.d.mts`
- `tests/material3-motion.test.mjs`
- `lib/material3-motion.mjs`
- Sources de composition de la ligne : `ListItem.kt`, `ListItemDefaults.kt`, `ListTokens.kt`

API actuelle : `checked`, `disabled`, `labelledBy`, `describedBy`, `onChange`. Le Switch est placé dans le slot trailing du `ListItem`. `aria-labelledby` et `aria-describedby` relient son input natif au headline et au supporting content ; seule la cible du Switch est interactive, le ListItem reste une ligne de présentation statique. Le contrôle utilise un `input type="checkbox"` natif avec le rôle `switch`, un état contrôlé et une cible 52 × 48 px.

Les dimensions et les couleurs proviennent des tokens AndroidX relevés. La poignée utilise `useMotionSpring` avec FastSpatial (damping ratio 0,9 ; stiffness 1400 ; masse 1) pour sa taille et son décalage ; l'état pressé passe à SnapSpec. Le solveur conserve la position et la vitesse courantes quand la cible change et le hook respecte `prefers-reduced-motion`. L'origine temporelle est initialisée avec le timestamp du premier callback `requestAnimationFrame` ; le calcul ne mélange pas ce timestamp avec `performance.now()`, dont l'appel peut être postérieur au timestamp de frame et produire un temps écoulé négatif. Le ripple non borné est rendu à l'intérieur de la poignée avec une origine 50 % qui reste centrée pendant le changement de taille. Les interactions clavier sont appariées avec KeyboardEvent.code (Space) et le blur libère les interactions actives. Les tests Node vérifient le ressort et la continuité lors d'une interruption ; Playwright contrôle le focus ring, la couleur pressée, la géométrie, le centre, les valeurs finales et reduced motion. Le statut reste `partiel` jusqu'à l'inspection temporelle comparative et aux preuves clair/sombre.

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
| Mouvement | Ressort `FastSpatial` (0,9 / 1400) ; `SnapSpec` pendant la pression | Solveur analytique, vitesse conservée au retarget, SnapSpec et reduced motion | Comparer les échantillons temporels au runtime AndroidX et vérifier l'interruption rapide réelle |
| Sémantique | Rôle Switch et état checked | Input natif checkbox avec rôle switch | Label parent obligatoire |

## 6. Preuves visuelles et validation

L'artefact Preview [15399706158](https://github.com/Nabouna32/Namesia/actions/runs/46461711490/artifacts/15399706158), produit sur le SHA `b3926c92197919a2394ac0bfbe7c0b9dd740cda5` avant le moteur de ressort, a été extrait et ses captures Switch dédiées inspectées en pleine résolution : `switch-focus-light.png` et `switch-ripple-pressed.png`. La couche ripple est centrée sur la poignée et le focus ring est visible. Cet artefact ne valide pas le nouveau ressort ; une Preview sur le HEAD courant est requise.

- **SHA Namesia audité :** `b3926c92197919a2394ac0bfbe7c0b9dd740cda5`.
- **Run CI :** [46461712038](https://github.com/Nabouna32/Namesia/actions/runs/46461712038) — succès.
- **Run sécurité :** [46461712539](https://github.com/Nabouna32/Namesia/actions/runs/46461712539) — succès.
- **Run Preview :** [46461711490](https://github.com/Nabouna32/Namesia/actions/runs/46461711490) — succès, 22/22 scénarios Playwright.
- **Captures inspectées :** `switch-focus-light.png`, `switch-ripple-pressed.png`.

La validation devra couvrir checked/unchecked, hover, focus clavier, pressed, disabled, clair/sombre et les viewports 320, 390, 600, 840 et 1280 px. La Preview du HEAD `8c28e97991ce5824466767b2406b1c965d49f06f` a révélé une erreur runtime du solveur au relâchement clavier (22/23 tests réussis, poignée bloquée à 28 px au lieu de revenir à 24 px). L'ancrage temporel sur le premier timestamp RAF et une assertion Playwright sur les erreurs runtime sont ajoutés ; leur validation CI reste en attente.

## 7. Conclusion et suivi

Le statut reste `partiel`. La source AndroidX et les tokens sont épinglés et vérifiés par CI, mais la fidélité visuelle et le mouvement FastSpatial ne sont pas encore validés sur Preview.

**Action suivante :** comparer la trajectoire FastSpatial à des captures temporelles AndroidX, vérifier l'interruption rapide et les couleurs pressées en clair/sombre, puis porter FastEffects aux autres composants.
