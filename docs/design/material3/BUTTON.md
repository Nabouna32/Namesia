# Audit Material 3 — Button

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:18:00 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `button`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`Button.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Button.kt) — source épinglée à la révision AndroidX du registre.
- [`BaselineButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/BaselineButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ButtonSmallTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonSmallTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`OutlinedButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`TextButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TextButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ElevatedButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevatedButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`FilledButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`FilledTonalButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledTonalButtonTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ButtonXSmallTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonXSmallTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ButtonMediumTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonMediumTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ButtonLargeTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonLargeTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`ButtonXLargeTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonXLargeTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`MotionSchemeKeyTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt) — source épinglée à la révision AndroidX du registre.



Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Implémentation Namesia

- `components/material3/Button.tsx`
- `components/material3/Button.module.css`

## 3. Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs`

Les contrôles listés sont des points de départ, pas une preuve de conformité complète.

## 4. Périmètre de l'audit

**Prochaine vérification requise :** Comparer les quatre variantes exposées, décider si ElevatedButton doit être implémenté, auditer les tailles réellement utilisées, les icônes, les états, l'élévation, les transitions et les captures.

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

## 5. Comparaison et écarts

| Point vérifié | Contrat AndroidX | Port Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Anatomie et API | À relever | À relever | À auditer | |
| Variantes | À relever | À relever | À auditer | |
| Géométrie et forme | À relever | À relever | À auditer | |
| Typographie et couleurs | À relever | À relever | À auditer | |
| États et ripple | À relever | À relever | À auditer | |
| Sémantique et accessibilité | À relever | À relever | À auditer | |
| Responsive et thèmes | À relever | À relever | À auditer | |

## 6. Preuves visuelles et validation

Aucune preuve visuelle n'est enregistrée dans cette fiche à sa création. Ajouter les chemins d'artefacts/captures, viewport, thème, état observé, SHA Namesia et résultat CI/Preview après inspection réelle.

- **SHA Namesia audité :** non renseigné
- **Run CI :** non renseigné
- **Run Preview :** non renseigné
- **Captures inspectées :** aucune pour cette fiche

## 7. Conclusion et suivi

Le statut reste `partiel` tant que tous les critères applicables ne sont pas prouvés. Ne jamais passer à `conforme` sur la seule base d'une source référencée ou d'une CI verte.

**Action suivante :** Comparer les quatre variantes exposées, décider si ElevatedButton doit être implémenté, auditer les tailles réellement utilisées, les icônes, les états, l'élévation, les transitions et les captures.
