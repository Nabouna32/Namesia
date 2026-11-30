# Audit Material 3 — Card

- **Statut :** partiel
- **Version :** 1.16
- **Mis à jour le :** 2026-11-30 15:19:42 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `card`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`Card.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Card.kt) — API des variantes, couleurs par défaut, contenu et élévation par interaction.
- [`Surface.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Surface.kt) — clipping, bordure, arrière-plan, ombre, cible interactive, sémantique et indication de pression.
- [`ElevatedCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevatedCardTokens.kt)
- [`FilledCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledCardTokens.kt)
- [`OutlinedCardTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedCardTokens.kt)
- [`ElevationTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt)
- [`Ripple.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Ripple.kt) — configuration par défaut du ripple et des couches d'état focus, hover et drag.
- [`RippleNodeConfiguration.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3-ripple/src/commonMain/kotlin/androidx/compose/material3/ripple/RippleNodeConfiguration.kt) — contrats des indications d'interaction.

Toutes les sources sont épinglées au même commit AndroidX. Les tokens sont distingués des comportements de `Card.kt` et `Surface.kt` : une valeur isolée ne suffit pas à décrire l'état réellement rendu.

## 2. Contrat AndroidX relevé

### Anatomie et sémantique

- Les trois variantes sont `Card` (Filled), `ElevatedCard` et `OutlinedCard`.
- Le contenu est exposé dans un `ColumnScope` : le composant fournit donc une composition verticale, sans imposer que chaque enfant soit lui-même un bloc.
- Les variantes statiques utilisent `Surface` sans gestion d'entrée.
- Les variantes cliquables utilisent `Surface(onClick)`, activée par défaut. AndroidX conserve la sémantique d'action et le ripple ; aucun rôle n'est imposé par défaut.
- La surface AndroidX applique la forme à l'arrière-plan, à la bordure, à l'ombre et au clipping des enfants.
- La surface cliquable réserve la taille minimale du composant interactif. Cette cible ne doit pas être confondue avec la géométrie visible de la carte.

### Forme et couleurs

| Variante | Conteneur au repos | Contenu | Forme | Bordure |
|---|---|---|---|---|
| Filled | `surfaceContainerHighest` | `onSurface` | `CornerMedium` | Aucune |
| Elevated | `surfaceContainerLow` | `onSurface` | `CornerMedium` | Aucune |
| Outlined | `surface` | `onSurface` | `CornerMedium` | `outlineVariant`, 1 dp |

Les couleurs désactivées sont également distinctes dans AndroidX : Filled compose `surfaceVariant` à 38 % sur son conteneur ; Elevated compose `surface` à 38 % sur `surface` ; Outlined conserve `surface` et réduit le contenu à l'alpha désactivé. Outlined remplace aussi son contour par `outline` à 12 %, composé sur `surfaceContainerLow` (la couleur du conteneur ElevatedCard utilisée par AndroidX). Le port Namesia n'expose actuellement aucun état désactivé pour une carte navigable.

### Élévation par état

Les niveaux AndroidX de cette révision sont : niveau 0 = 0 dp, niveau 1 = 1 dp, niveau 2 = 3 dp, niveau 3 = 6 dp et niveau 4 = 8 dp.

| Variante | Repos | Pression | Focus | Survol | Déplacement | Désactivé |
|---|---:|---:|---:|---:|---:|---:|
| Filled | 0 | 0 | 0 | 1 | 3 | 0 |
| Elevated | 1 | 1 | 1 | 2 | 4 | 1 |
| Outlined | 0 | 0 | 0 | 0 | 3 | 0 |

Les élévations sont animées selon l'interaction la plus récente. La pression déclenche en outre l'indication ripple ; le déplacement n'est pas assimilable au survol. **Nuance de source importante :** `OutlinedCardTokens.HoverContainerElevation` vaut le niveau 1, mais `CardDefaults.outlinedCardElevation()` définit `hoveredElevation = defaultElevation`, qui vaut `OutlinedCardTokens.ContainerElevation` (niveau 0). Le comportement effectif de l'API est donc zéro au survol ; le token isolé ne doit pas être copié.

## 3. Implémentation Namesia observée

Fichiers examinés :

- `components/material3/Card.tsx`
- `components/material3/Card.module.css`
- `components/material3/useRipple.tsx`
- `components/material3/Ripple.module.css`

Le composant expose les trois variantes et deux contrats explicites :

- carte statique : `as="div" | "section" | "header"`, `interactive={false}` ;
- carte navigable : `href`, `interactive={true}`, rendue comme une vraie ancre Next.js.

Le recours à une ancre pour une destination Web est une adaptation sémantique appropriée : il ne faut pas transformer une destination en bouton d'action. Le port n'expose ni carte sélectionnable, ni carte navigable désactivée.

