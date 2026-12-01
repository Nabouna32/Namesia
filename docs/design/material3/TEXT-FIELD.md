# Audit Material 3 — TextField

- **Statut :** partiel
- **Version :** 1.12
- **Mis à jour le :** 2026-12-01 11:51:18 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `text-field`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`TextField.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextField.kt) — implémentation de la variante filled.
- [`OutlinedTextField.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/OutlinedTextField.kt) — implémentation dédiée de la variante outlined, label `Cutout` par défaut et découpe du contour.
- [`TextFieldImpl.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/TextFieldImpl.kt) — ajoute une marge supérieure égale à la moitié de la hauteur `bodySmall` du label, soit 8 dp dans les tokens épinglés.
- [`TextFieldDefaults.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextFieldDefaults.kt) — source épinglée à la révision AndroidX du registre.
- [`FilledTextFieldTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledTextFieldTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`OutlinedTextFieldTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedTextFieldTokens.kt) — source épinglée à la révision AndroidX du registre.



Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Contrat AndroidX vérifié

La révision épinglée distingue deux composants, qui ne doivent pas être confondus :

- **Filled `TextField`** : conteneur `surfaceContainerHighest`, forme `CornerExtraSmallTop`, indicateur inférieur `onSurfaceVariant` de 1 dp au repos puis `primary` de 2 dp au focus. Le label compact reste dans le conteneur ; ce n'est pas un champ entouré d'un contour bleu.
- **Outlined `OutlinedTextField`** : conteneur transparent, forme `CornerExtraSmall`, hauteur minimale 56 dp, contour `outline` de 1 dp au repos puis `primary` de 2 dp au focus. Le label interpole de `bodyLarge` à `bodySmall` et utilise `TextFieldLabelPosition.Cutout` par défaut ; AndroidX retire réellement un segment du trait autour du label avec un retrait intérieur de 4 dp.
- Pour les formulaires contenant plusieurs champs, le commentaire AndroidX décrit la variante outlined comme moins visuellement emphatique que filled et donc adaptée à ce type de composition.

Le port Web conserve le conteneur outlined transparent et réserve 8 px au-dessus du contour pour reproduire `topPaddingForLabelCutout`. Le label compact reprend `bodySmall` (12/16 px, tracking 0,4) et non `labelSmall` : `TextFieldImpl.kt` interpole explicitement `bodyLarge` vers `bodySmall`. Le label flottant reçoit la couleur de la surface hôte et un retrait horizontal de 4 px : cette petite surface masque le trait sous le libellé et recrée visuellement la découpe AndroidX. Les parcours Compte utilisent `surface` ; le champ JSON d’administration utilise `surface-container-low`, identique à son panneau. Le conteneur reste transparent, y compris à l’état désactivé. Les états hover et erreur-focus reprennent les rôles `onSurface` et `error`. C'est une adaptation CSS du tracé AndroidX, pas une exécution de son `drawWithContent` Kotlin ; la preuve visuelle reste obligatoire.

## 3. Implémentation Namesia

- `components/material3/TextField.tsx`
- `components/material3/TextField.module.css`

Le mode multiline s'appuie sur un `textarea` natif, mais désactive explicitement son redimensionnement navigateur (`resize: none`) : le dimensionnement reste piloté par le composant, comme pour le TextField Compose. Le scénario Playwright contrôle cette propriété.

Le mouvement utilise désormais `useMotionSpring` et les spécifications AndroidX épinglées : FastSpatial (damping 0,9 ; stiffness 1400) anime la progression du label `bodyLarge` vers `bodySmall` ainsi que l'épaisseur du contour/indicateur de 1 à 2 px ; FastEffects (damping 1 ; stiffness 3800) anime la couleur de l'indicateur et du label. Les valeurs sont exposées par des propriétés CSS calculées ; les transitions CSS `short3` ne pilotent plus ces propriétés. Pour Filled, le padding supérieur du texte suit aussi la hauteur interpolée du label (32 → 24 px) et le padding inférieur progresse de 0 à 8 px : cela reproduit `textPosition = topPadding + labelPlaceable.height` et conserve le chevauchement transitoire prévu par AndroidX. Outlined garde le positionnement de contenu propre à `Cutout`. Les couleurs de conteneur par défaut sont identiques entre les états focus/non-focus exposés par ce port, donc aucune animation visible de fond n'est requise. Le `textarea` multiline conserve son placement supérieur ; sa progression typographique suit également FastSpatial.

