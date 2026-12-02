# Audit Material 3 — NavigationRail

- **Statut :** non-audité
- **Version :** 2.0
- **Mis à jour le :** 2026-12-02 22:06:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`NavigationRail.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationRail.kt)
- [`NavigationRailCollapsedTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailCollapsedTokens.kt)
- [`NavigationRailColorTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailColorTokens.kt)
- [`NavigationRailBaselineItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailBaselineItemTokens.kt)
- [`NavigationRailVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailVerticalItemTokens.kt)
- [`MappedInteractionSource.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/MappedInteractionSource.kt)
- [MotionScheme.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt)
- [StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)
- [MotionSchemeKeyTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt)

## Implémentation Namesia

- `components/material3/NavigationRail.tsx`
- `components/material3/NavigationDestinations.tsx`
- `app/globals.css`

## Contrôles existants

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

## Contrat à auditer

**Prochaine vérification :** Auditer largeur, alignement, destinations, indicateur, labels, positionnement medium/expanded et navigation clavier.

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

**Action suivante :** Auditer les animations spring de l'indicateur, les états désactivés, le thème sombre, les positions intermédiaires et la comparaison visuelle des captures. Le statut reste non-audité tant que ces points ne sont pas validés.


## Preuve du ripple — Preview PR #420

Sur le HEAD `630130447e9dcca604c999aa87278dba2c45c896`, Playwright presse la destination « Comparer » à 1280 × 900 px. La capture `navigation-rail-comparer-ripple-pressed.png` (64 × 64 px), issue de l'artefact [15295868511](https://github.com/Nabouna32/Namesia/actions/runs/46226017039/artifacts/15295868511), a été inspectée : la surface circulaire de pression apparaît autour de l'icône. Le parcours vérifie ensuite la navigation vers `/comparer`.

Cette preuve couvre la présence de l'indication pendant la pression, pas sa trajectoire complète ni les autres états, thèmes et largeurs. Le statut reste `non-audité` pour l'ensemble du composant.


## Vérification source et corrections — 2026-11-29 09:28:27 (Europe/Paris)

La lecture de `NavigationRail.kt`, `NavigationRailCollapsedTokens.kt`, `NavigationRailColorTokens.kt` et `NavigationRailBaselineItemTokens.kt` confirme :

- Rail étroit : largeur 80 dp (`NarrowContainerWidth`), surface `Surface`, élévation `Level0`.
- Destination : largeur minimale 80 dp et hauteur 56 dp (`NavigationRailItemHeight`).
- Indicateur : 56 × 32 dp, centré sur l'icône ; libellé placé 4 dp après le bas de l'indicateur ; espacement vertical entre destinations 4 dp.
- Libellé sélectionné : `Secondary` ; icône sélectionnée : `OnSecondaryContainer`.
- Le ripple est limité à l'indicateur et reçoit les interactions recalées par `MappedInteractionSource`.

Namesia applique maintenant une largeur de rail et de destination de 80 px, une hauteur de destination de 56 px, un indicateur de 56 × 32 px, 4 px entre indicateur et libellé, 4 px entre destinations, 4 px de padding vertical du conteneur et la surface `surface`. Les tests statiques et Playwright vérifient ces dimensions et l'alignement réel de l'indicateur avec le haut de la destination.

L'ancrage du rail sous la barre supérieure reste une adaptation du shell Web. Le port anime maintenant la largeur/alpha de l'indicateur et les couleurs icône/libellé avec les courbes CSS dérivées de FastSpatial et DefaultEffects. L'approximation et sa limite lors d'une interruption sont documentées dans MOTION-RIPPLE.md ; le composant n'est donc pas déclaré conforme.

