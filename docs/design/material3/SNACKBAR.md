# Audit Material 3 — Snackbar

- **Statut :** partiel
- **Version :** 1.5
- **Mis à jour le :** 2026-12-03 09:16:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`Snackbar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Snackbar.kt)
- [`SnackbarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SnackbarTokens.kt)
- [`ElevationTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevationTokens.kt)
- [`ComposeMaterial3Flags.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ComposeMaterial3Flags.kt)

## Contrat AndroidX vérifié

La primitive AndroidX est uniquement visuelle : l'hôte et le cycle de vie relèvent de `SnackbarHostState` / `SnackbarHost`. Son API expose `action`, `dismissAction` et `actionOnNewLine`.

| Point | Valeur AndroidX 1.5.0 |
|---|---|
| Conteneur par défaut | `InverseSurface`, contenu `InverseOnSurface` |
| Action / fermeture | `InversePrimary` / `InverseOnSurface` |
| Typographie | `BodyMedium` pour le message, `LabelLarge` pour l'action |
| Forme / élévation | `CornerExtraSmall` (4 dp), `Level3` (6 dp) |
| Dimensions | largeur maximale 600 dp ; hauteur minimale 48 dp sur une ligne, 68 dp pour un message sur deux lignes |
| Espacements | début 16 dp ; fin 8 dp sans fermeture, 0 dp avec fermeture ; espacement du texte 8 dp |
| Ligne simple | le drapeau `isSnackbarStylingFixEnabled` vaut `false` par défaut ; le chemin actif utilise `LegacySnackbarVerticalPadding = 6 dp` |
| Action sur une nouvelle ligne | le chemin historique aligne le texte sur une première baseline à 30 dp et conserve 12 dp sous le texte |

Les 14 dp de padding vertical de la nouvelle implémentation ne sont pas la valeur par défaut du commit épinglé : elle n'est activée que lorsque le drapeau expérimental est explicitement passé à `true`. La hauteur de 68 dp concerne un message de deux lignes dans le layout sur une ligne ; ce n'est pas la hauteur totale garantie du layout `actionOnNewLine`.

Une Snackbar qui propose une action ne doit pas expirer automatiquement. La navigation du focus clavier, à elle seule, ne compte pas comme une action. Pour une Snackbar indéfinie, AndroidX recommande une affordance de fermeture supplémentaire.

## Port Namesia et corrections

- `components/material3/Snackbar.tsx` conserve les slots `action`, `dismissAction` et `actionOnNewLine`. Les rôles HTML `status` / `alert` sont l'adaptation d'annonce Web ; l'annonce et le maintien du focus restent à vérifier avec les technologies d'assistance.
- `Snackbar.module.css` utilise désormais 600 px de largeur maximale, 6 px de padding vertical sur une ligne, aucun espacement artificiel entre les slots action/fermeture et supprime le padding final lorsqu'une fermeture est présente.
- Les variantes `success`, `warning`, `info` et `error` sont des extensions sémantiques Namesia explicites ; elles ne sont pas présentées comme des variantes de couleur AndroidX Snackbar.
- `FavoriteButton` ne programme plus de disparition automatique pour les Snackbars avec action (« Se connecter », « Annuler »). Elles disposent d'un bouton de fermeture accessible ; le message sans action signalant la limite garde une durée de 4 secondes.
- Le parcours Favoris place la Snackbar au-dessus de la NavigationBar sur compact et dans la zone de contenu sur medium/expanded. Il n'existe pas d'hôte global partagé ; ne pas en créer un sans audit du cycle de vie, de la file de messages, de l'accessibilité et des ancrages.

## Contrôles

- `tests/design-contract.test.mjs` — dimensions, espacements, classes et correspondance des tokens.
- `tests/favorites-account.test.mjs` — durée des messages et présence de la fermeture.
- `tests/e2e/public-pages.spec.mjs` — ouverture, action et fermeture de la Snackbar sur une fiche publique ; le parcours E2E reste opt-in.

## Matrice et écarts restants

| Point | AndroidX | Namesia | Écart / justification |
|---|---|---|---|
| Anatomie | message, action facultative, fermeture facultative | mêmes slots React | adaptation DOM ; un seul conteneur sémantique |
| Couleurs | inverse-surface / inverse-on-surface / inverse-primary | tokens M3 par défaut, extensions de sévérité explicites | extensions Namesia non standard |
| Géométrie | max 600 dp, min 48 dp, 68 dp pour deux lignes, coins 4 dp | 600 px, 48 px, layout fluide | conversion dp/px Web documentée |
| Action et fermeture | slots adjacents, fermeture optionnelle | slots adjacents, classe de padding final conditionnelle | géométrie ciblée par tests statiques |
| Durée | action = pas d'expiration automatique | action persistante jusqu'à action/fermeture | le message sans action garde 4 s |
| `actionOnNewLine` | alignement de baseline AndroidX | composition flex Web existante | comparaison de baseline et de hauteur encore nécessaire |
| Accessibilité | annonce et focus via l'hôte Compose | `status` / `alert`, fermeture nommée | annonces réelles, focus prolongé et lecteur d'écran non audités |
| Responsive | largeur max 600 dp, contenu adaptatif | 320–1280 px et ancrage métier | captures clair/sombre et tailles medium/expanded à réinspecter |

## Preuves et conclusion

La capture du 29 novembre 2026 sur HEAD `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61` est une preuve historique uniquement : elle montre une Snackbar de connexion sur 320 px, mais ne couvre pas les corrections de cette PR. Elle ne permet pas de déclarer le composant conforme.

- **SHA visuellement audité :** non renseigné
- **CI / Preview du présent changement :** à compléter après validation du SHA exact
- **Captures actuelles inspectées :** aucune

Le statut reste `partiel`. La conformité exige une revue des captures Preview actuelles en clair/sombre, sur compact/medium/expanded, avec message une/deux lignes, action et fermeture ; il faut aussi vérifier le focus prolongé et les annonces avec lecteur d'écran.

**Action suivante :** inspecter les captures de Preview du SHA livré et vérifier le comportement réel de `actionOnNewLine`, les annonces et le focus avec les technologies d'assistance.
