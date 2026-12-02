# Audit Material 3 — NavigationBar

- **Statut :** non-audité
- **Version :** 2.1
- **Mis à jour le :** 2026-12-02 22:06:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`NavigationBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt)
- [`NavigationBarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarTokens.kt)
- [`NavigationBarVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarVerticalItemTokens.kt)
- [`MappedInteractionSource.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/MappedInteractionSource.kt)
- [`StateTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt)
- [MotionScheme.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt)
- [StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)
- [MotionSchemeKeyTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt)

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

La lecture croisée de `NavigationBar.kt`, `NavigationBarVerticalItemTokens.kt` et `NavigationBarTokens.kt` établit les références suivantes pour la composition verticale :

- Indicateur actif : 56 × 32 dp ; forme `CornerFull`.
- Espacement entre indicateur et libellé : `ContainerBetweenSpace = 6.dp`.
- Libellé sélectionné : `Secondary` ; icône sélectionnée : `OnSecondaryContainer` ; surface de l'indicateur : `SecondaryContainer`.
- Conteneur : `SurfaceContainer`.
- Le ripple de pression est rendu sur l'indicateur, pas sur toute la destination. `MappedInteractionSource` translate la position de pression vers le repère de l'indicateur.

Namesia applique maintenant ces géométries dans la composition verticale : indicateur 56 × 32, espacement 6 px, libellé actif `secondary`, icône active `on-secondary-container`. Les gestionnaires restent sur le lien HTML, tandis que `rippleTargetRef` fournit au ripple le repère de l'indicateur. Les tests statiques et Playwright protègent ces contrats.

Deux écarts restent ouverts et ne doivent pas être masqués par cette correction :

- Le port Web anime maintenant la largeur de l'indicateur (0 → 56 px) avec une courbe CSS issue de FastSpatial et son alpha avec DefaultEffects. Les couleurs icône/libellé suivent aussi DefaultEffects. La courbe CSS est une approximation documentée : elle ne conserve pas toute la vitesse du spring lors d'un changement de cible pendant l'animation. Les variantes home/home-filled et favorite/favorite-filled sont fournies par le contenu Namesia : AndroidX ne définit pas de transition de forme d'icône ; leur remplacement reste instantané et n'est pas présenté comme un effet M3.
- La barre paysage à hauteur compacte conserve une adaptation Web distincte (indicateur 48 × 40 et espacement 8 px), qui doit être auditée séparément plutôt que présentée comme la composition verticale AndroidX.

Sur le HEAD de code `d9115710689afa1cbb8b9746cb93850f8d4d9ec2`, CI [#46242560900](https://github.com/Nabouna32/Namesia/actions/runs/46242560900), sécurité [#46242560794](https://github.com/Nabouna32/Namesia/actions/runs/46242560794) et Preview [#46242560781](https://github.com/Nabouna32/Namesia/actions/runs/46242560781) réussies ; 258/258 tests et Playwright 14/14 sans retry. Artefact de diagnostics [15302497951](https://github.com/Nabouna32/Namesia/actions/runs/46242560781/artifacts/15302497951) généré. Il n'a pas encore été inspecté visuellement dans cette session : il ne constitue donc pas une preuve de conformité visuelle.

Le statut reste `non-audité`.


## Revue visuelle et animation — 2026-11-29 10:03:47 (Europe/Paris)

### Artefact précédent inspecté

L'artefact [15303081353](https://github.com/Nabouna32/Namesia/actions/runs/46243437722/artifacts/15303081353), produit sur le HEAD e008cd1247b69743c78021731bd827ae4f9f3190, a été téléchargé et inspecté en captures réelles :

- NavigationBar à 390 × 844 : ripple pressé cadré sur 92 × 64 px ; la couche est visible, sans preuve suffisante de sa trajectoire complète.
- NavigationRail à 1280 × 900 : ripple pressé cadré sur 64 × 64 px ; la couche est visible, sans preuve suffisante de sa trajectoire complète.
- Accueil à 320 px, 600 px et 1280 px : composition responsive lisible ; le rail apparaît à partir du mode medium.
- Accueil sombre à 390 px : contraste des surfaces, hiérarchie et cartes lisibles.
- Bas de fiche Alice à 320 px : le lien « Retour au catalogue » et son chevron sont alignés ; le pied de page et la NavigationBar restent distincts en fin de contenu.

La capture 320 px du premier écran montre la NavigationBar fixe au bord inférieur du viewport, avec une partie du contenu qui continue sous cette limite. Le bas de page confirme que le document défile et que la navigation ne masque pas le retour catalogue ni le pied de page. Ce constat ne justifie pas de déplacer la barre dans le flux.

### Contrat de mouvement AndroidX

Les sources épinglées montrent que NavigationBar.kt utilise FastSpatial pour la largeur de l'indicateur et DefaultEffects pour son alpha et les couleurs icône/libellé. StandardMotionTokens.kt fixe respectivement (damping 0,9 ; stiffness 1400) et (damping 1,0 ; stiffness 1600). Le ripple conserve une cible indépendante de 56 × 32 px pendant l'animation de la surface.

Le port Web utilise une surface pseudo-élémentaire animée dans un wrapper stable qui garde la cible du ripple. Les courbes linear() sont échantillonnées depuis ces paramètres ; la limite liée à la vitesse lors d'une interruption est documentée dans MOTION-RIPPLE.md.

**Preuve encore attendue :** les captures de l'artefact précédent ne peuvent pas valider le nouveau mouvement, puisqu'elles précèdent cette implémentation. Le statut reste non-audité jusqu'à inspection de l'artefact du nouveau SHA, des changements de sélection, du thème sombre, du focus et de l'adaptation paysage compacte.


### Nouvel artefact et correction paysage compacte — 29 novembre 2026

Preview [#46246030261](https://github.com/Nabouna32/Namesia/actions/runs/46246030261) réussie sur le HEAD eb3eeb4a9b96ca052ef088973c1cb54f9b1aca3f : 14/14 scénarios Playwright sans retry. Artefact inspecté : [15303714303](https://github.com/Nabouna32/Namesia/actions/runs/46246030261/artifacts/15303714303).

- Capture 768 × 420 px : barre basse horizontale, indicateur actif 48 × 40 px et destinations lisibles.
- Défaut visuel détecté sur cette capture : le lien « Voir les tendances 2025 » de la page catalogue passe partiellement sous la barre fixe à la limite du viewport.
- Correctif engagé sur le HEAD suivant : page-main compacte (padding 16/40 px), marges de titre et d'introduction réduites, assertion Playwright vérifiant que le bas du lien reste au-dessus de la barre.
- La capture 320 px confirme que le pied de page et la navigation restent distincts en bas de contenu ; les captures 600/1280 px et thème sombre confirment la lisibilité du rail et des contenus.

Le nouvel artefact précède le correctif paysage. Il ne valide donc pas encore cette correction. Le statut reste non-audité jusqu'à CI/Preview sur le nouveau SHA, inspection de la nouvelle capture 768 × 420 px et vérification des états de focus/réduction des mouvements.


### Validation après correction paysage — 29 novembre 2026

Preview [#46246540713](https://github.com/Nabouna32/Namesia/actions/runs/46246540713) réussie sur le SHA eb9bc9fc37a8447b617101faf54ce9ea07471652 : 14/14 scénarios Playwright sans retry. Artefact inspecté : [15303988113](https://github.com/Nabouna32/Namesia/actions/runs/46246540713/artifacts/15303988113).

- À 768 × 420 px, le lien « Voir les tendances 2025 » est maintenant entièrement au-dessus de la barre ; l'assertion de bounding box passe.
- L'indicateur sélectionné conserve sa taille compacte 48 × 40 px et la disposition horizontale.
- La couche de focus est vérifiée comme non transparente ; le reduced motion ramène les durées à 0,01 ms.
- Le retour catalogue à 320 px reste aligné et non masqué en bas de fiche.

Le correctif de recouvrement est validé. Le statut NavigationBar reste non-audité : les captures statiques et les assertions de configuration ne démontrent pas encore la trajectoire complète du ripple ni le comportement du spring lors de changements de cible répétés. Le glyph swap des icônes actives reste une décision de contenu Namesia, pas une animation fournie par AndroidX.


## Inspection de l'artefact Playwright 15320055472

Artefact du HEAD de code `7618b6f4904c9477987c2f9f04df73404f64b270`, téléchargé et inspecté :

- `navigation-bar-favoris-ripple-pressed.png` (92 × 64 px) : l'indication de pression est visible et reste découpée dans l'indicateur de la destination.
- `navigation-bar-landscape-compact.png` (768 × 420 px) : les quatre destinations sont disposées horizontalement ; icônes et libellés restent visibles dans la capture.
- `navigation-item-focus-visible.png` : la destination Explorer est sélectionnée et reçoit le focus clavier. La couche de focus se confond visuellement avec l'indicateur actif dans cette capture ; la preuve du niveau d'opacité reste fournie par l'assertion Playwright, pas par l'image seule.

Ces captures confirment ces états ponctuels, pas la trajectoire temporelle du ripple, les interruptions du spring, ni la matrice complète de thème et de viewport. Le statut global reste `non-audité`.

## Revue des captures — 29 novembre 2026

- Artefact [15319836982](https://github.com/Nabouna32/Namesia/actions/runs/46285351183), HEAD `b760797ed7934e81aba3159ce58555eb680c7689`, téléchargé et inspecté.
- `navigation-bar-favoris-ripple-pressed.png` montre une indication de pression visible dans l'indicateur de Favoris ; `navigation-bar-landscape-compact.png` montre les quatre destinations et leurs libellés dans la composition paysage compacte.
- `navigation-item-focus-visible.png` montre Explorer sélectionné. La capture seule ne permet pas d'isoler visuellement la couche de focus de l'indicateur sélectionné ; le scénario Playwright de focus a réussi, mais ne prouve pas à lui seul la trajectoire temporelle ni l'équivalence de rendu AndroidX.
- Le run Preview [#46285351183](https://github.com/Nabouna32/Namesia/actions/runs/46285351183) a réussi, avec Playwright **15/15 sans retry**.
- Limites : les images d'états pressés sont ponctuelles ; elles ne prouvent ni le timing, ni l'expansion, ni le relâchement précoce, ni les interruptions répétées. La matrice complète thèmes × états × viewports et l'animation spring restent à auditer. Statut conservé : `non-audité`.



## Animation de sélection — 1er décembre 2026

Les destinations utilisent `useMotionSpring` : FastSpatial pilote la progression de l'indicateur et DefaultEffects son alpha ainsi que les couleurs d'icône et de libellé. La cible du ripple reste fixe pendant le mouvement. Les détails du port et ses limites sont centralisés dans [Mouvement et ripple](MOTION-RIPPLE.md).

Sur le commit `3699107370f1e405b4f02a4786379692d0832b9f`, la CI [#46600475504](https://github.com/Nabouna32/Namesia/actions/runs/46600475504) et la Preview [#46600475522](https://github.com/Nabouna32/Namesia/actions/runs/46600475522) réussissent ; Playwright valide **23/23**. Le scénario de sélection réelle, interruption et reduced motion réussit pour cette navigation. L'artefact diagnostique ponctuel [15463541259](https://github.com/Nabouna32/Namesia/actions/runs/46600007837/artifacts/15463541259) est disponible ; les images ne sont pas déclarées inspectées visuellement. Le label de capture a été retiré après ce passage. Le statut reste `non-audité` jusqu'à la revue visuelle et la matrice complète des états/thèmes.


## Couleur des interactions — PR #504 — 2 décembre 2026

AndroidX NavigationBar hérite la couleur de contenu de son Surface parent (`surfaceContainer` par défaut). Le rôle `contentColorFor(containerColor)` résout `onSurface` ; l'item appelle `ripple(focusRingShape = ...)` sans couleur explicite, et `ripple()` consomme alors `LocalContentColor`. La couleur du ripple et des couches hover/focus doit donc rester `onSurface` pour les destinations sélectionnées comme inactives. Namesia aligne désormais le ripple, hover et focus sur ce rôle ; les couleurs d'icône/libellé sélectionnés restent respectivement `onSecondaryContainer` et `secondary`.

La navigation de page Web reste sémantiquement un `<nav>` contenant une liste de liens et `aria-current="page"`, plutôt qu'un `Role.Tab` AndroidX : ce choix expose des destinations de page, pas un tabset ARIA, et constitue une adaptation Web justifiée.

Les contrats statiques couvrent les layouts compacts 390 × 844, les deux thèmes, `aria-current`, les couleurs calculées, le hover desktop et le focus clavier dans un scénario E2E ajouté mais non exécuté sur cette révision. Le build Preview et les contrôles HTTP ont réussi. L'installation Chromium du diagnostic Playwright facultatif a été trop lente ; aucune capture n'a été générée ni inspectée. Le statut reste `non-audité` jusqu'à la revue visuelle des états et de la matrice responsive.
