# Audit Material 3 — AlertDialog

- **Statut :** partiel
- **Version :** 1.5
- **Mis à jour le :** 2026-11-30 21:18:22 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `alert-dialog`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`AlertDialog.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/AlertDialog.kt) — API, slots, anatomie, FlowRow, tailles et adaptations de précision du pointeur.
- [`DialogTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/DialogTokens.kt) — couleurs, forme, élévation et typographie.

Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Implémentation Namesia

- `components/material3/AlertDialog.tsx`
- `components/material3/AlertDialog.module.css`

Le port expose les slots `icon`, `title`, `text`, `confirmButton` et `dismissButton`, conformément à l'API AndroidX. Les actions sont fournies par l'appelant ; elles doivent composer les composants Material 3 correspondants, généralement `Button` en variante `text`. Le port ne crée pas une seconde API de bouton.

## 3. Contrat AndroidX vérifié dans les sources

| Élément | AndroidX 1.5.0 | Port Web |
|---|---|---|
| Conteneur | `BasicAlertDialog` puis `Surface` | Élément natif `dialog`, ouvert avec `showModal()` |
| Largeur | Minimum 280 dp, maximum 560 dp | Largeur intrinsèque, bornes 280–560 px adaptées à la fenêtre |
| Forme | `CornerExtraLarge` | Token `corner-extra-large` |
| Surface | `surface-container-high` | Token `surface-container-high` |
| Titre | `headline-small`, aligné à gauche ; centré si icône | Même rôle ; alignement conditionnel à la présence de l'icône |
| Texte | `body-medium`, marge basse 24 dp | Token `body-medium`, marge basse 24 px |
| Actions | Slot confirm puis dismiss ; FlowRow avec 8 dp d'espacement | Ordre DOM confirm puis dismiss, disposition visuelle inversée en LTR, retour à la ligne et espacement de 8 px |
| Icône | Optionnelle, centrée, 24 dp, marge basse 16 dp | Slot optionnel centré ; dimensions du glyphe fournies par le composant d'icône |
| Taille de précision | 20 dp de padding, titre 20 sp/26 sp, texte marge basse 16 dp | Adaptation `@media (pointer: fine)` |
| Taille tactile | Portée par les boutons d'action | Portée par les boutons M3 fournis dans les slots |

## 4. Modalité, focus et fermeture

Le port utilise le top layer modal natif du navigateur via `HTMLDialogElement.showModal()`. Le navigateur rend le document extérieur inerte, gère le focus initial et son retour au déclencheur. La navigation Tab peut atteindre l'interface du navigateur ; le port ne simule pas un cycle de focus propre à Android. Le test vérifie qu'un focus programmatique ne peut pas atteindre le déclencheur extérieur. Le gestionnaire `cancel` intercepte Échap pour appeler `onDismissRequest`, et le clic sur le scrim est traité uniquement lorsque la cible est l'élément `dialog` lui-même. Les attributs `aria-labelledby` et `aria-describedby` ne sont ajoutés que lorsque les slots correspondants existent ; aucun `aria-modal` redondant n'est ajouté à l'élément natif.

Cette modalité HTML est une adaptation de plateforme explicite : elle n'est pas une reproduction du système de fenêtres Android. Elle conserve le contrat d'interaction modal sans simuler les mécanismes natifs.

## 5. Contrôles

- `tests/ui-components.test.mjs` — slots, dimensions, ordre des actions et usage de l'élément natif.
- `tests/e2e/material3-interactions.spec.mjs` — focus initial, inertie du document pendant la modalité, Échap, clic scrim, confirmation, thèmes et largeurs 320/390/600/840/1280 px.
- `app/test-fixtures/material3/alert-dialog/` — fixture disponible uniquement lorsque `MATERIAL3_TEST_FIXTURES=true`.

Les contrôles Playwright doivent encore être confirmés sur le SHA de la PR et leurs captures inspectées. Une réussite CI ne suffit pas à clore l'audit.

## 6. Écarts et limites connus

- La taille de précision AndroidX dépend de `shouldUsePrecisionPointerComponentSizing`. Le port utilise `pointer: fine` comme approximation Web explicite ; cette équivalence doit être validée sur les environnements tactiles hybrides.
- Le navigateur fournit le scrim et le comportement modal ; l'ombre CSS du conteneur reste une approximation visuelle à comparer à la fenêtre AndroidX.
- Les transitions de présentation de la fenêtre native ne sont pas forcées par CSS. Les actions conservent leurs propres états et ripples via les boutons M3 fournis.
- Les slots d'action ne sont pas stylés par le dialogue : le consommateur doit utiliser les composants M3 et respecter l'ordre confirm/dismiss.

## 7. Preuves visuelles et validation

- **SHA Namesia audité :** en attente de CI
- **Run CI :** en attente
- **Run Preview :** en attente
- **Captures inspectées :** aucune pour cette révision

Captures attendues : clair/sombre, 320/390/600/840/1280 px, dialogue ouvert, contenu long, présence/absence d'icône et retour à la ligne des actions. Les captures devront être examinées en pleine résolution avant toute promotion du statut.

## 8. Conclusion et suivi

Le statut reste `partiel`. Les sources, l'API à slots, la modalité native et les tests sont désormais reliés ; la comparaison visuelle des captures et la validation de la taille de précision sur les appareils hybrides restent ouvertes.

**Action suivante :** exécuter Playwright sur la Preview, inspecter les captures clair/sombre et responsive, puis corriger les écarts démontrés.
