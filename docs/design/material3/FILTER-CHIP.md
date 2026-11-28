# Audit Material 3 — FilterChip

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-28 23:29:00 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `filter-chip`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`Chip.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Chip.kt) — source épinglée à la révision AndroidX du registre.
- [`FilterChipTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilterChipTokens.kt) — source épinglée à la révision AndroidX du registre.
- [`StateTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt) — source épinglée à la révision AndroidX du registre.



Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Implémentation Namesia

- `components/material3/FilterChip.tsx`
- `components/material3/FilterChip.module.css`

## 3. Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs`

Les contrôles listés sont des points de départ, pas une preuve de conformité complète.

## 4. Périmètre de l'audit

**Prochaine vérification requise :** Auditer sélection, coche, tailles, contour, cible 48 dp, state layer, focus, clavier et ripple.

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

Le statut reste `non-audité` tant que tous les critères applicables ne sont pas prouvés. Ne jamais passer à `conforme` sur la seule base d'une source référencée ou d'une CI verte.

**Action suivante :** Auditer sélection, coche, tailles, contour, cible 48 dp, state layer, focus, clavier et ripple.


## Constat transversal — focus Material 3

Le composant expose déjà sa couche de focus dans `FilterChip.module.css` via `::before`. La règle globale ajoutait un contour de navigateur de 3 px ; `.chip:focus-visible` neutralise désormais ce contour sans retirer la couche M3. Un test Playwright vérifie l'absence d'outline sur un FilterChip réel. Les autres états, couleurs et dimensions restent à auditer.

Le statut reste `partiel` : cette correction ne vaut pas audit complet du composant.