Sur le HEAD de code `d9115710689afa1cbb8b9746cb93850f8d4d9ec2`, CI [#46242560900](https://github.com/Nabouna32/Namesia/actions/runs/46242560900), sécurité [#46242560794](https://github.com/Nabouna32/Namesia/actions/runs/46242560794) et Preview [#46242560781](https://github.com/Nabouna32/Namesia/actions/runs/46242560781) réussies ; 258/258 tests et Playwright 14/14 sans retry. Artefact [15302497951](https://github.com/Nabouna32/Namesia/actions/runs/46242560781/artifacts/15302497951) généré, mais non inspecté visuellement dans cette session.

Le statut reste `non-audité`.


## Revue visuelle et animation — 2026-11-29 10:03:47 (Europe/Paris)

L'artefact [15303081353](https://github.com/Nabouna32/Namesia/actions/runs/46243437722/artifacts/15303081353), produit sur le HEAD e008cd1247b69743c78021731bd827ae4f9f3190, a été téléchargé et inspecté :

- NavigationRail à 1280 × 900 : le rail de 80 px est stable, les quatre destinations sont lisibles et l'indicateur sélectionné est centré.
- Accueil medium à 600 px : le rail reste distinct du contenu, les libellés ne débordent pas et la composition conserve une colonne de lecture claire.
- Ripple « Comparer » : capture pressée de 64 × 64 px ; la couche est visible, mais cette image statique ne prouve ni le rayon complet ni la trajectoire.
- Accueil sombre et captures mobiles : la NavigationRail n'est pas applicable sous 600 px ; la NavigationBar compacte prend le relais.

### Contrat de mouvement AndroidX

NavigationRail.kt utilise les mêmes tokens FastSpatial (damping 0,9 ; stiffness 1400) pour la largeur de l'indicateur et DefaultEffects (damping 1,0 ; stiffness 1600) pour son alpha et les couleurs icône/libellé. La cible du ripple reste indépendante de la surface animée. Avec les libellés toujours visibles dans Namesia, leur position ne se déplace pas ; seule leur couleur change.

Le port Web utilise le wrapper stable 56 × 32 px pour le ripple et une surface interne animée de 0 à 56 px. Les courbes CSS sont une approximation échantillonnée des springs standards ; elles ne préservent pas toute la vitesse du spring lors d'un changement de cible pendant l'animation. Les variantes home/home-filled et favorite/favorite-filled sont fournies par le contenu Namesia : AndroidX ne définit pas de transition de forme d'icône ; leur remplacement reste instantané.

**Preuve encore attendue :** l'artefact précédent précède cette implémentation et ne valide pas le nouveau mouvement. Le statut reste non-audité jusqu'à inspection du nouvel artefact, du focus clavier, du thème sombre, des transitions de sélection et des viewports medium/expanded.


## Revue du nouvel artefact — 29 novembre 2026

Preview [#46246030261](https://github.com/Nabouna32/Namesia/actions/runs/46246030261) réussie sur le HEAD eb3eeb4a9b96ca052ef088973c1cb54f9b1aca3f : Playwright 14/14 sans retry. Artefact inspecté : [15303714303](https://github.com/Nabouna32/Namesia/actions/runs/46246030261/artifacts/15303714303).

- Catalogue medium sombre 600 × 900 : rail de 80 px, libellés lisibles et sélection Explorer identifiable.
- Catalogue expanded sombre 1280 × 900 : rail stable, contenu conservé dans une largeur de lecture maîtrisée.
- Fiche Alice medium 600 px : rail et colonne éditoriale restent distincts ; retour catalogue aligné.
- À 768 × 420 px, le rail est masqué et la NavigationBar compacte prend le relais. Le défaut de recouvrement du lien catalogue par cette barre est suivi dans ADAPTIVE-LAYOUT.md ; le correctif attend sa propre Preview.

Les captures valident la composition statique de ces viewports, pas la trajectoire du ripple ni l'équivalence physique du spring. Le statut reste non-audité jusqu'à inspection de l'artefact du HEAD corrigé et des états clavier/thèmes.


## Validation du nouvel artefact — 29 novembre 2026

Preview [#46246540713](https://github.com/Nabouna32/Namesia/actions/runs/46246540713) réussie sur le SHA eb9bc9fc37a8447b617101faf54ce9ea07471652 : Playwright 14/14 sans retry. Artefact inspecté : [15303988113](https://github.com/Nabouna32/Namesia/actions/runs/46246540713/artifacts/15303988113).

Les captures medium/expanded et sombre confirment la stabilité du rail de 80 px, la lisibilité des libellés et la distinction entre rail et contenu. La correction paysage concerne la NavigationBar de remplacement ; à 768 × 420 px, le rail est masqué et la barre compacte prend le relais.

Les assertions partagées vérifient maintenant la couche de focus et le reduced motion. Le statut NavigationRail reste non-audité : il reste à inspecter la trajectoire ripple complète et les transitions spring interrompues dans les différents thèmes et états.


## Inspection de l'artefact Playwright 15320055472

Artefact du HEAD de code `7618b6f4904c9477987c2f9f04df73404f64b270`, téléchargé et inspecté :

- `navigation-rail-comparer-ripple-pressed.png` (80 × 56 px) : l'indication de pression est visible dans la destination Comparer et respecte le découpage de l'indicateur.
- `accueil-bureau-large.png`, `catalogue-bureau-large-light-pleine-page.png` et `fiche-alice-bureau-large-clair.png` montrent le rail vertical à gauche, distinct du contenu et avec ses quatre destinations lisibles.

Ces images valident uniquement la présence visuelle dans les états capturés. Elles ne démontrent pas le timing, le rayon complet du ripple, le comportement d'interruption ni toute la matrice adaptative. Le statut global reste `non-audité`.

## Revue des captures — 29 novembre 2026

- Artefact [15319836982](https://github.com/Nabouna32/Namesia/actions/runs/46285351183), HEAD `b760797ed7934e81aba3159ce58555eb680c7689`, téléchargé et inspecté.
- `navigation-rail-comparer-ripple-pressed.png` montre une indication de pression visible dans l'indicateur de la destination Comparer. La capture confirme la présence de l'état, pas sa trajectoire temporelle ni sa correspondance exacte avec AndroidX.
- `navigation-item-focus-visible.png` ne constitue pas une preuve visuelle isolable du focus sur le rail ; les assertions Playwright vérifient des propriétés calculées, mais la revue doit encore couvrir les états et thèmes de manière distincte.
- Le run Preview [#46285351183](https://github.com/Nabouna32/Namesia/actions/runs/46285351183) a réussi, avec Playwright **15/15 sans retry**.
- L'animation spring, les interruptions, la matrice complète thèmes × états × viewports et la comparaison directe à la source AndroidX restent à auditer. Statut conservé : `non-audité`.



## Animation de sélection — 1er décembre 2026

Les destinations utilisent `useMotionSpring` : FastSpatial pilote la progression de l'indicateur et DefaultEffects son alpha ainsi que les couleurs d'icône et de libellé. La cible du ripple reste fixe pendant le mouvement. Les détails du port et ses limites sont centralisés dans [Mouvement et ripple](MOTION-RIPPLE.md).

Sur le commit `3699107370f1e405b4f02a4786379692d0832b9f`, la CI [#46600475504](https://github.com/Nabouna32/Namesia/actions/runs/46600475504) et la Preview [#46600475522](https://github.com/Nabouna32/Namesia/actions/runs/46600475522) réussissent ; Playwright valide **23/23**. Le scénario de sélection réelle, interruption et reduced motion réussit pour cette navigation. L'artefact diagnostique ponctuel [15463541259](https://github.com/Nabouna32/Namesia/actions/runs/46600007837/artifacts/15463541259) est disponible ; les images ne sont pas déclarées inspectées visuellement. Le label de capture a été retiré après ce passage. Le statut reste `non-audité` jusqu'à la revue visuelle et la matrice complète des états/thèmes.


## Couleur des interactions — PR #500 — 2 décembre 2026

AndroidX NavigationRail hérite la couleur de contenu de son Surface parent (`surface` par défaut). Le rôle `contentColorFor(containerColor)` résout `onSurface` ; l'item appelle `ripple(focusRingShape = ...)` sans couleur explicite, et `ripple()` consomme alors `LocalContentColor`. La couleur du ripple et des couches hover/focus doit donc rester `onSurface` pour les destinations sélectionnées comme inactives. Namesia aligne désormais le ripple, hover et focus sur ce rôle ; les couleurs d'icône/libellé sélectionnés restent respectivement `onSecondaryContainer` et `secondary`.

La navigation de page Web reste sémantiquement un `<nav>` contenant une liste de liens et `aria-current="page"`, plutôt qu'un `Role.Tab` AndroidX : ce choix expose des destinations de page, pas un tabset ARIA, et constitue une adaptation Web justifiée.

Les contrats statiques couvrent les layouts expanded 1280 × 900, les deux thèmes, `aria-current`, les couleurs calculées, le hover desktop et le focus clavier dans un scénario E2E ajouté mais non exécuté sur cette révision. Le build Preview et les contrôles HTTP ont réussi. L'installation Chromium du diagnostic Playwright facultatif a été trop lente ; aucune capture n'a été générée ni inspectée. Le statut reste `non-audité` jusqu'à la revue visuelle des états et de la matrice responsive.