## 4. Contrôles et preuves automatisées

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs` — fixture contrôlée `/test-fixtures/material3/controls`, états réels du Switch et du TextField.

Les contrôles listés sont des points de départ, pas une preuve de conformité complète.

## 5. Périmètre de l'audit

**Prochaine vérification requise :** Inspecter le rendu réel du label découpé et les trajectoires FastSpatial/FastEffects, vérifier la prise en charge du calcul CSS typographique dans les navigateurs de Preview, puis compléter les états hover/focus/error/disabled, les thèmes clair/sombre, multiline et la saisie.

À renseigner pendant l'audit :
- API publique et anatomie exacte du composant ;
- variantes et paramètres réellement exposés ;
- géométrie, dimensions, espacements, formes, contours et élévation ;
- rôles de couleur et typographie, thèmes clair et sombre ;
- états repos, survol, focus clavier, pression/ripple, sélection, désactivé et chargement lorsqu'ils s'appliquent ;
- sémantique HTML, navigation clavier, nom accessible et cible tactile ;
- responsive à 320, 390, 600, 840 et 1280 px ;
- réduction des animations et comportements propres aux navigateurs.

Marquer explicitement les points non applicables et expliquer pourquoi. Ne pas déduire une valeur depuis une capture lorsqu'une source de token existe.

## 6. Comparaison et écarts

| Point vérifié | Contrat AndroidX | Port Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Anatomie et API | À relever | À relever | À auditer | |
| Variantes | Filled : surface + indicateur inférieur ; Outlined : contour | Les deux variantes sont disponibles ; les formulaires Compte utilisent Outlined | À vérifier visuellement | |
| Géométrie et forme | 56 dp ; CornerExtraSmall / CornerExtraSmallTop ; contour 1/2 dp pour Outlined | 56 px ; label avec retrait de 4 px dans le contour Outlined | Adaptation Web à inspecter | |
| Typographie et couleurs | BodyLarge / BodySmall ; rôles Filled et Outlined dédiés | Tokens M3 et rôles de couleur par état | Vérification visuelle claire/sombre requise | |
| États et ripple | À relever | À relever | À auditer | |
| Multiline | Hauteur et croissance gérées par le composant ; pas de poignée native | `textarea` avec `resize: none` | Vérifier croissance et défilement sur plusieurs navigateurs | |
| Sémantique et accessibilité | À relever | À relever | À auditer | |
| Responsive et thèmes | À relever | À relever | À auditer | |

## 7. Preuves visuelles et validation

L'artefact Preview [15399706158](https://github.com/Nabouna32/Namesia/actions/runs/46461711490/artifacts/15399706158), produit sur le SHA `b3926c92197919a2394ac0bfbe7c0b9dd740cda5`, a été extrait. La capture `textfield-outlined-focus-light.png` a été inspectée en pleine résolution : label flottant, contour primaire et supporting text sont visibles. La capture compacte `switch-textfield-compact.png` confirme l'absence de débordement horizontal à 320 px, mais révèle la poignée native du textarea ; la correction `resize: none` et son assertion Playwright sont ajoutées ensuite. La capture sombre de cette première fixture n'est pas retenue comme preuve de thème : le test n'avait pas rechargé la page après le changement de prefers-color-scheme, ce qui laissait des tokens de surface incohérents.

- **SHA Namesia audité :** `b3926c92197919a2394ac0bfbe7c0b9dd740cda5` (preuve antérieure aux dernières corrections de fixture).
- **Run CI :** [46461712038](https://github.com/Nabouna32/Namesia/actions/runs/46461712038) — succès.
- **Run sécurité :** [46461712539](https://github.com/Nabouna32/Namesia/actions/runs/46461712539) — succès.
- **Run Preview :** [46461711490](https://github.com/Nabouna32/Namesia/actions/runs/46461711490) — succès, 22/22 scénarios Playwright.
- **Captures inspectées :** `textfield-outlined-focus-light.png`, `switch-textfield-compact.png`.


### Revue diagnostique PR #437 — 1er décembre 2026

L'artefact [15465862004](https://github.com/Nabouna32/Namesia/actions/runs/46605952996/artifacts/15465862004), généré sur le SHA `7cf96deb1ca62de91e1e9200712f8593e0caa228`, a été extrait et ses quatre captures TextField examinées :

- `textfield-outlined-focus-light.png` : label compact, contour primaire et supporting text visibles ; pas de défaut manifeste à l'état stabilisé.
- `switch-textfield-compact.png` : aucun débordement horizontal manifeste à 320 px ; le label et la valeur restent lisibles.
- `textfield-spring-intermediate.png` : état intermédiaire du ressort visible ; une image seule ne prouve pas sa trajectoire.
- `switch-textfield-dark.png` : capture prise pendant la transition du label après saisie. Le chevauchement transitoire est explicitement prévu par AndroidX (`TextFieldImpl.kt`, `calculateHeight`), mais la comparaison source-à-source a révélé que le port Filled ne déplaçait pas le texte avec la hauteur interpolée du label. Le padding supérieur restait fixe à 24 px au lieu de suivre `topPadding + labelPlaceable.height` (32 → 24 px).

La correction aligne maintenant le padding supérieur et inférieur Filled sur `labelProgress`. Le scénario Playwright vérifie cette relation pendant le ressort et à sa cible, en clair et sombre ; les captures intermédiaires restent conditionnées au label `diagnostic-playwright`. Le HEAD `b210a454bda5b723f825c9c182b2828d45d03a49` a ensuite passé CI et Preview, et son artefact diagnostique a été inspecté comme consigné ci-dessous.

### Revue visuelle du HEAD corrigé — 1er décembre 2026

L'artefact [15477633578](https://github.com/Nabouna32/Namesia/actions/runs/46630082409/artifacts/15477633578), généré sur le SHA `b210a454bda5b723f825c9c182b2828d45d03a49`, a été extrait et les cinq captures TextField examinées :

- `textfield-outlined-focus-light.png` : label compact et contour primaire lisibles ; le champ et son supporting text sont correctement espacés.
- `textfield-spring-intermediate.png` : capture ponctuelle du label pendant FastSpatial ; elle montre l'état intermédiaire, sans constituer une preuve de trajectoire complète.
- `textfield-filled-dark-transition.png` : état intermédiaire du label Filled en thème sombre ; la progression et les paddings correspondants sont également vérifiés par Playwright à chaque échantillon observé.
- `switch-textfield-dark.png` : les valeurs Alice et e-mail sont lisibles sous leurs labels stabilisés en thème sombre ; aucun chevauchement résiduel observé.
- `switch-textfield-compact.png` : composition à 320 px sans débordement horizontal manifeste. La navigation fixe apparaît superposée au document dans la capture fullPage ; cette image ne permet pas de juger sa position réelle par rapport au viewport pendant le défilement.

Validation sur ce même SHA : CI [#46629618705](https://github.com/Nabouna32/Namesia/actions/runs/46629618705), 277/277 tests, audit production, sources AndroidX, TypeScript et build réussis ; Preview [#46629618711](https://github.com/Nabouna32/Namesia/actions/runs/46629618711), 23 tests Playwright réussis ; diagnostic [#46630082409](https://github.com/Nabouna32/Namesia/actions/runs/46630082409), 25/25 Playwright réussis. L'artefact diagnostique est ponctuel ; le label `diagnostic-playwright` a été retiré après cette exécution.

Le statut reste `partiel` : la croissance/défilement multiline, l'ensemble des états clavier, les autres viewports et une comparaison temporelle complète avec `CommonDecorationBox` ne sont pas couverts par cette revue.

## 8. Conclusion et suivi

Le statut reste `partiel` tant que tous les critères applicables ne sont pas prouvés. Le port utilise maintenant FastEffects (1,0 / 3800) pour les couleurs et FastSpatial (0,9 / 1400) pour la progression du label et l'épaisseur du contour/indicateur. Les tests Playwright attendent les valeurs finales et les tailles typographiques BodyLarge/BodySmall ; ils ne prouvent pas encore la trajectoire visuelle complète ni la fidélité perceptible à AndroidX.

**Action suivante :** compléter la croissance et le défilement multiline, les états clavier, puis comparer la trajectoire complète du label avec `CommonDecorationBox` sur les viewports restants.


## Constat transversal — focus Material 3

Le champ outlined matérialise le focus par un contour primaire de 2 dp et un label compact primaire. La variante filled conserve son indicateur inférieur de 2 dp : les deux rendus ne sont pas interchangeables. Le port Web neutralise le contour générique du navigateur et place le label outlined sur une surface de 4 px qui masque le trait sous le texte. Le rendu doit encore être inspecté sur un formulaire réel ; la CI statique ne prouve pas l’absence de défaut visuel.

Le statut reste `partiel` : cette correction ne vaut pas audit complet du composant.
