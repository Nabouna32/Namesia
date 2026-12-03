# Audit Material 3 — TopAppBar

- **Statut :** partiel
- **Version :** 1.2
- **Mis à jour le :** 2026-12-03 09:40:00 (Europe/Paris)
- **Référentiel :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX épinglées

- [`AppBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/AppBar.kt)
- [`AppBarSmallTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/AppBarSmallTokens.kt)

## Contrat AndroidX vérifié

Namesia reprend la variante small :

| Point | AndroidX 1.5.0 |
|---|---|
| Hauteur | `AppBarSmallTokens.ContainerHeight = 64 dp` |
| Typographie | titre `TitleLarge`, sous-titre `LabelMedium` |
| Surface / couleurs | `Surface`, titre `OnSurface`, sous-titre `OnSurfaceVariant` |
| Insets par défaut | `WindowInsets.systemBarsForVisualComponents`, côtés horizontal + haut |
| Slots | navigation icon, titre, actions ; scroll behavior optionnel |
| Comportement | la couleur de surface peut évoluer avec un scroll behavior ; sans behavior, pas d'état scrollé |

La hauteur de 64 dp ne comprend pas les insets système : AndroidX les consomme séparément. Comme le viewport Web utilise `viewport-fit=cover`, le port doit ajouter les safe areas haut, gauche et droite au shell, en conservant les 64 px de barre hors insets, séparateur inférieur compris.

## Implémentation Namesia

- `components/material3/TopAppBar.tsx` compose une marque cliquable, une signature éditoriale et l'action « Mon compte ».
- `app/globals.css` fixe le conteneur sticky à 64 px de contenu, surface M3, séparateur inférieur `outline-variant`, largeur de contenu 1240 px maximum et espacements responsive.
- Le logo est une adaptation de marque Namesia, pas l'icône de navigation AndroidX. La signature est le sous-titre et utilise `LabelMedium`. Le bouton textuel de compte est une action de shell explicite, pas un slot `IconButton` AndroidX.
- Les safe areas haut et horizontales sont consommées par le header ; le lien d'évitement est également décalé sous l'encoche. Le contenu intérieur garde 64 px de hauteur utile.
- Le composant reste sticky sans scroll behavior ni transition de couleur. C'est un choix explicite du shell Web, pas une implémentation du comportement de scroll AndroidX.
- Le trait inférieur est un séparateur du shell Web, pas une bordure intrinsèque du composable AndroidX.

## Contrôles existants

- `tests/design-contract.test.mjs` — hauteur, surface, séparateur, LabelMedium, safe areas et viewport-fit.
- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/public-pages.spec.mjs` — libellé et cible tactile de l'action compte sur les viewports testés ; opt-in.

## Matrice et écarts restants

| Point | AndroidX | Namesia | Écart / justification |
|---|---|---|---|
| Variante | SmallTopAppBar | barre de shell small | correspondance de hauteur |
| Anatomie | navigation icon, titre, actions | logo-lien, signature, bouton compte | composition de marque Namesia explicite |
| Hauteur | 64 dp + insets séparés | 64 px utiles + safe areas système | port Web documenté |
| Typographie | TitleLarge / LabelMedium | logo / LabelMedium | le logo remplace le titre textuel |
| Couleurs | Surface / OnSurface / OnSurfaceVariant | mêmes rôles | séparateur outline-variant propre au shell |
| Scroll | behavior optionnel, surface scrollée | sticky sans transition | comportement simplifié assumé |
| Accessibilité | slots Compose | header HTML, lien de marque nommé, bouton compte | navigation clavier et cible 48 px testées ; annonces non applicables |
| Responsive | largeur libre | 320–1280 px, slogan masqué sous 600 px | composition éditoriale Namesia |
| Insets | système haut + horizontal | env(safe-area-inset-*) | captures sur appareil avec encoche à confirmer |

## Preuves et conclusion

Les contrats statiques et le parcours E2E existant couvrent les dimensions et le libellé, mais aucune capture actuelle avec safe area non nulle n'a été inspectée. Une Preview dans un navigateur desktop ne valide pas à elle seule le comportement iOS plein écran.

- **SHA visuellement audité :** non renseigné
- **CI / Preview :** à compléter sur le SHA de livraison
- **Captures inspectées :** aucune capture avec safe area non nulle

Le statut reste `partiel`. La conformité exige une capture actuelle sur un appareil ou simulateur iOS en mode standalone avec encoche, en clair et sombre, ainsi qu'une revue des viewports compact/medium/expanded.

**Action suivante :** vérifier la barre et le lien d'évitement avec des safe areas non nulles sur iOS standalone, puis inspecter les captures clair/sombre et la navigation clavier.
