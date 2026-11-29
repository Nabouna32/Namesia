# Audit de fondation Material 3 — Sémantique et accessibilité

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:18:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources épinglées

- [`Surface.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Surface.kt)
- [`Text.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Text.kt)
- [`Checkbox.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Checkbox.kt)

## Implémentation Namesia

- `components/material3/AlertDialog.tsx`
- `components/material3/Button.tsx`
- `components/material3/Checkbox.tsx`
- `components/material3/TextField.tsx`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-contract.test.mjs`

## Contrat et vérifications à mener

**Prochaine vérification :** Auditer clavier, focus, noms, descriptions, annonces, éléments natifs, cibles, contraste et zoom.

Comparer le contrat officiel et le port Web : sémantique HTML, noms accessibles, ordre clavier, focus visible, cibles tactiles, zoom, préférences de mouvement, classes de fenêtres et comportements de navigateur. Décrire toute adaptation Web et sa justification sans attribuer à AndroidX un comportement qu'il ne spécifie pas.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| API et comportement | À relever | À relever | À auditer | |
| Sémantique et clavier | À relever | À relever | À auditer | |
| Responsive et zoom | À relever | À relever | À auditer | |
| Préférences système | À relever | À relever | À auditer | |
| Navigateurs et technologies d'assistance | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture ni preuve d'assistance technique n'est validée par la création de cette fiche. Ajouter les captures réellement inspectées, les scénarios clavier/zoom, le viewport, le thème, le SHA Namesia, le run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Auditer clavier, focus, noms, descriptions, annonces, éléments natifs, cibles, contraste et zoom.
