# Audit de fondation — Mouvement et ripple Material 3

- **Statut :** partiel
- **Version :** 4.11
- **Mis à jour le :** 2026-12-02 22:06:00 (Europe/Paris)
- **Révision AndroidX :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c` — Compose Material 3 1.5.0
- **Fichiers Namesia :** `components/material3/useRipple.tsx`, `components/material3/Ripple.module.css`, `components/material3/useMotionSpring.ts`, `components/material3/NavigationDestinations.tsx`, `components/material3/TextField.tsx`, `components/material3/TextField.module.css`, `app/globals.css`, `lib/material3-motion.mjs`, `lib/material3-motion.d.mts`

## Sources épinglées

- [RippleNodeConfiguration.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleNodeConfiguration.kt)
- [Ripple.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/Ripple.kt)
- [CommonRipple.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/CommonRipple.kt)
- [RippleAnimation.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleAnimation.kt)
- [StateTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StateTokens.kt)
- Les sources de Button, IconButton, Card, Checkbox et Chip définissent la configuration propre à chaque composant.
- [MotionScheme.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt), [MotionSchemeKeyTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt) et [StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt).
- [Switch.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Switch.kt), [NavigationBar.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt), [NavigationRail.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationRail.kt), [TextField.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextField.kt) et [TextFieldDefaults.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextFieldDefaults.kt).

## Contrat relevé

- Ripple borné : origine au point de pression, expansion vers le centre, rayon initial égal à 30 % de la plus grande dimension, rayon final couvrant la surface avec 10 dp supplémentaires.
- Ripple non borné : origine centrée, sans clipping ; Checkbox utilise un rayon fixe de 20 dp.
- Apparition : 75 ms.
- Expansion : 225 ms.
- Disparition : 150 ms.
- Alpha pressé par défaut : 0,1.
- Relâchement pendant l'expansion : l'onde conserve l'alpha pressé final, termine son expansion, puis démarre la disparition.
- Réduction des mouvements : durée ramenée à 1 ms dans le port Web.

Ces valeurs proviennent des sources AndroidX épinglées. Les composants peuvent modifier le bornage, le rayon et les insets ; le hook partagé ne doit pas uniformiser ces différences.

## MotionScheme standard — contrat AndroidX

Les valeurs du schéma standard sont des ressorts physiques (masse par défaut 1), pas des durées CSS ni des courbes easing choisies visuellement.

| Clé AndroidX | Damping ratio | Stiffness |
|---|---:|---:|
| DefaultSpatial | 0.9 | 700 |
| FastSpatial | 0.9 | 1400 |
| SlowSpatial | 0.9 | 300 |
| DefaultEffects | 1.0 | 1600 |
| FastEffects | 1.0 | 3800 |
| SlowEffects | 1.0 | 800 |

Contrats de composants relevés dans la révision épinglée :

- **Switch** : taille et décalage de la poignée utilisent FastSpatial ; pendant la pression, les deux passent à SnapSpec. Les couleurs sont des valeurs d'état, sans animation couleur ajoutée dans Switch.kt.
- **NavigationBar / NavigationRail** : couleurs d'icône et de libellé et alpha de l'indicateur utilisent DefaultEffects ; la progression de taille de l'indicateur utilise FastSpatial.
- **TextField** : couleur du conteneur et de l'indicateur utilisent FastEffects ; épaisseur du contour/indicateur et progression du label utilisent FastSpatial. `CommonDecorationBox` anime aussi la couleur du label avec FastEffects ; le port Web partage ces paramètres entre ses états focus et flottant.

Le moteur partagé est maintenant implémenté dans `lib/material3-motion.mjs` et `components/material3/useMotionSpring.ts` : il calcule analytiquement les six ressorts AndroidX, conserve la vitesse lors d'un changement de cible et respecte `prefers-reduced-motion`. Le temps écoulé est mesuré depuis le timestamp du premier callback `requestAnimationFrame`, afin de rester dans la même horloge que les frames calculées ; appeler `performance.now()` dans l'effet puis le comparer au timestamp RAF pouvait produire une durée négative lors de la première frame. La validation du solveur reste stricte : aucune durée négative n'est corrigée ou masquée. Le Switch utilise FastSpatial pour la taille et le décalage, et SnapSpec pendant la pression. Les tests Node vérifient les réponses FastSpatial/FastEffects et la continuité position/vitesse ; Playwright vérifie les valeurs finales, le focus, la pression, le ripple centré et reduced motion. Le moteur de ressort est maintenant appliqué aux destinations de NavigationBar et NavigationRail. TextField utilise désormais FastSpatial pour la progression du label et l'épaisseur de son indicateur/contour, et FastEffects pour les couleurs. Ces choix sont confirmés par `TextFieldImpl.kt` : `labelProgress` et `animateBorderStrokeAsState` utilisent FastSpatial, tandis que `labelContentColor`, `labelTextStyleColor` et la couleur de contour utilisent FastEffects. Les tests Playwright vérifient les valeurs finales et l'interpolation typographique. Le ripple conserve son moteur et ses durées Web ; sa trajectoire complète, son relâchement précoce et ses interruptions doivent encore être comparés temporellement. La fondation reste donc partielle.


## Configuration du focus par défaut

`RippleDefaults.ThemeConfiguration` est `OpacityFocusThemeConfiguration`, et `LocalRippleThemeConfiguration` reprend cette valeur par défaut. Le focus standard est donc une couche d'opacité. `InsetFocusRingThemeConfiguration` est une option explicite de thème : elle ne doit pas être supposée active simplement parce qu'un composant transmet `focusRingShape`.

Checkbox transmet bien `RoundedCornerShape(25)` à `ripple()`, mais ce paramètre ne définit la forme d'un anneau que si le thème a choisi `Focus.InsetRing`. Dans la configuration par défaut, il n'ajoute aucun anneau. Le port Namesia a été aligné : la couche focus d'opacité reste, l'anneau CSS secondaire supplémentaire a été supprimé.

## Incident de synchronisation des horloges — 30 novembre 2026

La Preview du HEAD `8c28e97991ce5824466767b2406b1c965d49f06f` a échoué sur le scénario Switch/TextField : 22/23 tests passaient, mais le relâchement clavier déclenchait `RangeError: Paramètres de ressort Material 3 invalides` et la poignée restait à 28 px au lieu de revenir à 24 px. La trace Playwright situe l'erreur dans le premier calcul du ressort après le relâchement. Le défaut provenait du mélange entre `performance.now()` (appelé dans l'effet) et le timestamp fourni par `requestAnimationFrame` ; le timestamp de frame peut être légèrement antérieur à cet appel. Le moteur utilise désormais le premier timestamp RAF comme origine. Le test E2E vérifie aussi l'absence d'erreur runtime. Le défaut d'horloge a ensuite été validé par CI/Preview sur la PR #436 et réexercé sans régression dans la Preview de la PR #437. Cette preuve ne clôt pas l'audit de la fondation ripple, dont les timings, interruptions et interactions simultanées restent à comparer.

## Implémentation Namesia

- `useRipple` gère les pressions pointeur, les relâchements, l'annulation, le focus clavier et expose l'état pressé. Les interactions clavier sont appariées par `KeyboardEvent.code` (Enter/Space), pas par le libellé dépendant du clavier ; blur relâche toutes les interactions actives.
- `useMotionSpring` utilise le solveur analytique Material 3, conserve la vitesse à chaque retarget et applique l'état réduit-motion immédiatement.
- Le Switch utilise FastSpatial pour la géométrie et SnapSpec pendant la pression ; le ripple non borné reste centré en pourcentage pendant l'expansion de la poignée.
- Le Switch rend maintenant sa couche ripple à l'intérieur de la poignée, comme la navigation rend la sienne dans l'indicateur : cible géométrique et conteneur de la couche partagent le même repère.
- `useMotionSpring` et `solveMotionSpring` implémentent les six paramètres AndroidX ; le Switch utilise FastSpatial/SnapSpec et le test mathématique vérifie la continuité position/vitesse lors d'une interruption.
- `useRipple` expose l'état pressé ; le Switch utilise ce cycle pour appliquer SnapSpec à la géométrie. Les origines non bornées sont exprimées en 50 % afin de rester centrées lorsque la poignée change de taille.
- NavigationBar/Rail et TextField utilisent maintenant le hook partagé pour leurs propriétés spatiales et d'effets documentées ; la revue visuelle de TextField et la preuve temporelle complète du ripple restent à réaliser.
- Les composants Button, IconButton, FilterChip, InputChip, Card, Checkbox et navigation réutilisent ce mécanisme avec leurs paramètres de bornage et d'insets.
- Le port sépare la géométrie du cercle et l'opacité de remplissage : `.circle` porte l'expansion, `.fill` porte la disparition. Les événements de fin sont attachés à l'élément qui porte l'animation correspondante.
- Cette séparation évite de comparer les noms de keyframes source avec les noms transformés par CSS Modules. Le cycle de vie ne dépend donc pas d'un nom de keyframe qui change à la compilation.
- `prefers-reduced-motion` réduit les transitions à 1 ms ; ce comportement doit rester vérifié dans les captures et les tests.

## Tests et preuves

`tests/material3-motion.test.mjs` vérifie les ressorts FastSpatial/FastEffects, l'état initial, la convergence, la continuité de vitesse et le refus de paramètres invalides. La fixture `/test-fixtures/material3/controls` vérifie les états Switch et TextField, le centrage du ripple, les valeurs finales du spring et reduced motion. `tests/e2e/material3-interactions.spec.mjs` exerce réellement :

1. le TextButton « Retour au catalogue » ;
2. l'IconButton d'effacement de recherche ;
3. la FilterChip avec relâchement avant la fin de l'expansion ;
4. l'ElevatedCard navigable d'un prénom.

Le test attend `networkidle` avant les interactions afin de laisser les composants client être hydratés. Il centre les cibles dans le viewport et utilise `locator.click({ trial: true })` au point de pression pour laisser Playwright vérifier l'actionabilité sans déclencher le clic avant la pression réelle.

### Diagnostic de la navigation basse

La Preview [#1037](https://github.com/Nabouna32/Namesia/actions/runs/46186240787) avait échoué sur le ripple de Card. La trace a montré que le ripple était bien présent dans le composant ; la carte était partiellement masquée par la navigation basse fixe et le clic à `y=806` touchait le lien « Accueil ». Le test utilisait `scrollIntoViewIfNeeded()`, qui ne tient pas compte de cet élément fixe. Le centrage explicite et le hit-test ont corrigé le test sans affaiblir l'assertion du ripple.

### Stabilisation de l'hydratation

Le run [#1040](https://github.com/Nabouna32/Namesia/actions/runs/46186737033) avait réussi après un retry du TextButton. Le test démarrait ses interactions après `domcontentloaded`, trop tôt pour garantir l'hydratation des composants client. Le passage à `networkidle` est validé sans retry sur les Previews #1041, #1042 et #1045.

### Validation actuelle

- CI : [run #1793](https://github.com/Nabouna32/Namesia/actions/runs/46187600298), succès.
- Sécurité des workflows : [run #185](https://github.com/Nabouna32/Namesia/actions/runs/46187600337), succès.
- Preview : [run #1045](https://github.com/Nabouna32/Namesia/actions/runs/46187600295), succès, Playwright sans retry.
- Artefact : [diagnostics #15280127976](https://github.com/Nabouna32/Namesia/actions/runs/46187600295/artifacts/15280127976), 171 fichiers, sans dossier `error-context`.
- Captures produites : TextButton pressé, IconButton pressé, FilterChip relâchée pendant l'expansion et ElevatedCard pressée.
- Sur le HEAD `7f029ceaff3c6a35e20e4d8ed0d029dca9d337e6`, CI [#46194646688](https://github.com/Nabouna32/Namesia/actions/runs/46194646688) : 256/256 tests, type-check et build réussis ; sécurité [#46194646900](https://github.com/Nabouna32/Namesia/actions/runs/46194646900) réussie ; Preview [#46194646765](https://github.com/Nabouna32/Namesia/actions/runs/46194646765) : Playwright 9/9 sans retry. Artefact [#15282912921](https://github.com/Nabouna32/Namesia/actions/runs/46194646765/artifacts/15282912921), 175 captures. La capture Checkbox confirme le focus par opacité sans anneau alternatif. Les captures `filter-chip-ripple-expanding.png` et `filter-chip-ripple-early-release.png` de l'artefact [15283603796](https://github.com/Nabouna32/Namesia/actions/runs/46197253793/artifacts/15283603796) montrent surtout un assombrissement uniforme de la surface : la capture d'expansion arrive après que le cercle couvre presque toute la puce. Le test vérifie l'opacité du remplissage, mais cela ne suffit pas à prouver que le front d'onde est visuellement discernable. Le scénario capture désormais l'expansion dès la première opacité visible (polling 5/10/15 ms) et exige que le diamètre du cercle soit encore inférieur à la largeur de la puce ; la validation visuelle de cette nouvelle capture reste à obtenir. Le ripple autonome non borné de Checkbox reste non audité.
- Artefact diagnostique [#15282498495](https://github.com/Nabouna32/Namesia/actions/runs/46193177733/artifacts/15282498495) ; les captures sont générées et restent à inspecter visuellement.

## Écarts et prochaine étape

- Ajouter une preuve visuelle spécifique au ripple non borné de Checkbox ; la capture de focus Checkbox inspectée ne couvre pas ce comportement.
- Vérifier visuellement hover, focus clavier, annulation de pression, drag et reduced motion.
- Comparer les timings, la trajectoire, le clipping et les rayons à la source AndroidX, pas seulement la présence d'un cercle.
- Vérifier les composants qui utilisent le hook partagé mais ne sont pas encore ciblés par le scénario Playwright, notamment InputChip et la navigation.
- Rendre la capture du relâchement précoce FilterChip exploitable en capturant l'onde pendant l'expansion avant qu'elle couvre la surface, puis après confirmation de la phase `releasing`.

Le statut reste `partiel` : les interactions automatisées passent, mais le ripple autonome non borné de Checkbox, une capture visuellement exploitable du relâchement précoce FilterChip, la matrice complète composants × états × thèmes × viewports et la comparaison visuelle directe à AndroidX ne sont pas terminés.


## Focus M3 et contour navigateur global

Le site conserve une règle globale de focus visible pour les éléments HTML qui ne possèdent pas d'indication Material 3 dédiée. Elle ne doit pas se superposer aux state layers ou aux bordures de focus des composants M3.

Correction ciblée : Button, IconButton, FilterChip, InputChip, NavigationDestination et TextField neutralisent désormais le contour générique dans leur portée CSS, tout en conservant leur indication propre. Card avait déjà son override ; SearchBar conserve son contour explicite de 2 px sur le conteneur. Le contour global n'est pas supprimé pour les liens génériques.

Les contrats statiques et le scénario Playwright de focus clavier protègent cette séparation. La validation du nouveau SHA reste attendue.


## Capture déterministe du ripple FilterChip — 2026-11-29 00:04:01 (Europe/Paris)

La revue de l'artefact [15284552719](https://github.com/Nabouna32/Namesia/actions/runs/46198583778/artifacts/15284552719) a montré que les captures de 43 × 48 px ne prouvaient pas clairement le front d'onde. Le test vérifiait la géométrie avant la capture, mais laissait l'animation avancer entre les deux. La capture dite « relâchement précoce » attendait en outre la phase `releasing`, donc après la fin de l'expansion.

Le protocole Playwright a été corrigé :
- figer les animations CSS à 30 ms au moment de la capture ;
- mesurer le diamètre réel du cercle et l'opacité du remplissage dans ce même état ;
- prendre la capture de relâchement immédiatement après le pointeur levé, tant que la phase reste `expanding` et que `data-released` vaut `true` ;
- vérifier ensuite le passage à `releasing` et la suppression complète de la couche ;
- centrer le point de pression de l'ElevatedCard afin de ne pas toucher le bord de la carte, sans retirer le hit-test.

Sur le HEAD `06129da202452e777dd145ba773f3b92f7d8b0b5` :
- CI [#46199395930](https://github.com/Nabouna32/Namesia/actions/runs/46199395930) : succès ;
- sécurité [#46199395934](https://github.com/Nabouna32/Namesia/actions/runs/46199395934) : succès ;
- Preview [#46199395884](https://github.com/Nabouna32/Namesia/actions/runs/46199395884) : succès, Playwright **11/11 sans retry** ;
- artefact [15285506258](https://github.com/Nabouna32/Namesia/actions/runs/46199395884/artifacts/15285506258) : captures FilterChip d'expansion et de relâchement inspectées en pleine résolution puis agrandies. Le front circulaire est perceptible, mais reste discret à la taille native de cette puce compacte ; la capture de relâchement conserve l'indication de pression jusqu'à la fin de l'expansion.

Cette preuve valide le scénario FilterChip testé, pas l'ensemble de la fondation ripple. Le statut reste `partiel` : ripple Checkbox non borné, annulation/drag, reduced motion, InputChip, navigation, thèmes et matrice complète d'états restent à auditer.


## Stabilisation du hit-test Playwright — 2026-11-29 00:09:46 (Europe/Paris)

Le contrôle manuel par `document.elementFromPoint` a échoué de manière répétée sur l'ElevatedCard, y compris après centrage du point. L'échec était propre au test de hit-test ; le parcours et la carte restaient visibles. Il a été remplacé par le contrôle d'actionabilité natif `locator.click({ trial: true })`, appliqué aux coordonnées exactes utilisées ensuite pour la pression réelle. Le contrôle n'est pas supprimé ni assoupli.

Sur le HEAD `c4cfbfa2a46dfcf5c0adccf1f9f325774b692451` :
- CI [#46200056558](https://github.com/Nabouna32/Namesia/actions/runs/46200056558) : succès ;
- sécurité [#46200056573](https://github.com/Nabouna32/Namesia/actions/runs/46200056573) : succès ;
- Preview [#46200056612](https://github.com/Nabouna32/Namesia/actions/runs/46200056612) : succès, Playwright **11/11 sans retry** ;
- le déploiement de production est ignoré sur cette PR.

La capture FilterChip reste discrète à taille native mais son front circulaire est perceptible à l'agrandissement. Le statut de la fondation reste partiel ; les interactions et composants non couverts restent à auditer.


## Annulation, drag et reduced motion — 2026-11-29 00:16:07 (Europe/Paris)

Un scénario Playwright supplémentaire couvre maintenant sur une FilterChip réelle :
- `pointercancel` : la pression est libérée et l'onde termine sa disparition ;
- sortie de la cible pendant la pression (drag) : `pointerleave` libère l'onde ;
- préférence `prefers-reduced-motion: reduce` : l'onde est supprimée après relâchement sans attendre les durées normales.

Sur le HEAD `278fc249d0fc2ea7836f8c013ae548f00d559568`, CI [#46200574678](https://github.com/Nabouna32/Namesia/actions/runs/46200574678), sécurité [#46200574743](https://github.com/Nabouna32/Namesia/actions/runs/46200574743) et Preview [#46200574672](https://github.com/Nabouna32/Namesia/actions/runs/46200574672) réussies ; Playwright **12/12 sans retry**.

Ces contrôles ajoutent trois états pour FilterChip ; ils ne prouvent pas encore le ripple autonome non borné Checkbox, ni l'ensemble des états d'InputChip et de navigation. Le statut global reste partiel.


## Coordonnées de pression après actionabilité — 2026-11-29 00:21:43 (Europe/Paris)

Le contrôle Playwright `locator.click({ trial: true })` peut faire défiler/recentrer une cible. Les coordonnées de pression sont donc recalculées depuis `boundingBox()` après ce contrôle, et non avant. Le point testé et le point réellement pressé restent identiques. Le hit-test natif est conservé.

Sur le HEAD `9c37c2ece00a609ca0669d15664f3b9b9565e5c6` : CI [#46201006814](https://github.com/Nabouna32/Namesia/actions/runs/46201006814), sécurité [#46201006810](https://github.com/Nabouna32/Namesia/actions/runs/46201006810) et Preview [#46201006840](https://github.com/Nabouna32/Namesia/actions/runs/46201006840) réussies ; Playwright **12/12 sans retry**. Les trois scénarios annulation, drag et reduced motion sont donc confirmés sur ce HEAD.

## Revue visuelle des captures Playwright — 2026-11-29 07:30:01 (Europe/Paris)

L'artefact [15298948246](https://github.com/Nabouna32/Namesia/actions/runs/46233658834/artifacts/15298948246) du run Preview #46233658834 a été téléchargé et inspecté en images réelles, notamment les captures Checkbox focus, FilterChip, InputChip, NavigationBar, NavigationRail, TextButton, Card, fiche Alice, accueil et Tendances.

Constats visuels :
- Checkbox focus : la couche d'opacité est visible et l'anneau navigateur concurrent est absent. Cette capture ne montre pas le ripple non borné.
- InputChip et destinations NavigationBar/NavigationRail : les captures de pression existent ; la couche de pression est visible, mais les captures seules ne suffisent pas à comparer précisément la trajectoire, le rayon et l'alpha à AndroidX.
- FilterChip : les captures d'expansion et de relâchement montrent une variation de surface, mais le front circulaire reste très discret à la taille native de 43 × 48 px. Le statut ne doit pas être élevé sur la seule présence des fichiers.
- La capture pleine page mobile de la fiche Alice place la NavigationBar fixe à sa position de viewport initiale au milieu du document capturé. C'est un effet de la capture pleine page Playwright avec un élément fixe, pas une preuve d'un décalage de contenu dans le rendu réel. Les captures dédiées de bas de page montrent le lien « Retour au catalogue » aligné avec son chevron ; aucun décalage de ligne manifeste n'est observé sur ces artefacts.
- À 320 px, la barre fixe recouvre visuellement une partie du premier écran de la fiche, mais elle reste en position viewport ; le document complet permet de faire défiler le contenu. Il faut distinguer ce comportement de superposition normal d'un défaut de réserve de scroll en fin de page, qui doit être contrôlé séparément.
- Les captures Tendances et accueil restent lisibles sur mobile ; la capture pleine page conserve également la NavigationBar fixe à son emplacement viewport, ce qui doit être pris en compte avant d'interpréter les espacements.

Échec Playwright du run #46233658834 :
- 13 scénarios sur 14 réussissent.
- Le scénario Checkbox autonome reçoit une page 404 Namesia ; l'Error Context confirme que le document est la page not-found, et non une page de fixture dont le contrôle serait mal nommé.
- Cause racine : le fichier était situé sous app/__tests__/. Next.js traite les dossiers commençant par un underscore comme des dossiers privés exclus du routage. L'activation de MATERIAL3_TEST_FIXTURES ne pouvait donc pas rendre cette route accessible.
- Correction intégrée : route déplacée vers app/test-fixtures/material3/checkbox/page.tsx, ancien fichier supprimé, scénario Playwright et contrat statique redirigés vers /test-fixtures/material3/checkbox. La garde de build MATERIAL3_TEST_FIXTURES est conservée pour que la fixture n'existe pas dans le build de production.
- La correction doit encore être confirmée par le nouveau run CI/Preview sur le SHA résultant ; aucune validation Checkbox ni conformité globale n'est revendiquée.

Le statut reste partiel. La revue des captures n'a pas révélé de preuve suffisante pour déclarer conforme le ripple Checkbox ou la fondation complète. Le prochain artefact doit contenir les deux états Checkbox actif, l'état désactivé sans onde, et des captures suffisamment cadrées pour inspecter le cercle non borné à sa taille native.


## Validation du ripple autonome Checkbox — 2026-11-29 07:41:14 (Europe/Paris)

Sur le HEAD `1863a7a233151697b4c7d2e58b6d97148c552953` :
- CI [#46234314121](https://github.com/Nabouna32/Namesia/actions/runs/46234314121) : succès ;
- sécurité [#46234314156](https://github.com/Nabouna32/Namesia/actions/runs/46234314156) : succès ;
- Preview [#46234314174](https://github.com/Nabouna32/Namesia/actions/runs/46234314174) : succès ;
- Playwright : **14/14 scénarios réussis sans retry** ;
- artefact [15299123407](https://github.com/Nabouna32/Namesia/actions/runs/46234314174/artifacts/15299123407) téléchargé et inspecté.

Les deux captures Checkbox actives sont cadrées sur la cible de 48 × 48 px. Le ripple est centré et son diamètre visuel est d'environ 40 px, cohérent avec le rayon fixe de 20 dp relevé dans AndroidX. Le scénario vérifie aussi la disparition du ripple après relâchement et l'absence de couche pour Checkbox désactivée. Cette preuve valide la fixture et les états testés, pas encore les thèmes, les autres viewports ou l'ensemble du comportement AndroidX.

## Qualité des captures pleine page — 2026-11-29 07:41:14 (Europe/Paris)

L'inspection des artefacts a révélé une limite du protocole : Playwright conserve les éléments positionnés en fixed à leur position de viewport dans une capture fullPage. La NavigationBar apparaissait donc au milieu du document capturé et pouvait être prise à tort pour un chevauchement du flux.

La première tentative utilisait l'option screenshot style de Playwright. L'artefact [15298994617](https://github.com/Nabouna32/Namesia/actions/runs/46234632663/artifacts/15298994617) a montré que la NavigationBar restait visible : cette option n'a donc pas produit l'effet attendu dans ce scénario. Le helper captureFullPageWithoutNavigationBar utilise page.addStyleTag pour appliquer display:none sur .navigation-bar, vérifie la propriété calculée display:none avec Playwright, prend la capture, puis retire la feuille dans un finally. Les captures « premier écran » et « bas de page » restent inchangées et montrent toujours la navigation réelle. La NavigationRail n'est pas masquée. Le nouveau HEAD doit confirmer ce protocole par CI/Preview et l'inspection de l'artefact.


## Correction du protocole fullPage après inspection — 2026-11-29 07:45:04 (Europe/Paris)

La revue de l'artefact [15298994617](https://github.com/Nabouna32/Namesia/actions/runs/46234632663/artifacts/15298994617) a invalidé la première tentative de masquage : malgré l'option screenshot style, la NavigationBar restait visible dans les images pleine page. Le code ne doit donc pas déclarer ce problème résolu sur la seule base d'un test vert.

Le helper de capture a été remplacé par une injection explicite via page.addStyleTag. Avant la capture, Playwright vérifie la valeur calculée visibility:hidden sur .navigation-bar ; la feuille est ensuite retirée dans un finally. La nouvelle méthode attend son propre résultat CI/Preview et une inspection des images avant d'être considérée fiable.


## Retrait explicite de la NavigationBar pendant fullPage — 2026-11-29 07:48:02 (Europe/Paris)

L'artefact [15299074716](https://github.com/Nabouna32/Namesia/actions/runs/46234913162/artifacts/15299074716) a montré que la règle visibility:hidden n'empêchait toujours pas la NavigationBar d'apparaître dans les captures fullPage, malgré l'assertion de style calculé. Le protocole est renforcé : la feuille temporaire applique maintenant display:none !important et l'assertion vérifie display:none avant la capture. La feuille est retirée dans finally ; les captures viewport et bas de page conservent le composant. Cette version attend son propre artefact inspecté.


## Validation des captures pleine page sans NavigationBar — 2026-11-29 07:53:51 (Europe/Paris)

Sur le HEAD `df0d95d2dfe9722d6d2b69af88703913b5f7cf65`, CI [#46235357549](https://github.com/Nabouna32/Namesia/actions/runs/46235357549), sécurité [#46235357573](https://github.com/Nabouna32/Namesia/actions/runs/46235357573) et Preview [#46235357623](https://github.com/Nabouna32/Namesia/actions/runs/46235357623) réussies ; Playwright **14/14 sans retry**. Artefact [15299716296](https://github.com/Nabouna32/Namesia/actions/runs/46235357623/artifacts/15299716296) téléchargé et inspecté.

La capture fullPage Tendances à 320 px et la fiche Alice à 390 px ne contiennent plus la NavigationBar flottante. Les captures premier écran et bas de page conservent la navigation. Le protocole est donc validé sur cette Preview : feuille temporaire display:none, assertion Playwright, capture, suppression dans finally. La correction concerne uniquement les artefacts de diagnostic, pas l'interface.

La revue confirme également que les pages publiques restent lisibles en 320 px et que le retour catalogue est aligné dans les captures dédiées de bas de fiche. Les statuts ripple globaux restent partiels.


## Ripple des destinations NavigationBar et NavigationRail — 2026-11-29 09:28:27 (Europe/Paris)

Sources complémentaires :

- [`NavigationBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt)
- [`NavigationRail.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationRail.kt)
- [`MappedInteractionSource.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/MappedInteractionSource.kt)
- [`NavigationBarVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationBarVerticalItemTokens.kt)
- [`NavigationRailVerticalItemTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/NavigationRailVerticalItemTokens.kt)

