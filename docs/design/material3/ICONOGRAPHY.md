# Audit de fondation Material 3 — Iconographie

- **Statut :** partiel
- **Version :** 1.0
- **Mis à jour le :** 2026-11-28 21:18:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources épinglées

- [Répertoire Material Symbols du dépôt officiel](https://github.com/google/material-design-icons/tree/10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7/symbols/web) — arborescence épinglée au commit `10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7`.
- Les 13 glyphes effectivement utilisés par Namesia sont vérifiés par URL SVG et marqueur de tracé dans `scripts/verify-design-sources.mjs`. La fiche doit compléter cette liste avec le chemin exact et le nom de chaque glyphe au fur et à mesure de l'audit.

## Implémentation Namesia

- `components/material3/Icon.tsx`
- `licenses/NOTICE-MATERIAL-SYMBOLS.md`

## Contrôles existants

- `tests/design-source-pins.test.mjs`
- `tests/ui-components.test.mjs`

## Contrat et vérifications à mener

**Prochaine vérification :** Auditer chaque glyphe, variante, poids, viewBox, dimensions, alignement optique, licence et usage sémantique.

Comparer chaque rôle et token applicable aux sources primaires, vérifier les thèmes clair/sombre, les composants consommateurs, les états, les classes de fenêtres et les captures navigateur. Consigner séparément les valeurs AndroidX, le port Namesia, les adaptations Web nécessaires et les écarts. Ne pas inventer de token ni déduire une valeur depuis une capture lorsqu'une source existe.

## Matrice de preuve

| Point | Source officielle | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Tokens et valeurs | À relever | À relever | À auditer | |
| Thèmes et états | À relever | À relever | À auditer | |
| Composants consommateurs | À relever | À relever | À auditer | |
| Responsive et navigateurs | À relever | À relever | À auditer | |
| Accessibilité / mouvement | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture n'est validée par la création de cette fiche. Ajouter uniquement des captures réellement inspectées, avec viewport, thème, état, SHA Namesia, run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `partiel`. Une source citée ou une CI verte ne suffit pas à déclarer la fondation conforme.

**Action suivante :** Auditer chaque glyphe, variante, poids, viewBox, dimensions, alignement optique, licence et usage sémantique.
