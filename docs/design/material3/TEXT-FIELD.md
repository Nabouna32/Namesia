# Audit Material 3 — TextField

- **Statut :** partiel
- **Version :** 1.10
- **Mis à jour le :** 2026-11-30 21:09:14 (Europe/Paris)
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

Le mode multiline s'appuie sur un `textarea` natif, mais désactive explicitement son redimensionnement navigateur (`resize: none`) : le dimensionnement reste piloté par le composant, comme pour le TextField Compose. Le scénario Playwright contrôle cette propriété. Le label suit `labelProgress` avec FastSpatial, y compris les positions de départ/fin distinctes du mode multiline ; la couleur du label et de l'indicateur suit FastEffects, et l'épaisseur de l'indicateur suit FastSpatial. Les rôles de couleur disabled/error et la couleur de conteneur disabled évoluent avec FastEffects ; l'épaisseur de l'indicateur et le label suivent FastSpatial. `prefers-reduced-motion` reste instantané via le hook partagé. Les tokens typographiques BodyLarge/BodySmall sont interpolés pendant le mouvement.

## 4. Contrôles et preuves automatisées

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs` — fixture contrôlée `/test-fixtures/material3/controls`, états réels du Switch et du TextField.

Les contrôles listés sont des points de départ, pas une preuve de conformité complète.

## 5. Périmètre de l'audit

**Prochaine vérification requise :** Inspecter le rendu réel du label découpé, les états hover/focus/error/disabled, les thèmes clair/sombre, multiline et la saisie.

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
| Typographie et couleurs | BodyLarge / BodySmall ; label animé FastSpatial ; couleurs du label et de l'indicateur FastEffects | Tokens M3 interpolés avec le ressort partagé et `color-mix` sRGB | Trajectoires et rendu clair/sombre à comparer visuellement | |
| États et ripple | Focus, erreur, désactivé ; TextField ne porte pas de ripple de pression | Focus/error/disabled ; aucune onde ajoutée | Vérifier les transitions et la matrice clavier ; ripple non applicable | |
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

## 8. Conclusion et suivi

Le statut reste `partiel` tant que tous les critères applicables ne sont pas prouvés. Ne jamais passer à `conforme` sur la seule base d'une source référencée ou d'une CI verte. Le port utilise maintenant le moteur partagé : FastSpatial (0,9 / 1400) pour la progression du label et l'épaisseur de l'indicateur ; FastEffects (1,0 / 3800) pour les couleurs du label et de l'indicateur. La progression du label reprend les positions AndroidX spécifiques au mode single-line/multiline. Les changements de rôle disabled/error sont animés avec FastEffects ; seule la préférence reduced motion impose un instantané.

**Action suivante :** comparer les trajectoires et le découpage du contour outlined avec Compose, puis vérifier la croissance multiline, le défilement, les thèmes après rechargement, les couleurs disabled/error et les états clavier sur plusieurs navigateurs. Le statut reste partiel tant que ces preuves visuelles et temporelles ne sont pas consignées.


## Constat transversal — focus Material 3

Le champ outlined matérialise le focus par un contour primaire de 2 dp et un label compact primaire. La variante filled conserve son indicateur inférieur de 2 dp : les deux rendus ne sont pas interchangeables. Le port Web neutralise le contour générique du navigateur et place le label outlined sur une surface de 4 px qui masque le trait sous le texte. Le rendu doit encore être inspecté sur un formulaire réel ; la CI statique ne prouve pas l’absence de défaut visuel.

Le statut reste `partiel` : cette correction ne vaut pas audit complet du composant.
