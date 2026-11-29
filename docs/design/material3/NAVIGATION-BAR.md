# Audit Material 3 — NavigationBar

- **Statut :** non-audité
- **Version :** 1.2
- **Mis à jour le :** 2026-11-29 09:28:27 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`NavigationBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt)
- [`NavigationBarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarTokens.kt)
- [`NavigationBarVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarVerticalItemTokens.kt)
- [`NavigationBarColorTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarColorTokens.kt)
- [`MappedInteractionSource.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/MappedInteractionSource.kt)
- [`StateTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt)

## Implémentation Namesia

- `components/material3/NavigationBar.tsx`
- `components/material3/NavigationDestinations.tsx`
- `app/globals.css`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Contrat à auditer

**Prochaine vérification :** Auditer indicateur, destinations, icône/label, sélection, dimensions, cible, ripple et responsive.

Relever l'API et l'anatomie, variantes, dimensions, formes, couleurs, typographie, élévation, états repos/survol/focus/pression/sélection/désactivé, ripple, sémantique HTML, accessibilité clavier et tactile, thèmes clair/sombre et viewports 320/390/600/840/1280 px. Marquer explicitement les états non applicables.

## Tableau de comparaison

| Point | AndroidX | Namesia | Écart / justification | Preuve |
|---|---|---|---|---|
| Anatomie et API | À relever | À relever | À auditer | |
| Variantes | À relever | À relever | À auditer | |
| Géométrie et forme | À relever | À relever | À auditer | |
| Typographie et couleurs | À relever | À relever | À auditer | |
| États et ripple | À relever | À relever | À auditer | |
| Sémantique et accessibilité | À relever | À relever | À auditer | |
| Responsive et thèmes | À relever | À relever | À auditer | |

## Preuves et conclusion

Aucune capture n'est validée par la création de cette fiche. Ajouter uniquement des captures réellement inspectées, avec viewport, thème, état, SHA Namesia, run CI et Preview.

- **SHA audité :** non renseigné
- **CI / Preview :** non renseignés
- **Captures inspectées :** aucune

Le statut reste `non-audité`. Une source citée ou une CI verte ne suffit pas à déclarer le composant conforme.

**Action suivante :** Auditer les animations spring de largeur/alpha de l’indicateur, la transition icône/libellé, le thème sombre et l'adaptation paysage compacte. Conserver le statut non-audité jusqu'à inspection visuelle des captures et comparaison des états.


## Preuve du ripple — Preview PR #420

Sur le HEAD `630130447e9dcca604c999aa87278dba2c45c896`, Playwright presse la destination « Favoris » à 390 × 844 px. La capture `navigation-bar-favoris-ripple-pressed.png` (92 × 64 px), issue de l'artefact [15295868511](https://github.com/Nabouna32/Namesia/actions/runs/46226017039/artifacts/15295868511), a été inspectée : la surface circulaire de pression apparaît autour de l'icône. Le parcours vérifie ensuite la navigation vers `/favoris`.

Cette preuve couvre la présence de l'indication pendant la pression, pas sa trajectoire complète ni les autres états, thèmes et largeurs. Le statut reste `non-audité` pour l'ensemble du composant.


## Vérification source et corrections — 2026-11-29 09:28:27 (Europe/Paris)

La lecture croisée de `NavigationBar.kt`, `NavigationBarVerticalItemTokens.kt` et `NavigationBarColorTokens.kt` établit les références suivantes pour la composition verticale :

- Indicateur actif : 56 × 32 dp ; forme `CornerFull`.
- Espacement entre indicateur et libellé : `ContainerBetweenSpace = 6.dp`.
- Libellé sélectionné : `Secondary` ; icône sélectionnée : `OnSecondaryContainer` ; surface de l'indicateur : `SecondaryContainer`.
- Conteneur : `SurfaceContainer`.
- Le ripple de pression est rendu sur l'indicateur, pas sur toute la destination. `MappedInteractionSource` translate la position de pression vers le repère de l'indicateur.

Namesia applique maintenant ces géométries dans la composition verticale : indicateur 56 × 32, espacement 6 px, libellé actif `secondary`, icône active `on-secondary-container`. Les gestionnaires restent sur le lien HTML, tandis que `rippleTargetRef` fournit au ripple le repère de l'indicateur. Les tests statiques et Playwright protègent ces contrats.

Deux écarts restent ouverts et ne doivent pas être masqués par cette correction :

- AndroidX anime la largeur et l'alpha de l'indicateur avec les spécifications spring `FastSpatial` et `DefaultEffects`. Namesia utilise encore une transition de couleur de fond ; cette animation n'est pas équivalente.
- La barre paysage à hauteur compacte conserve une adaptation Web distincte (indicateur 48 × 40 et espacement 8 px), qui doit être auditée séparément plutôt que présentée comme la composition verticale AndroidX.

Sur le HEAD de code `d9115710689afa1cbb8b9746cb93850f8d4d9ec2`, CI [#46242560900](https://github.com/Nabouna32/Namesia/actions/runs/46242560900), sécurité [#46242560794](https://github.com/Nabouna32/Namesia/actions/runs/46242560794) et Preview [#46242560781](https://github.com/Nabouna32/Namesia/actions/runs/46242560781) réussies ; 258/258 tests et Playwright 14/14 sans retry. Artefact de diagnostics [15302497951](https://github.com/Nabouna32/Namesia/actions/runs/46242560781/artifacts/15302497951) généré. Il n'a pas encore été inspecté visuellement dans cette session : il ne constitue donc pas une preuve de conformité visuelle.

Le statut reste `non-audité`.