| Point | AndroidX | Namesia observé | État |
|---|---|---|---|
| Variantes | Filled, Elevated, Outlined | Les trois variantes | Correspondance d'API |
| Forme | CornerMedium | Token `corner-medium` | Correspondance déclarée, visuel à inspecter |
| Couleurs de repos | Tokens propres à chaque variante | Rôles de surface correspondants | Correspondance déclarée |
| Contour Outlined | outlineVariant, 1 dp | outlineVariant, 1 px CSS | Correspondance déclarée |
| Élévation | Niveaux effectifs définis par les fabriques CardDefaults | Ombres CSS au repos/survol ; Outlined ne gagne plus d'ombre au survol | Partiel ; niveaux Filled/Elevated et transitions à mesurer |
| Ripple | Pression, bornage selon la surface | Hook partagé, carte bornée | Interaction testée, comparaison visuelle incomplète |
| Focus | Ripple par défaut activant l'indication focus (couche d'opacité dans la configuration par défaut) | Règles `:focus-visible` par variante, basées sur le token focus ; aucun contour navigateur supplémentaire | Capture `elevated-card-focus-visible.png` inspectée sur l'artefact `15282912921` : couche d'opacité visible, contour Chromium absent. Playwright vérifie aussi `outline-style: none` et la différence de couleur au focus |
| Déplacement | Élévation dédiée, niveau 3 ou 4 | Aucun état de déplacement | Non implémenté ; pertinence Web à justifier |
| Clipping | `Surface` applique `clip(shape)` aux enfants | `overflow: hidden` sur la surface partagée | Correction intégrée ; CI et preuve visuelle à confirmer |
| Cible interactive | Taille minimale réservée par `Surface(onClick)` | Taille dépendante du contenu ; aucune garantie locale de 48 px | À vérifier sur les usages |
| Contenu | `ColumnScope` | Flux défini par les enfants et styles métier | Adaptation non formalisée |

### Écarts importants à ne pas masquer

1. **Clipping :** la règle `overflow: hidden` a été ajoutée au composant partagé pour reproduire le clipping de `Surface`. Les compositions qui pourraient dépendre d'un débordement restent à inspecter visuellement.
2. **Focus clavier :** les trois variantes ont une couche `:focus-visible` basée sur le token d'opacité focus. La revue de `15282887742` a révélé un contour bleu natif Chromium en plus de cette couche, absent du comportement AndroidX par défaut. Le composant supprime maintenant ce contour navigateur (`outline: none`) tout en conservant la couche d'opacité. La nouvelle capture `elevated-card-focus-visible.png` de `15282912921` confirme visuellement l'absence du contour et la présence de l'état focus ; le contrat Playwright vérifie également `outline-style: none` et le changement de couleur.
3. **Cible tactile :** la carte navigable n'impose pas de minimum de 48 px. Les usages actuels sont généralement plus grands, mais cette propriété doit être vérifiée sur les compositions les plus compactes.
4. **Élévation :** le survol Outlined ne doit pas ajouter d'ombre selon `CardDefaults.outlinedCardElevation()` ; la règle CSS et les contrôles correspondants ont été corrigés. Les niveaux Filled/Elevated et leurs transitions restent à comparer en clair et sombre.
5. **Composition verticale :** AndroidX fournit un `ColumnScope`, tandis que Namesia laisse l'organisation aux compositions métier. Cette liberté peut être conservée si elle est explicitement assumée et si les compositions reproduisent la hiérarchie attendue ; elle ne doit pas être confondue avec une équivalence automatique.

Ne pas ajouter une API ou un état inutilisé uniquement pour recopier toute l'API AndroidX. En revanche, les comportements applicables au lien Web et à la surface statique doivent être fidèles.

## 4. Composition des surfaces dans Namesia

### Hiérarchie de référence

Le schéma Fidelity actuel donne la même tonalité aux rôles `background` et `surface` en clair comme en sombre. C'est le mapping AndroidX attendu, pas un défaut du générateur. `OutlinedCard` utilise `surface` et `outline-variant` : son remplissage peut donc être identique au fond de page. La réponse correcte n'est pas d'ajouter une couleur de fond ou une variante Namesia, mais de choisir la variante AndroidX correspondant à l'emphase du contenu.

| Variante | Rôle de surface | Élévation au repos | Usage retenu |
|---|---|---:|---|
| `filled` | `surface-container-highest` | 0 dp | Classements, synthèse de popularité et états vides de recherche/favoris ; séparation tonale sans contour |
| `elevated` | `surface-container-low` | 1 dp | Cartes de prénoms navigables, suggestions liées et héros de fiche |
| `outlined` | `surface` + `outline-variant` 1 dp | 0 dp | Groupes de filtres, comparateur, Compte, accès/publication Admin, notes de prudence et associations symboliques |

