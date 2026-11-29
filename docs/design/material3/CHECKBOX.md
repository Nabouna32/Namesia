# Audit Material 3 — Checkbox

- **Statut :** partiel
- **Version :** 1.9
- **Mis à jour le :** 2026-11-29 08:00:14 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `checkbox`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

- [Checkbox.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Checkbox.kt) — API, taille, sémantique, couleurs et indication.
- [CheckboxTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/CheckboxTokens.kt) — conteneur, forme, état, taille de couche et couleurs.
- [StateTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt) — opacités des états.
- [Ripple.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Ripple.kt) — configuration par défaut de l'indication de focus et option d'anneau encastré.
- [RippleNodeConfiguration.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleNodeConfiguration.kt) — formes d'indication disponibles.
- [RippleAnimation.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material/material-ripple/src/commonMain/kotlin/androidx/compose/material/ripple/RippleAnimation.kt) — géométrie et durée du ripple.

## 2. Contrat AndroidX relevé

| Propriété | Référence |
|---|---|
| Conteneur visible | 18 × 18 dp |
| Forme | rectangle arrondi, rayon 2 dp |
| Contour non sélectionné | 2 dp, `onSurfaceVariant` au repos |
| Contour non sélectionné survolé / focus / pressé | 2 dp, `onSurface` |
| Conteneur sélectionné | `primary` |
| Icône de validation | `onPrimary` |
| Cible interactive minimale | 48 dp via `minimumInteractiveComponentSize()` |
| Couche d'état | 40 dp, forme circulaire |
| Ripple | non borné, centré, rayon fixe 20 dp |
| Focus par défaut | couche d'opacité issue du token `focusStateLayerOpacity` |

La distinction entre focus par opacité et anneau encastré est importante. `RippleDefaults.ThemeConfiguration` pointe par défaut vers `OpacityFocusThemeConfiguration`. `LocalRippleThemeConfiguration` utilise cette configuration par défaut. Le paramètre `focusRingShape` transmis par Checkbox ne sert que si l'application choisit explicitement `InsetFocusRingThemeConfiguration`. L'anneau encastré est donc une option de thème, pas le focus standard de Checkbox.

Les états de contour sont définis séparément des couches d'état : le focus et le survol peuvent changer le contour à `onSurface`, tandis que la couche de focus conserve l'opacité M3. La pression reste représentée par le ripple, sans couche pressée CSS concurrente.

## 3. Implémentation Namesia observée

Fichiers :
- `components/material3/Checkbox.tsx`
- `components/material3/Checkbox.module.css`
- `components/material3/useRipple.tsx`
- `components/material3/Ripple.module.css`

Le port utilise un véritable `input[type=checkbox]`, ce qui conserve la sémantique native et l'activation clavier. Le conteneur interactif mesure 48 × 48 px ; l'indicateur visible mesure 18 × 18 px, avec un contour de 2 px et un rayon de 2 px. Le hook utilise un ripple non borné centré de rayon 20 px lorsque `ripple` est activé.

Dans le comparateur, `ripple={false}` désactive le ripple propre à Checkbox : la ligne `label` parente porte un ripple borné unique sur toute la ligne. C'est une adaptation Web explicite pour éviter deux ondes superposées sur une seule action de sélection. Cette adaptation doit rester limitée à cette composition.

## 4. Écart identifié et correction

La version précédente ajoutait `Checkbox.module.css .root::after`, un anneau secondaire de 2 px sur le focus. Ce rendu combinait deux indications : la couche d'opacité M3 via `::before` et un anneau encastré non activé par la configuration AndroidX par défaut. Le code CSS n'implémentait d'ailleurs qu'un seul contour, pas les deux traits de l'option `InsetFocusRingThemeConfiguration`.

Correction intégrée dans cette PR :
- suppression de l'anneau CSS additionnel ;
- conservation de la couche focus par opacité et du changement de couleur du contour vers `onSurface` ;
- contrat statique empêchant le retour de l'anneau ;
- scénario Playwright qui vérifie le token d'opacité, le contour de focus et l'absence de second anneau.

## 5. Limites et écarts restants

