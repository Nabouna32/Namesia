# ADR-0036 — Géométrie et états des boutons AndroidX

- **Statut :** active
- **Version :** 1.5
- **Mis à jour le :** 2026-11-28 18:16:22 (Europe/Paris)
- **Évolution de structure :** le composant est désormais `Button` dans `components/material3/`. Les dimensions et états AndroidX décrits ici restent la référence ; la nomenclature et l'architecture sont définies par ADR-0037.
- **Décision prise le :** 2026-11-24 (heure non consignée)
- **Référence :** Compose Material 3 1.5.0 stable, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`

## Contexte

La primitive `Bouton` partageait bien ses variantes entre les parcours, mais son conteneur visuel occupait toute la cible tactile de 48 px. Son apparence divergeait ainsi du Button AndroidX : la capsule standard mesure 40 dp. La variante Outlined utilisait `outline` et `primary`, alors qu'AndroidX définit `outline-variant` et `on-surface-variant`. TextButton reste `primary` dans l'implémentation AndroidX, malgré un token contradictoire. Enfin, l'état désactivé appliquait une opacité globale de 38 %, ce qui atténuait aussi le conteneur au lieu de séparer les opacités des tokens.

## Challenge

- **Conserver un conteneur de 48 px :** confond la zone tactile Web avec la surface visuelle AndroidX.
- **Réduire le bouton natif à 40 px :** reproduit la capsule, mais perd la cible minimale de 48 px sur les appareils tactiles.
- **Conserver les couleurs locales des variantes :** contredit les tokens OutlinedButton et TextButton.
- **Appliquer `opacity: .38` au bouton entier :** rend le conteneur trop pâle et ne respecte pas les deux opacités distinctes.
- **Ajouter une bibliothèque de boutons :** inutile ; la primitive Namesia couvre déjà les quatre variantes et les usages iconiques.

## Décision

Conserver `Button` et ses quatre variantes M3, avec les correspondances AndroidX suivantes :

- capsule standard de 40 dp dans une cible native de 48 px ; largeur minimale 58 dp ;
- padding horizontal 24 dp pour Button/FilledTonalButton/OutlinedButton et 12 dp pour TextButton ;
- icônes internes Button de 18 dp (`ButtonDefaults.IconSize`), IconButton de 24 dp ;
- OutlinedButton : contour `outline-variant`, contenu `on-surface-variant` ;
- TextButton : contenu `primary`, car `Button.kt` sélectionne explicitement cette couleur dans `defaultTextButtonColors` malgré le token `TextButtonTokens.LabelColor = OnSurfaceVariant` (TODO documenté dans la source) ; Fidelity suit le comportement effectif AndroidX ;
- état désactivé : conteneur `on-surface` à 10 % pour Filled et FilledTonal, contenu `on-surface-variant` à 38 %, contour Outlined à 10 % ;
- forme `full` au repos et `corner-small` à l'état pressé ;
- ripple borné distinct des couches d'état : origine au point de pression et géométrie calculée sur la surface visible de 40 dp (cible tactile 48 dp), rayon initial 30 % de cette surface, rayon final couvrant la diagonale avec 10 dp supplémentaires ; apparition 75 ms, expansion 225 ms (centre linéaire, rayon FastOutSlowIn), disparition 150 ms et opacité pressée 10 % ;
- Filled et FilledTonal passent à l'élévation 1 au survol des pointeurs fins. La traduction CSS de ce niveau est appliquée au pseudo-élément qui dessine la capsule, pas à la cible tactile.

Les boutons iconiques gardent une cible de 48 px et dessinent un conteneur de 40 dp. `useRipple.tsx` centralise uniquement le comportement de l'indication AndroidX pour les composants interactifs ; ce helper ne constitue pas une primitive de présentation supplémentaire.

## Conséquences

- La taille visuelle ne sacrifie plus l'accessibilité tactile.
- Outlined utilise les rôles `outline-variant` et `on-surface-variant` ; TextButton suit la couleur `primary` effectivement appliquée par AndroidX.
- Les états désactivés distinguent le conteneur, le contour et le contenu.
- Les états pressés et survolés reproduisent la forme et l'élévation définies par AndroidX.
- La pression est portée par le ripple à 10 % ; les couches d'état distinctes couvrent hover (8 %), focus (10 %) et drag (16 %). Aucun état `:active` supplémentaire ne doit doubler le ripple ; une surface parente interactive désactive explicitement le ripple de son Checkbox enfant.

## Vérification

Les assertions CI contrôlent les dimensions, les espacements, les couleurs, les opacités, les couches d'état, le point d'origine, les rayons et les durées du ripple, ainsi que la présence des tokens dans la documentation. Les sources sont épinglées dans `docs/MATERIAL-3-VERIFICATION.md`. Une revue visuelle reste nécessaire en clair/sombre et sur mobile, tablette et grand écran.