AndroidX désactive l'indication générique sur la destination sélectionnable et dessine `indicatorRipple` dans la forme de l'indicateur. `MappedInteractionSource` transforme la position de pression en lui soustrayant le décalage entre la destination et l'indicateur. Le ripple est donc visuellement localisé sur la capsule, même lorsque l'utilisateur presse ailleurs dans la destination.

L'ancienne implémentation Namesia plaçait la couche ripple sur tout le lien : la géométrie et le clipping étaient incorrects. La correction conserve les événements de pointeur/clavier sur le lien HTML, mais passe une référence distincte de l'indicateur à `useRipple`. L'origine est calculée dans le repère réel de l'indicateur, sans clamp artificiel ; la couche ripple est rendue à l'intérieur de celui-ci et découpée par sa forme.

Les contrats actuels vérifient :
- NavigationBar : indicateur 56 × 32 px, espacement indicateur/libellé 6 px.
- NavigationRail : rail et destination 80 px, destination 56 px de haut, indicateur 56 × 32 px, padding vertical du rail 4 px et espacement entre destinations 4 px.
- Libellé actif `secondary`, icône active `on-secondary-container`.
- La géométrie du ripple correspond exactement à celle de l'indicateur.

La validation CI [#46242560900](https://github.com/Nabouna32/Namesia/actions/runs/46242560900), sécurité [#46242560794](https://github.com/Nabouna32/Namesia/actions/runs/46242560794) et Preview [#46242560781](https://github.com/Nabouna32/Namesia/actions/runs/46242560781) est verte sur le HEAD de code `d9115710689afa1cbb8b9746cb93850f8d4d9ec2`. Playwright : 14/14 sans retry. Artefact [15302497951](https://github.com/Nabouna32/Namesia/actions/runs/46242560781/artifacts/15302497951) généré, revue visuelle encore en attente dans cette session.

Écart restant : AndroidX anime également la largeur et l'alpha de l'indicateur et la position des éléments avec les springs `FastSpatial` et `DefaultEffects`. La transition CSS actuelle n'est pas équivalente. Le statut de cette fondation reste `partiel`.


## Springs Material 3 — NavigationBar et NavigationRail

Sources AndroidX épinglées au même commit :

- [MotionScheme.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/MotionScheme.kt)
- [StandardMotionTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/StandardMotionTokens.kt)
- [MotionSchemeKeyTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt)
- [NavigationBar.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationBar.kt)
- [NavigationRail.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/NavigationRail.kt)

Le schéma standard AndroidX 1.5.0 fixe :

- FastSpatial : damping 0,9 ; stiffness 1400. La progression pilote la largeur de l'indicateur, de 0 à 56 dp.
- DefaultEffects : damping 1,0 ; stiffness 1600. La progression pilote l'alpha de l'indicateur et les couleurs d'icône/libellé.
- Le ripple reste dans une cible distincte de 56 × 32 dp : AndroidX sépare explicitement la cible d'indication de la surface dont la largeur s'anime.
- Lorsque alwaysShowLabel est vrai, la position du libellé et de l'icône ne se déplace pas. Namesia garde les libellés visibles ; seule la couleur change. Les variantes home/home-filled et favorite/favorite-filled sont des contenus d'icône fournis par Namesia ; AndroidX ne définit pas de transition de forme automatique, donc le changement de glyphe reste instantané.

Le port Web utilise maintenant le moteur partagé `useMotionSpring` dans `NavigationDestinations.tsx` :

- `FastSpatial` anime une progression normalisée de 0 à 1 ; `scaleX` applique cette progression à la largeur maximale de l'indicateur (56 px en compact/rail, 48 px dans la barre paysage).
- `DefaultEffects` anime l'alpha de l'indicateur et la progression des couleurs d'icône et de libellé via `color-mix` en sRGB.
- Le wrapper de l'indicateur reste stable à 56 × 32 px (48 × 40 px pour l'adaptation paysage) afin que la cible du ripple ne change pas pendant l'animation.
- Le changement de route met à jour la cible React réelle. Le hook reprend la position et la vitesse conservées dans son état courant au lieu de repartir de zéro ; la continuité est aussi couverte par le solveur analytique.
- `prefers-reduced-motion` rejoint directement la cible, sans transition CSS résiduelle.

