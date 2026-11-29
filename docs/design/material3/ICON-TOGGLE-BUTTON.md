# Audit Material 3 — IconToggleButton

- **Statut :** partiel
- **Version :** 1.2
- **Mis à jour le :** 2026-11-29 21:10:09 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `icon-toggle-button`
- **Référentiel AndroidX :** Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources primaires

- [`IconButton.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButton.kt) — API `IconToggleButton`, état checked, sémantique toggle, anatomie et indication.
- [`IconButtonDefaults.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButtonDefaults.kt) — couleurs par défaut `iconToggleButtonColors()`.
- [`IconButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/IconButtonTokens.kt) — couleur sélectionnée `Primary`, couleur de contenu, opacité désactivée.

## 2. Contrat AndroidX standard

La surcharge standard `IconToggleButton(checked, onCheckedChange, ...)` est distincte de `IconButton` : elle porte un état sélectionné et notifie sa nouvelle valeur. Ne pas utiliser l'API `shapes` des variantes Expressive.

| Propriété | Contrat AndroidX 1.5.0 |
|---|---|
| Surface visuelle | 40 × 40 dp |
| Cible interactive | 48 × 48 dp via `minimumInteractiveComponentSize()` |
| Icône usuelle | 24 × 24 dp |
| Forme | Forme standard `IconButtonDefaults.standardShape` |
| Conteneur au repos | Transparent |
| Conteneur sélectionné | Transparent |
| Couleur non sélectionnée | Couleur héritée `LocalContentColor` |
| Couleur sélectionnée | `StandardIconButtonTokens.SelectedColor = Primary` |
| Contenu désactivé | `LocalContentColor` hérité à 38 %, même lorsque `checked` est vrai |
| Indication | Ripple Material 3 borné à la forme du bouton |
| Interaction | Toggle avec état `checked`, non simple clic |

L'implémentation Compose standard utilise `toggleable` avec un rôle de case à cocher dans l'arbre de sémantique Android. Le port Web expose un vrai bouton HTML avec `aria-pressed`, sémantique native adaptée aux boutons toggle du Web ; cette différence de rôle est une adaptation de plateforme documentée.

## 3. Port Web Namesia

- `components/material3/IconToggleButton.tsx` rend un élément HTML `button` avec `type="button"`, `aria-label`, `aria-pressed` et `disabled`.
- Il partage avec `IconButton` la cible de 48 × 48 px, la surface circulaire de 40 × 40 px, l'icône de 24 × 24 px, le ripple borné et les couches hover/focus.
- Le contenu désactivé revient à la couleur héritée puis applique le token `--md-comp-icon-button-disabled-content-opacity: 0.38` ; il ne conserve pas la couleur `Primary` sélectionnée pendant la désactivation.
- L'état sélectionné utilise le rôle `--md-sys-color-primary`, correspondant à `StandardIconButtonTokens.SelectedColor`.
- Le composant métier `FavoriteButton` utilise `IconToggleButton` uniquement lorsque le visiteur est connecté. Sans compte, le cœur est un `IconButton` simple : le clic ne simule pas un état sélectionné et ouvre une Snackbar proposant la connexion.

## 4. Contrôles et preuves

- `tests/ui-components.test.mjs` — API toggle, sémantique `aria-pressed`, ripple et rôle Primary.
- `tests/favorites-account.test.mjs` — parcours métier sans compte.
- `tests/e2e/public-pages.spec.mjs` — cible 48 px, glyphe 24 px, Snackbar et URL de retour à la fiche.

Les tests et captures du nouveau HEAD doivent encore confirmer le rendu en clair/sombre, le focus, le ripple, l'état sélectionné et les tailles compact/medium/expanded.

## 5. Conclusion

Le contrat source et l'implémentation initiale sont établis ; le statut reste `partiel` jusqu'à l'inspection visuelle des captures et la validation CI/Preview du SHA exact. L'API Expressive et ses formes morphologiques ne sont pas utilisées.


## Validation Preview — 29 novembre 2026

- HEAD : `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61` ; artefact [15327328258](https://github.com/Nabouna32/Namesia/actions/runs/46304635566/artifacts/15327328258).
- Contrats locaux, TypeScript, build et vérification des sources AndroidX réussis. Le scénario public confirme le cœur non connecté en IconButton et la Snackbar d'invitation.
- L'état sélectionné `IconToggleButton` n'est pas encore capturé visuellement : la Preview désactive les comptes et les favoris authentifiés. Les assertions vérifient `checked`, `aria-pressed`, le rôle Primary, le ripple partagé et le contenu désactivé à 38 %.
- Statut conservé : `partiel` jusqu'à une capture authentifiée contrôlée et la matrice complète des états.