### Composition appliquée

- `NameSearch` conserve son `OutlinedCard` de filtres et ses `ElevatedCard` de résultats. L'état sans résultat utilise un `FilledCard` séparé du bloc de suggestions ; aucune carte ne contient les cartes de suggestion.
- `FavoritesList` conserve ses cartes navigables élevées ; les états non connecté, vide et erreur utilisent `FilledCard`.
- `Tendances` utilise `FilledCard` pour les entrées de classement, interactives ou statiques. Le survol suit l'élévation AndroidX de FilledCard.
- `NamePopularityCard` utilise `FilledCard` pour sa synthèse.
- La fiche conserve `OutlinedCard` pour la note et les associations symboliques. Ces dernières gardent uniquement leur teinte Rainbow documentée ; `Card` porte désormais la forme, le clipping et la structure.
- `profile-discovery` est une section HTML native autour de `RelatedNames`, sans carte englobante ni imbrication.
- L'accès Admin et la publication utilisent `OutlinedCard`, l'aperçu utilise `FilledCard`, et le contenu d'administration reste dans le flux HTML natif.

Le fond de page et les surfaces M3 ne sont jamais recolorés localement pour corriger une hiérarchie. Une carte ne doit jamais en contenir une autre ; utiliser `section`, `ListItem`, des séparateurs et l'espacement du flux.

### Vérification visuelle

La route `/test-fixtures/material3/card` est réservée aux builds de pull request par `MATERIAL3_TEST_FIXTURES`. Elle présente les trois variantes avec leurs libellés, sur le même fond, et produit des captures clair/sombre. `tests/e2e/material3-interactions.spec.mjs` vérifie les rôles de surface, le contour, l'élévation et les changements de schéma ; les captures de Preview restent à inspecter avant toute conclusion de conformité visuelle.