- L'API Namesia expose `checked: boolean` et ne couvre pas `TriStateCheckbox` / l'état indéterminé d'AndroidX. Le comparateur actuel n'en a pas besoin ; cette absence reste une limitation explicite de l'API partagée.
- Le port doit encore être comparé visuellement en clair/sombre et sur plusieurs largeurs ; les captures ne valent preuve qu'après inspection réelle.
- Le ripple propre à Checkbox n'est pas activé dans la ligne du comparateur, où le parent porte l'indication unique. Il doit être évalué dans une composition autonome qui utilise le défaut `ripple=true`.

## 6. Tests et preuves

- `tests/ui-components.test.mjs` — dimensions, géométrie, tokens, état focus par opacité et absence d'anneau.
- `tests/design-source-pins.test.mjs` — sources AndroidX épinglées.
- `tests/e2e/material3-interactions.spec.mjs` — focus clavier Checkbox et scénario de ripple autonome.
- Fixture isolée : `app/test-fixtures/material3/checkbox/page.tsx` et `tests/fixtures/CheckboxRippleFixture.tsx`. Elle monte le composant partagé avec son ripple par défaut, dans les états non sélectionné, sélectionné et désactivé.
- La route `/test-fixtures/material3/checkbox` est conditionnée par `MATERIAL3_TEST_FIXTURES=true`, injecté uniquement dans la construction Cloudflare des PR. La construction de `main` reçoit `false` ; la fixture n'est pas une page produit ni une surface de production. Le dossier `app/__tests__/` a été abandonné : Next.js traite les dossiers commençant par `_` comme des dossiers privés exclus du routage, ce qui rendait l'ancienne URL structurellement inexistante, indépendamment de la variable d'environnement.
- Le scénario mesure la cible 48 × 48 px, vérifie l'apparition et la disparition du ripple pour les états sélectionné et non sélectionné et l'absence de couche pour l'état désactivé.
- Sur le HEAD précédent `630130447e9dcca604c999aa87278dba2c45c896), CI [#46226016984](https://github.com/Nabouna32/Namesia/actions/runs/46226016984), sécurité [#46226017051](https://github.com/Nabouna32/Namesia/actions/runs/46226017051) et Preview [#46226017039](https://github.com/Nabouna32/Namesia/actions/runs/46226017039) réussies. L'artefact [#15295868511](https://github.com/Nabouna32/Namesia/actions/runs/46226017039/artifacts/15295868511) a été inspecté ; il confirme le focus par opacité sur la capture existante, sans anneau alternatif.
- Le run Preview #46233658834 sur le SHA `7343635310cb2cd303dd03f95ff037307d71b72a` a échoué sur la fixture : Playwright recevait la page 404 Namesia, pas le composant Checkbox. La cause n'était pas le ripple ni son nom accessible, mais le dossier Next.js privé `__tests__`.
- Correction intégrée : route déplacée vers `app/test-fixtures/material3/checkbox/page.tsx`, garde de build conservée, ancien fichier supprimé, scénario Playwright et contrat statique redirigés vers le nouveau chemin. Le nouveau SHA doit confirmer le rendu effectif et la fermeture de la route sur un build non-PR.

## 7. Conclusion et suivi

Le statut reste `partiel`. La fixture utilise désormais une route reconnue par Next.js et rend testable le ripple autonome du vrai composant, sans altérer la composition du comparateur. La correction de routage et les états checked/unchecked/disabled sont validés sur le SHA indiqué. La comparaison clair/sombre, les autres viewports, les timings, la trajectoire d'onde et la comparaison visuelle directe à AndroidX restent à auditer.


## Contrat de désactivation vérifié — 2026-11-29 08:00:14 (Europe/Paris)

Sur le HEAD `21ab48a76f6c6c119ead29fa14b1b7557e3b85b9`, le contrat statique renforcé passe avec la CI [#46235778709](https://github.com/Nabouna32/Namesia/actions/runs/46235778709), la sécurité [#46235778713](https://github.com/Nabouna32/Namesia/actions/runs/46235778713) et la Preview [#46235778693](https://github.com/Nabouna32/Namesia/actions/runs/46235778693) réussies ; Playwright 14/14 sans retry. Le test vérifie les expressions exactes du drapeau de build et du workflow : activation uniquement pour pull_request, désactivation pour push sur main et les autres événements, et notFound() lorsque la route est désactivée. Cette preuve porte sur la garde de fixture ; l'audit visuel complet du composant reste partiel.