Les courbes CSS `linear()` échantillonnées précédemment sont supprimées. Les scénarios Playwright interagissent maintenant avec les vrais liens Next.js en NavigationBar et NavigationRail, vérifient les progressions spatiale/effets, interrompent une sélection avant son terme et contrôlent le mode réduit. Les captures de l'état intermédiaire sont conditionnées par `PLAYWRIGHT_DIAGNOSTICS=true` ; elles ne sont donc pas produites à chaque build.

**Limites explicites :** la progression des couleurs est une interpolation CSS sRGB et le port Web reste une adaptation de Compose, pas l'exécution du moteur Compose. La CI/Preview de la PR #436 a réussi et la PR est fusionnée ; son artefact diagnostique n'a toutefois pas été inspecté visuellement. Les statuts NavigationBar/NavigationRail restent non audités ; TextField utilise maintenant le hook partagé mais attend une revue visuelle, et la trajectoire complète du ripple n'est pas encore prouvée.

La barre paysage à hauteur compacte (48 × 40 px, libellé horizontal) est une adaptation Web Namesia, distincte de la variante verticale AndroidX. Elle reste auditée séparément.

Cette documentation décrit les sources et l'adaptation ; elle ne vaut pas validation visuelle. Les fiches NavigationBar et NavigationRail restent non auditées, et la fondation reste partielle tant que les captures du nouvel état animé et la matrice des états/thèmes/viewports n'ont pas été examinées.


