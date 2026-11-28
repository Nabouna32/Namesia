# Audit Material 3 — Checkbox

- **Statut :** partiel
- **Version :** 1.4
- **Mis à jour le :** 2026-11-28 22:47:34 (Europe/Paris)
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
- Le ripple propre à Checkbox n'est pas activé dans la ligne du comparateur, où le parent porte l'indication unique. Il reste à vérifier dans une composition autonome qui utilise le défaut `ripple=true`.

## 6. Tests et preuves

- `tests/ui-components.test.mjs` — dimensions, géométrie, tokens, état focus par opacité et absence d'anneau.
- `tests/design-source-pins.test.mjs` — sources AndroidX épinglées.
- `tests/e2e/material3-interactions.spec.mjs` — focus clavier Checkbox et capture `checkbox-focus-visible.png`.
- CI [#46193177775](https://github.com/Nabouna32/Namesia/actions/runs/46193177775), sécurité [#46193177903](https://github.com/Nabouna32/Namesia/actions/runs/46193177903) et Preview [#46193177733](https://github.com/Nabouna32/Namesia/actions/runs/46193177733) réussies sur le HEAD de code testé `30aabee05436924cff77b8599fbe1af46448fa50`.
- Les 255 tests statiques et les 9 scénarios Playwright passent sans retry ; le scénario Checkbox vérifie le focus clavier, le token d'opacité normalisé et l'absence d'anneau secondaire.
- Artefact diagnostique [#15282498495](https://github.com/Nabouna32/Namesia/actions/runs/46193177733/artifacts/15282498495) ; la capture `checkbox-focus-visible.png` est générée mais n'a pas encore été inspectée visuellement.
- **SHA Namesia audité :** `30aabee05436924cff77b8599fbe1af46448fa50`.
- **Captures inspectées :** `checkbox-focus-visible.png` dans l'artefact [#15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543) ; la couche circulaire de focus est visible, sans anneau alternatif.

La capture confirme le focus par opacité en thème clair à 390 px. Elle ne démontre pas le ripple non borné : dans le comparateur, le ripple propre à Checkbox est volontairement désactivé au profit d'une onde unique sur la ligne parente. Le statut reste `partiel` jusqu'à une preuve dédiée de l'usage autonome, à la comparaison clair/sombre et aux autres états.