## 5. Contrôles et preuves disponibles

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs` — ripple, focus clavier de l'ElevatedCard et survol de l'OutlinedCard sans élévation.
- Sur le HEAD `c548f4e16ae2457217bdd34fb0d0fc27de95ccf6`, CI [#46189337267](https://github.com/Nabouna32/Namesia/actions/runs/46189337267) et sécurité [#46189337269](https://github.com/Nabouna32/Namesia/actions/runs/46189337269) réussies ; la Preview [#46189337331](https://github.com/Nabouna32/Namesia/actions/runs/46189337331) avait révélé deux défauts Playwright.
- Sur le HEAD `ff2b8ee2954f04d0515a54c19b9512694040f8fe`, CI [#46190288002](https://github.com/Nabouna32/Namesia/actions/runs/46190288002) et sécurité [#46190288000](https://github.com/Nabouna32/Namesia/actions/runs/46190288000) réussies ; Preview [#46190288074](https://github.com/Nabouna32/Namesia/actions/runs/46190288074) : 7 scénarios sur 8, dont le contrôle Outlined corrigé.
- Sur le HEAD `9c534bdec90a6a50b38a73dd4656186730d8c0f8`, CI [#46190629654](https://github.com/Nabouna32/Namesia/actions/runs/46190629654) et sécurité [#46190629782](https://github.com/Nabouna32/Namesia/actions/runs/46190629782) réussies. Preview [#46190629724](https://github.com/Nabouna32/Namesia/actions/runs/46190629724) : 7 scénarios sur 8 ; le test Outlined et les autres parcours passent. L'unique échec est une assertion trop stricte : le token runtime vaut `0px`, mais CSS Text 3 impose historiquement à `getComputedStyle().letterSpacing` de sérialiser un zéro sous `normal`. Ce n'est pas un défaut du composant Card.
- Correctif de test dans la présente mise à jour : le scénario exige le token runtime `0px` et attend la valeur CSSOM `normal`, conformément à [CSS Text 3](https://drafts.csswg.org/css-text-3/#letter-spacing-property). Le contrat statique continue de vérifier que la règle du titre consomme bien le token.
- Validation sur le HEAD `9073065bddf4d0b7e1b4dfb9e3fa2f3fa88e9840` : CI [#46190887026](https://github.com/Nabouna32/Namesia/actions/runs/46190887026), sécurité [#46190886965](https://github.com/Nabouna32/Namesia/actions/runs/46190886965) et Preview [#46190887000](https://github.com/Nabouna32/Namesia/actions/runs/46190887000) toutes réussies. Playwright passe les 8 scénarios sans retry : ripple, focus, Outlined hover, hiérarchie typographique et parcours publics. La Preview est disponible sur https://pr-420-namesia.nabouna.workers.dev.
- Artefact diagnostique [#15281585880](https://github.com/Nabouna32/Namesia/actions/runs/46190887000/artifacts/15281585880) : 174 fichiers. Les captures sont produites mais restent à inspecter visuellement ; cette étape n'est pas considérée comme validée.
- Sur le HEAD `7f029ceaff3c6a35e20e4d8ed0d029dca9d337e6`, CI [#46194646688](https://github.com/Nabouna32/Namesia/actions/runs/46194646688) : **256/256 tests**, type-check et build réussis ; sécurité [#46194646900](https://github.com/Nabouna32/Namesia/actions/runs/46194646900) réussie ; Preview [#46194646765](https://github.com/Nabouna32/Namesia/actions/runs/46194646765) réussie avec **9/9 scénarios Playwright sans retry**. Artefact [#15282912921](https://github.com/Nabouna32/Namesia/actions/runs/46194646765/artifacts/15282912921), 175 captures. La revue visuelle confirme le focus ElevatedCard sans contour navigateur et l'OutlinedCard sans élévation au survol ; les vérifications de cible 48 px et de toutes les variantes restent à faire.
- Artefact diagnostique [#15281332168](https://github.com/Nabouna32/Namesia/actions/runs/46190629724/artifacts/15281332168) : 179 fichiers. Les captures n'ont pas encore fait l'objet d'une inspection visuelle manuelle.

Les scénarios de diagnostic produisent notamment `elevated-card-focus-visible.png` et `outlined-card-hover.png`. L'artefact `15282612584` puis sa nouvelle génération `15282887742` ont été extraits localement et les 175 captures ont été parcourues en planches-contact ; les captures d'interaction et plusieurs viewports ont aussi été examinés en pleine résolution. Cette revue a confirmé l'élévation nulle de l'OutlinedCard au survol et la couche de focus Checkbox sans anneau alternatif, mais a révélé le contour navigateur supplémentaire sur ElevatedCard. Le correctif est validé visuellement sur `15282912921` et par la Preview du HEAD `7f029ce`. Le statut global reste partiel pour les autres dimensions non vérifiées.

## 6. Vérifications restantes

1. Poursuivre la comparaison des trois variantes sur la matrice thèmes clair/sombre et viewports compact/medium/expanded ; les captures `elevated-card-focus-visible.png` et `outlined-card-hover.png` ont déjà été inspectées sur `15282912921`.
2. Mesurer les cibles des cartes navigables les plus compactes et décider si une adaptation 48 px est nécessaire sans agrandir abusivement les surfaces.
3. Comparer les trois variantes en clair/sombre, au repos, au survol et au focus, sur compact, medium et expanded.
4. Capturer les états pertinents : pression/ripple, focus clavier et contenu débordant ; inspecter les captures, pas seulement les archiver.
5. Comparer les ombres et transitions aux niveaux d'élévation épinglés.
6. Documenter les éventuelles adaptations Web restantes avec leur justification et leurs limites.

Le statut reste `partiel`. Il ne pourra évoluer qu'après correction des écarts applicables, tests ciblés, inspection visuelle des captures et inscription du SHA exact des preuves.


## 7. Revue visuelle complémentaire — Preview du 28 novembre 2026

Artefact [15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543), produit sur le HEAD `aabf5e9bdd175d1a36e8ec63cecac9e30db4b318` :

- `elevated-card-focus-visible.png` : la couche de focus reste visible sans contour natif Chromium supplémentaire.
- `outlined-card-hover.png` : le fond réagit au survol, sans ombre ; cela correspond à l'élévation effective nulle de `outlinedCardElevation()`.
- `elevated-card-prenom-ripple-pressed.png` : l'onde bornée est visible dans la surface de la carte. Cette capture confirme la présence de l'indication, pas encore sa trajectoire et ses timings exacts face à AndroidX.
- `fiche-alice-mobile-bas-de-page.png` : le lien de retour reste lisible et séparé du pied de page ; la navigation fixe ne masque pas le texte du pied de page dans le viewport observé.
- `fiche-alice-mobile-clair.png` : la navigation fixe apparaît à sa position de viewport dans la capture pleine page. Ce placement est un effet de la capture Playwright, pas un élément inséré au milieu du document.

Un contrôle Playwright supplémentaire vérifie maintenant les deux dimensions des cartes navigables sur le catalogue, les tendances et les suggestions de fiche à 320 et 390 px. La matrice des captures d'accueil et de fiche est aussi étendue à 320 px, avec viewport premier écran et bas de page. La validation CI/Preview reste à obtenir sur le nouveau SHA.