## Revue du nouvel artefact — 29 novembre 2026

Preview [#46246030261](https://github.com/Nabouna32/Namesia/actions/runs/46246030261) réussie sur le HEAD eb3eeb4a9b96ca052ef088973c1cb54f9b1aca3f ; Playwright 14/14 sans retry. Artefact [15303714303](https://github.com/Nabouna32/Namesia/actions/runs/46246030261/artifacts/15303714303) inspecté :

- Les captures pressées NavigationBar (92 × 64 px) et NavigationRail (80 × 56 px) montrent les couches ripple dans leur cible.
- La capture paysage compacte 768 × 420 px montre l'indicateur 48 × 40 px ; le lien catalogue était partiellement recouvert par la barre, défaut suivi dans ADAPTIVE-LAYOUT.md.
- Les captures sont statiques : elles ne démontrent pas la vitesse, le relâchement ni l'interruption des springs. Le nouveau HEAD doit fournir une nouvelle Preview après correction du recouvrement.

La fondation reste partielle. Ne pas déclarer le ripple ou le mouvement conforme sur la seule présence d'une capture pressée ou d'une courbe CSS.


## Validation CI/Preview après correctif — 29 novembre 2026

Sur le SHA eb9bc9fc37a8447b617101faf54ce9ea07471652 :

- Vérifications CI : 258/258 tests réussis, audit, typage et build réussis.
- Sécurité des workflows : réussie.
- Preview [#46246540713](https://github.com/Nabouna32/Namesia/actions/runs/46246540713) : réussie, Playwright 14/14 sans retry ; déploiement production ignoré.
- Artefact [15303988113](https://github.com/Nabouna32/Namesia/actions/runs/46246540713/artifacts/15303988113) téléchargé et inspecté. Les captures ripple NavigationBar/NavigationRail montrent la couche dans sa cible ; la capture paysage confirme le lien catalogue non recouvert après correction.
- Le test de focus confirme une couche d'état non transparente et le test reduced motion confirme des durées ramenées à 0,01 ms.

Ces validations prouvent les états CSS et le parcours, pas la trajectoire temporelle complète du ripple ni l'équivalence du spring lors d'interruptions rapides. La fondation Mouvement/ripple reste partielle jusqu'à une inspection vidéo ou une séquence de captures temporelles et une matrice complète des états.


## Revue de l'artefact du HEAD b0400a8 — 29 novembre 2026

Preview [#46253547434](https://github.com/Nabouna32/Namesia/actions/runs/46253547434) réussie sur le SHA `b0400a8a10a360c82a223a06505fe23263720e7d`, avec Playwright terminé sans échec. Artefact [15307251373](https://github.com/Nabouna32/Namesia/actions/runs/46253547434/artifacts/15307251373) téléchargé et inspecté.

- La NavigationBar compacte affiche l'indicateur sélectionné dans sa cible et conserve les quatre destinations lisibles sur mobile.
- La NavigationRail à 1280 × 900 px conserve son indicateur dans la destination Comparer ; la capture pressée montre le ripple contenu dans l'indicateur.
- À 768 × 420 px, la NavigationBar paysage compacte affiche l'indicateur 48 × 40 px et laisse le lien de tendances visible au-dessus de la barre.
- Les captures d'accueil, catalogue, fiche, comparateur, favoris et compte ne montrent pas de chevauchement manifeste avec la navigation fixe dans les viewports inspectés.

**Limite de preuve inchangée :** ces captures sont des images statiques. Elles ne démontrent ni la trajectoire complète du ripple, ni son alpha au cours du temps, ni la conservation de la vitesse lors d'une interruption spring. Le scénario Playwright de sélection mesure une transition CSS après mutation de classes dans le shell ; il vérifie la courbe CSS déclarée et sa continuité géométrique, mais ne constitue pas à lui seul une preuve du comportement React réel ni une comparaison physique avec Compose. Il faut donc conserver les statuts NavigationBar/NavigationRail à `non-audité` et Mouvement/ripple à `partiel`.

La suite doit remplacer cette preuve indirecte par des scénarios de parcours réels et une capture temporelle exploitable, puis comparer les états pressé, relâché, interrompu, focus, hover et reduced motion en clair/sombre. Aucun composant n'est déclaré conforme sur ce lot.


## Validation CI/Preview — PR #436 — 1er décembre 2026

Sur le commit `3699107370f1e405b4f02a4786379692d0832b9f` :

- Vérifications [#46600475504](https://github.com/Nabouna32/Namesia/actions/runs/46600475504) : audits de dépendances, **277 tests**, TypeScript et build réussis.
- Preview Cloudflare [#46600475522](https://github.com/Nabouna32/Namesia/actions/runs/46600475522) : construction, contrôle HTTP et Playwright **23/23** réussis. Les deux tests de captures diagnostiques sont ignorés dans ce run normal.
- Le scénario « les ressorts AndroidX animent les destinations réelles et gèrent les interruptions » réussit pour NavigationBar et NavigationRail, avec reduced motion.
- Le passage diagnostique ponctuel [#46600007837](https://github.com/Nabouna32/Namesia/actions/runs/46600007837) a généré l'[artefact 15463541259](https://github.com/Nabouna32/Namesia/actions/runs/46600007837/artifacts/15463541259), 214 fichiers. Il provient du même code applicatif, avant la correction d'une assertion de sérialisation couleur ; le scénario de ressort y avait réussi. Les images ne sont pas déclarées inspectées visuellement.
- Le label `diagnostic-playwright` a été retiré après ce run : les captures restent ponctuelles.

La CI et la Preview ne suffisent pas à déclarer les composants conformes. NavigationBar/NavigationRail restent non audités ; la revue visuelle du mouvement TextField a été réalisée sur l'artefact #15477633578 et le placement Filled corrigé y est confirmé. La trajectoire complète du ripple reste à traiter.


## Validation du mouvement TextField — PR #437 — 1er décembre 2026

Sur le SHA `b210a454bda5b723f825c9c182b2828d45d03a49` :

- CI [#46629618705](https://github.com/Nabouna32/Namesia/actions/runs/46629618705) : 277/277 tests, audits production et complets, vérification des sources AndroidX, TypeScript et build réussis.
- Preview [#46629618711](https://github.com/Nabouna32/Namesia/actions/runs/46629618711) : 23 tests Playwright réussis.
- Diagnostic [#46630082409](https://github.com/Nabouna32/Namesia/actions/runs/46630082409) : 25/25 Playwright réussis ; artefact [15477633578](https://github.com/Nabouna32/Namesia/actions/runs/46630082409/artifacts/15477633578) extrait et cinq captures TextField examinées.
- La comparaison avec `TextFieldImpl.kt` a corrigé le placement du texte Filled : padding supérieur lié à la hauteur interpolée du label, padding inférieur complémentaire. Les assertions Playwright vérifient la relation pendant le ressort et à sa cible.
- Le label `diagnostic-playwright` a été retiré après cette exécution ; les captures ne sont pas activées sur les builds ordinaires.

La revue valide ce périmètre de placement, pas l'intégralité du composant. NavigationBar/NavigationRail restent non audités, TextField reste partiel et la trajectoire complète du ripple demeure à vérifier.


## Cycle de vie des ripples simultanés — PR #438 — 1er décembre 2026

La révision AndroidX épinglée `919e948eaa351c590e7e6fc89d4014fad7a6e78c` termine tous les ripples existants lors de l'ajout d'une nouvelle pression : `CommonRipple.addRipple()` appelle `finish()` sur chaque animation avant d'insérer la nouvelle. `RippleAnimation.finish()` laisse une onde en expansion atteindre son rayon final, puis la fait disparaître ; une onde déjà étendue passe directement au fondu sortant.

Le port Namesia termine maintenant toutes les ondes existantes dans `startRipple()`, sans les supprimer brutalement : les ondes en expansion finissent leur rayon avant le fondu, les ondes étendues passent en phase `releasing`. La garde `isPrimary` est retirée pour accepter les pressions de pointeurs secondaires, comme les multiples `PressInteraction.Press` AndroidX. Les identifiants de pointeur restent indépendants afin que le relâchement d'un doigt ne relâche pas les autres.

Le nouveau scénario Playwright presse une FilterChip avec deux pointeurs, vérifie que le premier ripple est terminé et supprimé tandis que le second reste actif, puis relâche chaque pointeur séparément. Les captures diagnostiques sont conditionnées au label `diagnostic-playwright` et ne sont pas activées sur les builds ordinaires.


Validation sur le SHA `69305bd447040354851d9900f8ab96a99c9f0ce8` :

- CI [#46632687586](https://github.com/Nabouna32/Namesia/actions/runs/46632687586) : **277/277 tests**, audits production et complets, vérification AndroidX, TypeScript et build réussis.
- Preview [#46632687530](https://github.com/Nabouna32/Namesia/actions/runs/46632687530) : build Cloudflare, contrôle HTTP et **26/26 Playwright** réussis ; URL https://pr-438-namesia.nabouna.workers.dev.
- Artefact diagnostique [15480231051](https://github.com/Nabouna32/Namesia/actions/runs/46632687530/artifacts/15480231051) téléchargé et extrait (213 fichiers). Les trois captures `ripple-simultaneous-start.png`, `ripple-previous-releasing.png` et `ripple-previous-removed.png` ont été examinées : la nouvelle onde reste active après la fin de l'ancienne. Les captures unitaires existantes `filter-chip-ripple-expanding.png` et `filter-chip-ripple-early-release.png` confirment les phases d'expansion et de relâchement.
- Le label `diagnostic-playwright` a été retiré après cette exécution ponctuelle.

Limite de preuve : les images restent des instantanés ; le scénario E2E confirme les phases et l'indépendance des pointeurs, mais la trajectoire temporelle complète, la courbe d'alpha et l'équivalence physique avec Compose ne sont pas démontrées. La fondation Mouvement/ripple reste `partiel`.


## Mesure temporelle du ripple dans le navigateur — PR [#449](https://github.com/Nabouna32/Namesia/pull/449) — 2 décembre 2026

Le scénario Playwright ajouté dans `tests/e2e/material3-interactions.spec.mjs` suspend les animations CSS à des instants déterminés et mesure les géométries et l'opacité calculées, plutôt que de déduire leur fidélité de captures isolées.

Il vérifie :
- le contrat des animations CSS : centre 225 ms linéaire, rayon 225 ms avec `FastOutSlowIn` (cubic-bezier(0.4, 0, 0.2, 1)) et apparition 75 ms linéaire ;
- la progression du centre depuis le point de pression vers le centre de la surface à 30 ms, ainsi que l'expansion du rayon ;
- l'alpha proportionnel pendant l'apparition et le passage immédiat à l'alpha pressé lors d'un relâchement précoce ;
- la fin de l'expansion au rayon cible, le centrage, puis la disparition linéaire de 150 ms ;
- le clipping de la FilterChip bornée par sa propre couche.

Cette preuve contrôle les paramètres et des instants représentatifs du port navigateur. Elle ne démontre pas une équivalence physique image par image avec Compose ni la conformité de chaque composant qui utilise le moteur partagé. Le statut global reste `partiel` jusqu'à la validation CI sur le SHA exact, à la revue visuelle de la Preview et aux audits distincts des adaptations bornées/non bornées, des interruptions et des autres états.


### Correction du scénario de mesure — 2026-12-02 08:58:26 (Europe/Paris)

La première exécution CI a révélé que le test cherchait des noms d'animations non prévisibles après transformation CSS Modules. Le test a été corrigé pour récupérer les animations directement sur les éléments concernés (onde, cercle, remplissage), puis vérifier leurs durées et courbes dans cet ordre. Il ne dépend plus des noms internes générés par CSS Modules. La PR #449 est maintenant fusionnée au commit `11ba8809be4776772f37fb378424d284157b284b` ; la CI post-fusion [#46858926630](https://github.com/Nabouna32/Namesia/actions/runs/46858926630) et le déploiement Cloudflare [#46858926639](https://github.com/Nabouna32/Namesia/actions/runs/46858926639) ont réussi. Le scénario Playwright temporel a validé 23/23 sur le SHA de PR. Le statut global reste `partiel` : les mesures couvrent des instants représentatifs, pas une équivalence physique image par image.


## Couleur des interactions de navigation — PR #504 — 2 décembre 2026

La source AndroidX `NavigationBar`/`NavigationRail` place les items dans un `Surface` dont la couleur de contenu par défaut est `contentColorFor(containerColor)`. Pour les conteneurs surface/surfaceContainer par défaut, ce rôle est `onSurface`. Les items appellent `ripple(focusRingShape = ...)` sans couleur explicite ; `ripple()` utilise alors `LocalContentColor`. La couleur des ripples et des couches hover/focus est donc `onSurface`, que l'item soit sélectionné ou non.

Le port Namesia utilisait auparavant `onSurfaceVariant` pour les destinations inactives et `onSecondaryContainer` pour les actives. La PR #504 corrige cette divergence dans `app/globals.css` : le ripple, hover et focus héritent maintenant de `onSurface`, tandis que les couleurs d'icône et de libellé sélectionnés restent `onSecondaryContainer` et `secondary`. Les contrats statiques couvrent la couleur effective ; un scénario E2E est ajouté pour les deux thèmes, les deux layouts, le hover et le focus clavier, mais il n'a pas été exécuté sur cette révision car l'installation Chromium du diagnostic facultatif a dépassé le délai raisonnable.

Le build Preview et ses contrôles HTTP ont réussi. L'installation Chromium du diagnostic Playwright ponctuel a dépassé le délai raisonnable ; les captures n'ont pas été générées ni inspectées. La fondation Mouvement/ripple reste `partiel`, sans promotion de statut sur la seule base des assertions de code.
