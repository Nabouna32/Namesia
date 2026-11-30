# ADR-0043 — Actions de prénom et présentation des catégories de genre

- **Statut :** active
- **Version :** 2.0
- **Mis à jour le :** 2026-11-30 22:43:00 (Europe/Paris)
- **Décision prise le :** 2026-11-24 (heure non consignée)

## Contexte

Les cartes de découverte cumulaient la navigation, l'initiale, le nom, le genre, le favori et parfois la comparaison. Les actions superposées réduisaient la surface utile et déséquilibraient la composition. Les valeurs de genre étaient présentées par quatre tracés SVG maison, sans famille officielle ni équivalence Material 3.

## Challenge

Les pictogrammes féminins et masculins officiels Material Symbols représentent des signes de genre, mais ne couvrent pas les quatre catégories éditoriales de Namesia. Le glyphe `transgender` désigne une identité, pas une catégorie « mixte » de prénoms ; `help` signifie une question, pas une donnée absente. Une bibliothèque tierce ne corrigerait pas cette inadéquation sémantique et ajouterait une dépendance visuelle sans bénéfice réel.

Les libellés visibles avaient été retirés pour compacter les cartes. Ce gain est faible face à l'ambiguïté d'un pictogramme dont la signification doit être mémorisée. Les catégories sont des métadonnées éditoriales du prénom, pas une description de l'identité d'une personne.

Pour les actions, un IconButton AndroidX est une action, pas un lien. Le raccourci de comparaison est une navigation : il doit donc conserver la sémantique d'un lien et utiliser un Button text, tandis que favori et partage sont de vraies actions IconButton/IconToggleButton.

## Décision

- Les cartes du catalogue, de l'accueil, des suggestions, de l'historique, des favoris et les résultats du comparateur n'affichent pas de bouton favori ou de comparaison.
- La fiche du prénom reste l'emplacement des actions contextualisées.
- Les catégories « Féminin », « Masculin », « Mixte » et « Genre non renseigné » sont rendues en texte visible via `GenderLabel`, avec le rôle typographique Material 3 `label-medium`. Aucun pictogramme de genre n'est utilisé.
- Les filtres de genre affichent leur libellé complet dans les FilterChip ; ils ne sont plus icon-only.
- Les SVG métier `GenderIcon` et le registre `lib/gender-icons.ts` sont supprimés. Aucune bibliothèque tierce d'icônes n'est ajoutée.
- La fiche présente un en-tête HTML natif sans Card englobante, badge promotionnel ni monogramme décoratif. Le prénom et l'introduction précèdent un groupe compact d'actions.
- Favori utilise `IconToggleButton`, partage utilise `IconButton` avec le Material Symbol officiel `share`, et comparaison utilise un `Button` text qui conserve la sémantique de lien.
- Le partage utilise exclusivement l'API native Web Share. Si elle est absente ou échoue, l'interface expose un état d'erreur ; aucun repli vers le presse-papiers n'est exécuté. L'annulation volontaire (`AbortError`) ne produit pas d'erreur.

## Conséquences

- Les catégories restent compréhensibles sans apprendre quatre symboles et sont identiques visuellement dans les cartes, filtres, fiches et comparateur.
- Les cartes conservent une hiérarchie simple : initiale, prénom, libellé et affordance de navigation.
- L'en-tête de fiche occupe moins de hauteur et laisse apparaître le contenu éditorial plus tôt.
- Les actions gardent une sémantique distincte : toggle pour le favori, navigation pour comparer, action native pour partager.
- Les limites de l'API Web Share sont explicites ; aucun mécanisme de copie silencieux ne masque son absence.

## Validation

La CI vérifie les quatre libellés, leur présence dans les parcours publics et les filtres, l'absence des anciens SVG, le glyphe Google épinglé, l'absence de fallback presse-papiers et les cibles de 48 × 48 px. Playwright couvre la fiche à 320, 390, 600, 840 et 1280 px. La revue visuelle de la Preview reste requise avant fusion.
