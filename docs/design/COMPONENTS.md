# Bibliothèque Material 3 — Namesia

- **Statut :** référence canonique des composants d'interface
- **Version :** 3.25
- **Mis à jour le :** 2026-12-03 09:40:00 (Europe/Paris)

Ce document est le point d'entrée unique pour composer l'interface. Les composants de marque sont isolés dans `components/brand/` ; les ports Web des contrats Material 3 sont centralisés dans `components/material3/` ; les fonctions propres au produit sont isolées dans `components/features/`. Ces trois domaines restent distincts : l'identité visuelle n'est ni une primitive Material 3 ni une composition métier. Il n'existe pas de seconde bibliothèque de primitives ni de wrappers de convenance. Les ports locaux sont nécessaires parce qu'AndroidX Compose cible Android/Kotlin et que Material Web ne couvre pas le besoin stable complet ; ils ne sont pas présentés comme des composants AndroidX exécutés dans le navigateur. Le [catalogue amont des API Material 3](MATERIAL-3-COMPONENT-CATALOG.md) inventorie aussi les composants et variantes non utilisés, sans en faire une obligation d'implémentation. La décision, les alternatives et les limites sont détaillées dans [ADR-0037](../decisions/ADR-0037-MATERIAL-3-COMPONENT-ARCHITECTURE.md).

## Architecture

```text
styles/
  material3/
    tokens.css               # Échelle typographique, formes, mouvement et états M3
components/
  material3/                 # Implémentations React/HTML des composants M3
    AlertDialog.tsx
    AlertDialog.module.css
    Button.tsx
    useRipple.tsx             # Comportement partagé de l'indication AndroidX
    Ripple.module.css
    Card.tsx
    Checkbox.tsx
    Switch.tsx
    ListItem.tsx
    IconButton.tsx
    IconToggleButton.tsx
    SearchBar.tsx
    TextField.tsx
    FilterChip.tsx
    InputChip.tsx
    Snackbar.tsx
    TopAppBar.tsx
    Icon.tsx
    NavigationBar.tsx
    NavigationRail.tsx
    NavigationDestinations.tsx
    Button.module.css
    Card.module.css
    Checkbox.module.css
    Switch.module.css
    ListItem.module.css
    SearchBar.module.css
    TextField.module.css
    FilterChip.module.css
    InputChip.module.css
    Snackbar.module.css
    index.ts
  features/                  # Composition métier, jamais une seconde bibliothèque UI
    catalog/
      NameSearch.tsx
      NameSearch.module.css
      FeaturedNames.tsx
      RelatedNames.tsx
    popularity/
      NamePopularityCard.tsx
    discovery/
      RandomDiscovery.tsx
    sharing/
      ShareLink.tsx
    profile/
      ProfileActions.module.css
    names/
      GenderLabel.tsx
      GenderLabel.module.css
    comparison/
      NameComparator.tsx
      NameComparator.module.css
      ComparisonSelection.tsx
    favorites/
      FavoritesProvider.tsx
      FavoritesList.tsx
      FavoriteButton.tsx
```

Les composants Material 3 sont implémentés en React et HTML, mais leurs noms, variantes, anatomie, dimensions et états suivent AndroidX Compose Material 3 1.5.0 stable, figé au commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c` ([arbre source AndroidX figé](https://github.com/androidx/androidx/tree/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3)). Compose étant une bibliothèque Kotlin/Android, son code ne peut pas être importé dans Next.js : les composants Web sont des ports explicites des contrats AndroidX, pas des composants Compose exécutés dans le navigateur.

Material Web 2.5.0 a été évalué comme alternative de composants. Le [README officiel épinglé](https://github.com/material-components/material-web/blob/d4f63c567f73b16717f4c04b57fa6390d0b2312d/README.md) indique que le projet est en maintenance dans l'attente de nouveaux mainteneurs ; la [roadmap officielle épinglée](https://github.com/material-components/material-web/blob/d4f63c567f73b16717f4c04b57fa6390d0b2312d/docs/roadmap.md) précise qu'aucune nouvelle fonctionnalité ni aucun nouveau composant ne sont planifiés et que plusieurs composants nécessaires au shell restent absents de la couverture stable. Ces deux snapshots sont ceux vérifiés par `scripts/verify-design-sources.mjs`. Material Web reste une référence secondaire, pas une dépendance structurante : son API et ses comportements ne sont pas interchangeables avec AndroidX Compose. La décision et ses compromis sont consignés dans ADR-0037.

## Inventaire explicite des composants et compositions non-M3

Les éléments ci-dessous ne sont pas des composants Material 3 standards. Ils sont des fonctions de domaine ou des éléments d'identité ; ils ne doivent pas être présentés comme des composants M3 ni recréer leur anatomie. Leur maintien doit être réévalué dans l'issue permanente [#428 — Contrat de conception et de fidélité Material 3](https://github.com/Nabouna32/Namesia/issues/428).

| Élément propre à Namesia | Nature | Équivalent / composition Material 3 | Décision de départ |
|---|---|---|---|
| `NamesiaLogo` | Identité de marque | Aucun équivalent M3 ; utiliser dans le shell sans modifier les composants génériques | Conserver comme actif de marque, vérifier les déclinaisons responsive et les tokens |
| `GenderLabel` | Libellé de catégorie éditoriale du prénom | Texte natif utilisant le rôle typographique `label-medium` | Conserver les quatre catégories en toutes lettres ; aucun pictogramme de genre |
| `NameSearch` | Composition de recherche et filtres du catalogue | `SearchBar` + `FilterChip` + composants de liste/Card | Garder comme orchestration métier, pas comme primitive |
| `FeaturedNames` / `RelatedNames` | Compositions de listes de prénoms | `Card` navigable et typographie M3 | Garder comme données et composition, auditer les layouts |
| `RandomDiscovery` | Parcours de découverte aléatoire | `Button` et libellé métier `GenderLabel` | Garder comme logique de découverte ; rendre la catégorie explicitement lisible |
| `NameComparator` / `ComparisonSelection` | Parcours métier de comparaison | `SearchBar`, `Checkbox`, `InputChip`, `Card`, `Button` | Garder l'orchestration ; aucune primitive visuelle parallèle |
| `NamePopularityCard` | Composition éditoriale des statistiques de popularité d'un prénom | `FilledCard`, `Icon` et liens HTML natifs avec rôles M3 | Garder comme composition de données ; la surface, la typographie et les actions restent portées par les composants et rôles standards |
| `FavoritesProvider` | État et synchronisation des favoris | Aucun équivalent visuel ; infrastructure de données | Garder hors de la bibliothèque de composants |
| `FavoritesList` / `FavoriteButton` | Composition et action métier des favoris | `Card`, `SearchBar`, `FilterChip`, `IconToggleButton`, `IconButton`, `Snackbar` | Garder comme composition ; remplacer tout contrôle générique spécifique par le composant M3 correspondant |
| `NameCommunity` | Composition de notes, commentaires et signalements sur une fiche | `Card`, `Button`, `TextField`, `Snackbar` | Garder comme fonction de domaine ; les notes individuelles et les commentaires en attente restent privés, la modération est explicite |
| `ShareLink` | Fonction de partage natif d'une URL | API Web Share native + `Button` / `IconButton` M3 | Garder la capacité métier ; afficher explicitement l'indisponibilité et les erreurs, sans copie de secours |
| `ShareProfile` | Adaptateur de partage d'une fiche, qui fournit titre et texte à `ShareLink` | `ShareLink` composé avec `IconButton` M3 et API Web Share | Garder comme configuration métier ; l'erreur d'indisponibilité est visible et aucun repli presse-papiers n'est utilisé |
| `InstitutionalPublicPage` | Composition éditoriale des pages À propos, Mentions légales et Confidentialité | HTML sémantique `main`, `section`, `dl`, `dt`, `dd` et typographie Material 3 | Garder le rendu en lecture seule ; afficher uniquement le snapshot public complet, jamais le brouillon, et ne pas indexer une page incomplète |
| `ProfileActions` | Styles de composition des actions de fiche | `Button`, `IconButton`, `IconToggleButton` | Garder uniquement la disposition ; aucun dessin de composant |
| `AccountClient` / `AdminClient` | Orchestration des parcours Compte et Administration | `Card`, `TextField`, `Switch`, `ListItem`, `Button`, `Snackbar`, HTML sémantique | Garder les contrôleurs métier ; l'espace compte expose favoris, historique et export JSON personnel, ainsi qu'un raccourci vers `/admin` uniquement après confirmation du rôle administrateur ; remplacer toute présentation maison par les primitives standards |
| `AdminAccessGate` | Vérification de session et du rôle administrateur pour les pages privées | `Card`, `Button`, `Snackbar` | Garder la garde métier ; chaque API conserve sa propre vérification serveur |
| `AdminCommunityClient` | File de validation des commentaires et de traitement des signalements | `Card`, `Button`, `Snackbar` | Garder la modération dans un parcours dédié, avec mutations désactivées en Preview |
| `AdminAnalyticsClient` | Présentation des indicateurs agrégés du produit | `Card`, `Button`, HTML sémantique | Garder les métriques sans collecte de pages vues ni exposition de données personnelles |
| `AdminAccountsClient` | Annuaire paginé des comptes réservé aux administrateurs | `TextField`, `Button`, `ListItem` et liste HTML native | Garder la composition de données ; les informations de compte sont chargées par une route serveur protégée et la RPC revalide le rôle administrateur |
| `Initiale de prénom` (`name-initial`) | Repère visuel de contenu dans les cartes de prénoms | Aucun composant Avatar dans AndroidX Compose Material 3 ; simple contenu typographique dans un conteneur utilisant les rôles M3 | Conserver comme repère de domaine, sans en faire une primitive générique |
| `profile-hero` | En-tête éditorial d'une fiche | En-tête HTML natif, typographie M3 et actions composées de composants M3 | Aucun Card englobant, badge ou monogramme décoratif ; priorité au nom et au contenu |
| Libellé de catégorie symbolique | Label statique d'une association | Aucun Chip M3 approprié car il n'est pas interactif ; `LabelSmall` et rôles Rainbow | Conserver comme contenu éditorial, sans le présenter comme AssistChip |
| Pictogrammes de genre | Anciennes formes SVG spécifiques aux quatre catégories | `GenderLabel` en texte natif avec `label-medium` | `GenderIcon` et son registre sont supprimés ; les filtres affichent les libellés complets |
| `empty-results` | Ancienne surface d'état vide dessinée en CSS | `FilledCard` pour l'état ; message séparé des cartes de suggestions | Surface CSS supprimée ; seule la disposition reste dans le CSS |
| `symbolic-card` | Ancienne surface de carte métier | `Card` `outlined` avec teinte de catégorie Rainbow autorisée ; la primitive porte forme et surface | Composition conservée, surface et forme désormais portées par `Card` |
| `profile-discovery` | Ancienne carte englobant une grille de cartes | Section HTML native contenant `RelatedNames` et ses `ElevatedCard` | Carte englobante supprimée pour éviter l'imbrication |
| Panneaux Admin (`panel`, `publish`, `preview`) | Anciennes surfaces dessinées en CSS | `OutlinedCard` pour accès/publication ; `FilledCard` pour aperçu ; contenu Admin en flux natif | Surfaces CSS supprimées ; les composants M3 portent forme, contour et couleur |
 
L'inventaire couvre désormais les primitives, les compositions de domaine et les exceptions visuelles encore présentes. Les fonctions de domaine restent des orchestrateurs ; les seules exceptions visuelles conservées sont explicitement nommées et justifiées ci-dessus. Toute nouvelle exception doit être ajoutée avant ou dans la même PR que son introduction, avec sa justification, son équivalent M3 examiné et la décision de conservation ou de retrait.
 
## Correspondance avec les composants Material 3

Les primitives de présentation sont implémentées une seule fois dans `components/material3/` sous leur nom AndroidX officiel. Les compositions propres au produit résident dans `components/features/` et utilisent ces primitives sans recréer leur surface, leur typographie ou leurs états. Les éléments HTML natifs restent utilisés lorsqu'AndroidX ne définit pas de composant Web équivalent.

## Composants Material 3 disponibles

| Nom officiel | Fichier | Contrat et périmètre Web |
|---|---|---|
| `AlertDialog` | `material3/AlertDialog.tsx` | Port à slots de l'API AndroidX : `icon`, `title`, `text`, `confirmButton` et `dismissButton`. Le conteneur utilise l'élément HTML `dialog` et son top layer modal ; le navigateur gère modalité, focus trap, inertie et retour au déclencheur. Échap et clic sur le scrim appellent `onDismissRequest`. Bornes 280–560 dp, `surface-container-high`, `corner-extra-large`, `headline-small`, `body-medium` et actions fournies en général par `TextButton`. Audit partiel : la preuve visuelle clair/sombre et responsive reste à inspecter.
| `Button` | `material3/Button.tsx` | Variantes `filled`, `tonal`, `outlined`, `text`. Le contenu est rendu dans un slot horizontal explicite (`inline-flex`, alignement centré, espacement de 8 dp et absence de retour à la ligne) afin de conserver l'anatomie de la ligne d'action AndroidX pour les icônes et libellés. Élément natif `button` pour une action et vraie ancre Next.js pour une destination. Le ripple borné partagé part du point de pression ; il porte l'état pressé ; les couches d'état séparées couvrent hover/focus/drag. Son API TypeScript discriminée interdit `disabled`, `onClick` et `aria-pressed` sur un lien : un lien désactivé n’a pas de sémantique HTML native et ne doit jamais être simulé par `aria-disabled`. Cible 48 px, `ButtonSmallTokens.ContainerHeight = 40.dp`, largeur minimale 58 dp, typographie `label-large`, contenu désactivé à 38 % de `on-surface` et conteneur Filled/Tonal à 10 % de `on-surface`, conformément à AndroidX. |
| `Card` | `material3/Card.tsx` | Surfaces AndroidX `elevated`, `filled` et `outlined`. `FilledCard` utilise `surface-container-highest` sans contour ; `ElevatedCard` utilise `surface-container-low` et l'élévation ; `OutlinedCard` utilise `surface` et `outline-variant`. Une carte statique exige `as` (`div`, `section` ou `header`) et `interactive={false}` ; une carte navigable exige `href` et `interactive={true}`, rend une vraie ancre Next.js et reçoit le ripple borné. Choisir la variante selon l'emphase et ne jamais imbriquer des cartes. Ne jamais transmettre un composant React via `as={Link}`. |
| `Checkbox` | `material3/Checkbox.tsx` | Port Web de Checkbox AndroidX : input natif contrôlé, indicateur de 18 dp, state layer circulaire de 40 dp, anneau de focus 40 dp (`RoundedCornerShape(25)`, `Secondary`), cible interactive de 48 dp, state layer et anneau de focus de 40 dp portés par le composant, et forme d'indicateur AndroidX `RoundedCornerShape(2.dp)`. Les couches hover/focus/drag utilisent les tokens AndroidX ; la pression est portée par le ripple. Le parent `label` fournit le nom accessible. Le ripple non borné est centré, de rayon fixe 20 dp, déclenché par la barre espace et jamais par Entrée. Si la pression est relâchée avant la fin de l'expansion, l'onde atteint son alpha final, termine son expansion, puis disparaît. La ligne de comparaison confie l'indication de pression à sa surface parente. `ripple={false}` est réservé aux compositions où une surface parente porte déjà la même interaction, afin d'éviter deux vagues superposées. |
| `Switch` | `material3/Switch.tsx` | Port Web du Switch AndroidX : input natif checkbox avec rôle switch, cible interactive 52 × 48 dp, piste 52 × 32 dp, poignée 16/24/28 dp selon état, couleurs et opacités issues de SwitchTokens, focus Secondary, ripple non borné centré de rayon 20 dp. L’animation CSS est une adaptation Web du mouvement FastSpatial et reste soumise à revue visuelle. Dans l'administration, le Switch occupe le slot trailing du `ListItem` ; `aria-labelledby` et `aria-describedby` relient son input natif au headline et au supporting content. Seule la cible Switch est interactive, le ListItem reste statique. |
| `ListItem` | `material3/ListItem.tsx` et `ListItem.module.css` | Port Web du ListItem AndroidX : hauteurs minimales 56/72/88 dp selon une, deux ou trois lignes, padding horizontal 16 dp, padding vertical 10/12 dp selon le pointeur, slots leading/headline/supporting/overline/trailing, surface `surface`, forme `corner-none` et élévation 0. Statique dans l'administration avec Switch trailing ; `as="label"` + `interactive` dans le comparateur avec Checkbox trailing, ripple borné et couches hover/focus. Port partiel pour les contenus multilignes complexes et les états sélectionnés autonomes. |
| `IconButton` | `material3/IconButton.tsx` et `IconButton.module.css` | Action iconique AndroidX distincte de Button : cible 48 dp, cercle visuel transparent de 40 dp, glyphe 24 dp, ripple borné et couches d'état dans le cercle. La couleur hérite du contexte (`LocalContentColor`) ; l'état désactivé applique 38 % de cette couleur. La variante AndroidX `iconButtonVibrantColors` utilise `on-surface-variant` et `on-surface` à 38 %. Son contrat est une action simple, pas un contrôle toggle ; le nom accessible est obligatoire. Le style est isolé et ne réutilise aucune variante de Button. |
| `IconToggleButton` | `material3/IconToggleButton.tsx` et `IconButton.module.css` | Contrôle toggle AndroidX standard distinct d'IconButton : état `checked`, surface transparente 40 dp dans une cible de 48 dp, icône 24 dp, couleur `Primary` lorsque sélectionné, couleur héritée au repos, ripple borné. Le port Web rend un bouton natif avec `aria-pressed` ; l'API Expressive à formes morphologiques n'est pas exposée. |
| `SearchBar` | `material3/SearchBar.tsx` | Variante repliée de SearchBar AndroidX : `SearchBarTokens.ContainerHeight = 56.dp`, `SearchBarTokens.ContainerShape = CornerFull`, `SearchBarTokens.ContainerColor = surface-container-high`, élévations par défaut Level0, saisie `body-large`, icônes et effacement accessibles. Aucun anneau externe n'est ajouté au focus : `SearchBar.kt` n'applique pas `FocusIndicatorColor` à la variante repliée. Le clavier affiche l'action Search ; la capitalisation et la correction automatique sont désactivées pour préserver les graphies. Les résultats restent dans le flux de la page ; aucune fausse fenêtre expanded n'est dessinée. Le callback `onSearch` AndroidX n'est pas encore exposé, audit partiel. |
| `TextField` | `material3/TextField.tsx` | Champ `filled` ou `outlined`, label flottant, supporting text, erreur, désactivation et focus selon l'anatomie AndroidX. En mode multiligne, le label reste aligné en haut du champ même lorsqu'il est vide et non focalisé. |
| `FilterChip` | `material3/FilterChip.tsx` | Filtre sélectionnable avec `aria-pressed`, coche, `FilterChipTokens.ContainerHeight = 32 dp (32.dp)` dans une cible de 48 dp, forme `CornerSmall`, contour, ripple borné et couches d'état AndroidX. |
| `InputChip` | `material3/InputChip.tsx` | Puce de saisie avec action de retrait, `InputChipTokens.ContainerHeight = 32.dp`, forme `CornerSmall`, contour `outline-variant` au repos, `secondary-container` à l'état sélectionné, ripple borné et cible de 48 px. |
| `Snackbar` | `material3/Snackbar.tsx` | Port AndroidX : conteneur `inverse-surface` / `inverse-on-surface` par défaut, forme `CornerExtraSmall` (4 dp), largeur maximale 600 dp, hauteur minimale 48 dp, typographie `body-medium`, élévation `Level3` (6 dp), action `inverse-primary`, action de fermeture `inverse-on-surface` et hauteur minimale 68 dp pour un message sur deux lignes (le layout avec action sur une nouvelle ligne conserve un alignement de baseline distinct). Les slots `action`, `dismissAction` et `actionOnNewLine` suivent l'API AndroidX. Les couleurs `success`, `warning`, `info` et `error` restent des personnalisations explicites du conteneur. Les rôles implicites `status` / `alert` portent l'annonce accessible sans redéclarer `aria-live`. |
| `TopAppBar` | `material3/TopAppBar.tsx` | Variante small du shell : 64 dp hors insets, surface M3, signature `label-medium`, marque et action compte ; safe areas système haut et horizontales consommées avec `viewport-fit=cover`. Le séparateur inférieur reste un choix du shell Web. |
| `NavigationBar` | `material3/NavigationBar.tsx` | Navigation de premier niveau compacte, `NavigationBarTokens.TallContainerHeight = 80.dp`, destinations, indicateur, libellés `label-medium` et ripple borné sur chaque destination. |
| `NavigationRail` | `material3/NavigationRail.tsx` | Même navigation de premier niveau sur fenêtres medium/expanded, `NavigationRail` de 80 dp et libellés `label-medium`. |
| `Icon` | `components/material3/Icon.tsx` | Registre strict des glyphes fonctionnels Google Material Symbols Rounded 400, copiés depuis les SVG officiels du commit `10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7`. Les 14 tracés sont contrôlés par `scripts/verify-design-sources.mjs` et les tests CI ; aucun pictogramme métier n'entre dans ce registre. Les glyphes sont décoratifs ; les contrôles interactifs restent portés par `Button`, `IconButton` ou `IconToggleButton`. |

### Contrôles Web natifs

AndroidX Compose Material 3 ne définit pas un composant nommé `Select`. Pour les filtres de genre et de tri, le site conserve donc l'élément HTML `select` natif avec libellé associé, dimensions, forme, couleurs et focus M3. Ce n'est ni un fallback visuel ni un faux menu personnalisé : c'est le contrôle de sélection du navigateur, choisi pour préserver clavier, lecteur d'écran, ouverture système et comportement attendu sur le Web.

La sélection du comparateur utilise `Checkbox`, port Web du composant AndroidX correspondant. Il conserve un véritable `input type="checkbox"` pour la sémantique et le clavier, mais centralise l'indicateur, la cible, les couleurs et les états dans `components/material3/Checkbox.module.css` ; les pages ne stylent plus directement `accent-color`. Les sélecteurs de fichiers JSON des favoris et de l'administration restent natifs : le navigateur doit ouvrir son sélecteur système et Namesia ne réimplémente pas l'accès aux fichiers locaux. Ce sont des frontières de plateforme, pas des composants de présentation à remplacer.

Les titres, paragraphes et libellés utilisent les éléments HTML sémantiques et les rôles typographiques M3 `--md-sys-typescale-*`. Il n'existe pas de composant React `Typography` parallèle : la typographie est un système de tokens, pas une seconde couche de composants.

## Composants métier

| Composant | Fichier | Responsabilité |
|---|---|---|
| `FavoritesProvider` | `features/favorites/FavoritesProvider.tsx` | Chargement et mutations des favoris liés au compte via Supabase et RLS. |
| `FavoritesList` | `features/favorites/FavoritesList.tsx` | Recherche, FilterChip avec libellés complets pour le genre, tri natif, import/export JSON des favoris du compte avec `Button` outlined et input fichier natif, `ElevatedCard` navigables et états vides en `FilledCard` ; aucune migration locale. |
| `NameSearch` | `features/catalog/NameSearch.tsx` | Recherche, filtres et pagination du catalogue : `OutlinedCard` pour le groupe de filtres, `ElevatedCard` pour les résultats, `FilledCard` pour les états vides ; le message d'absence de résultat reste séparé des cartes de suggestions. |
| `GenderLabel` | `features/names/GenderLabel.tsx` | Libellé textuel des catégories éditoriales de genre, avec typographie `label-medium`. Les quatre catégories restent explicites dans les fiches, cartes, filtres et comparateur ; aucun pictogramme de genre n'est ajouté. |
| `FeaturedNames` | `features/catalog/FeaturedNames.tsx` | Présentation des prénoms mis en avant avec `ElevatedCard` navigables. |
| `RelatedNames` | `features/catalog/RelatedNames.tsx` | Suggestions liées depuis une fiche avec `ElevatedCard` ; la section de découverte n'ajoute pas de Card englobante. |
| `RandomDiscovery` | `features/discovery/RandomDiscovery.tsx` | Découverte aléatoire avec libellé textuel `GenderLabel` et lien vers la fiche. |
| `NameComparator` | `features/comparison/NameComparator.tsx` | `OutlinedCard` pour le sélecteur et le tableau, `ListItem` label interactifs avec `Checkbox` trailing pour les choix, `FilledCard` pour le partage ; les associations symboliques sont une liste HTML avec label Rainbow, sans mini-cartes CSS. |
| `ShareProfile` | `features/sharing/ShareLink.tsx` | Composition du partage d'une fiche de prénom. |
| `InstitutionalPublicPage` | `features/institutional/InstitutionalPublicPage.tsx` | Composition en lecture seule des pages institutionnelles ; ne lit que le snapshot publié et affiche un état non indexable tant que les champs requis sont incomplets. |
| `FavoriteButton` | `features/favorites/FavoriteButton.tsx` | Ajout/retrait d'un favori depuis la fiche : `IconToggleButton` lorsque le visiteur est connecté ; `IconButton` et Snackbar d'invitation à la connexion sinon. Conserve le retour vers la fiche après authentification. |
| `ComparisonSelection` | `features/comparison/ComparisonSelection.tsx` | Liste des prénoms retenus ; compose InputChip pour le retrait individuel. |
| `ShareLink` | `features/sharing/ShareLink.tsx` | Partage exclusivement via l'API native Web Share, avec erreurs explicites et URL reconstruite à partir d'une liste de paramètres autorisés. |
| `NamePopularityCard` | `features/popularity/NamePopularityCard.tsx` | Synthèse de popularité présentée dans une `FilledCard`, sans surface CSS parallèle. |
| `Tendances` | `app/tendances/page.tsx` | Classement composé de `FilledCard` navigables ou statiques, avec élévation au survol selon AndroidX. |
| `AdminClient` | `app/admin/admin-client.tsx` | `ListItem` + `Switch` pour le réglage ; `OutlinedCard` pour accès et publication ; `FilledCard` pour l'aperçu ; sections HTML natives pour le contenu restant. |
| `NameCommunity` | `features/community/NameCommunity.tsx` | Notes personnelles, commentaires soumis à modération, lecture des commentaires publiés et signalements ; compose `Card`, `Button`, `TextField` et `Snackbar`. |
| `AdminAccessGate` | `features/admin/AdminAccessGate.tsx` | Vérifie la session et le rôle administrateur avant le rendu des outils privés ; affiche le mode lecture seule en Preview. |
| `AdminCommunityClient` | `features/admin/AdminCommunityClient.tsx` | File de modération des commentaires et signalements, composée avec `Card`, `Button` et `Snackbar`. |
| `AdminAnalyticsClient` | `features/admin/AdminAnalyticsClient.tsx` | Indicateurs agrégés, tendances sur 30 jours et classements, sans données personnelles. |
| `AccountClient` | `app/compte/account-client.tsx` | Parcours Compte composé de `OutlinedCard`, `TextField`, `Button` et éléments HTML natifs ; accès favoris/historique et export JSON complet des données personnelles par RLS/RPC. |

Les cartes de résultats, de suggestions liées et de favoris utilisent le lien `Card` comme surface de navigation, avec le glyphe décoratif `chevron_right` partagé ; elles n'emploient pas une flèche diagonale ni une pastille qui imiterait un IconButton. Le résultat textuel de la découverte aléatoire associe le nom à `GenderLabel` avant d'ouvrir la fiche. Les quatre catégories sont rendues en toutes lettres, avec le rôle typographique `label-medium`, dans les cartes, fiches, filtres et comparateur. Les symboles officiels `female`, `male`, `transgender` et `help` ne couvrent pas les quatre catégories sans ambiguïté ; aucune bibliothèque tierce n'est ajoutée. Les filtres utilisent les libellés complets dans leurs `FilterChip`, avec état sélectionné standard. Le chevron `chevron_right` suffit à signaler la progression vers une destination interne ; il est affiché sans pastille ni fond, et aucun texte « Découvrir » n'est ajouté au catalogue. Le glyphe diagonal `arrow_outward` est réservé aux ressources qui quittent le site ; il ne remplace jamais les chevrons `chevron_left` et `chevron_right` des parcours internes. Les liens de retour des fiches utilisent le chevron gauche partagé, sans caractère fléché dessiné directement dans la page. Les cartes de découverte ne portent ni action de favori ni action de comparaison : ces deux actions sont regroupées sur la fiche du prénom. Le comparateur compose `ListItem` en label natif avec `Checkbox` trailing pour chaque choix ; la limite de trois éléments est exprimée par l'état désactivé du ListItem et du Checkbox.


Les notes de prudence des fiches utilisent `OutlinedCard`. Les associations symboliques utilisent `OutlinedCard` avec une légère teinte issue de la catégorie Rainbow ; la primitive porte la forme, le clipping et la structure, le CSS métier ne porte que le padding et la teinte documentée. La section de découverte est un `<section>` natif contenant les `ElevatedCard` de `RelatedNames`, sans carte englobante. Les états vides du catalogue et des favoris, les synthèses de popularité et le classement utilisent `FilledCard`. L'administration emploie `OutlinedCard` pour l'accès et la publication, `FilledCard` pour l'aperçu, et `ListItem` + `Switch` pour les préférences. Aucune carte ne doit en contenir une autre. Les composants métier peuvent être propres à Namesia, mais ils ne redéfinissent jamais les styles, états ou interactions d'un composant Material 3 générique. Les règles de disposition restent dans leurs CSS Modules ; les variantes et états M3 restent dans `components/material3/`.

## Contrat obligatoire pour toute nouvelle page

Toute nouvelle page doit composer le shell partagé, les primitives officielles de `components/material3/` et les fonctions métier de `components/features/`. Elle doit choisir les rôles typographiques et les variantes M3 explicitement, conserver les éléments HTML sémantiques et documenter toute exception propre au Web. Il est interdit de réintroduire une primitive Namesia, un alias, un wrapper de présentation, une palette parallèle ou un fallback.

## Conventions d'implémentation

- Employer exactement les noms Material 3 pour les composants correspondants : `AlertDialog`, `Button`, `IconButton`, `SearchBar`, `FilterChip`, `InputChip`, `Checkbox`, `Switch`, `ListItem`, `Snackbar`, `TopAppBar`, `NavigationBar`, `NavigationRail`, `Icon`, `Card`, `TextField`.
- Ne pas créer de traduction, alias, wrapper ou fallback parallèle pour ces composants.
- Garder les éléments HTML natifs adaptés : `button`, `a`, `input`, `select`, `nav`, `header`, titres et listes sémantiques. Ne pas remplacer leur sémantique par des `div` et des rôles ARIA redondants.
- Les CSS Modules de `components/material3/` consomment directement les tokens `--md-sys-*` et les seules extensions `--namesia-*` déclarées dans [le système de design](../DESIGN-SYSTEM.md).
- Aucun fallback dans `var()`, alias de tokens, palette CSS parallèle, hex arbitraire ou couche d'overrides finale.
- Les dimensions visuelles et les cibles tactiles sont distinctes lorsqu'AndroidX les distingue : ne jamais agrandir une capsule pour atteindre 48 dp si la cible native peut porter cette dimension.
- Les états hover sont limités aux pointeurs fins ; focus, selected et disabled utilisent les tokens AndroidX et les rôles de premier plan appropriés. La pression est rendue par le ripple.
- Une exception Web doit correspondre à une limite réelle du navigateur et être documentée ; elle ne justifie pas la création d'un faux composant Android.

### Liens, actions et ripple

- Un lien intégré à une phrase reste un vrai élément `a` / Next Link, coloré avec le rôle `primary` et souligné selon le style par défaut de `Text.kt` AndroidX. La classe Web partagée est `.inline-link`.
- Une action de navigation autonome utilise `Button` en variante `text` avec `href` ; elle conserve la sémantique de lien et le retour tactile du composant.
- Une carte navigable utilise `Card` avec `href`. Une carte statique choisit un élément HTML via `as`. Aucun composant ou style générique « LinkChip » n'est ajouté.
- `FilledCard` sert les regroupements de contenu à faible emphase ; `ElevatedCard` met en avant une destination ou un contenu ; `OutlinedCard` délimite les groupes de contrôles et les notes. Ne pas changer le fond global pour compenser une variante mal choisie.
- Ne jamais imbriquer des `Card` : employer une section HTML, un `ListItem` ou un séparateur pour structurer un groupe de cartes.
- `FilterChip` et `InputChip` restent des composants de sélection et d'action compacte, de forme `CornerSmall` ; ils ne sont pas des capsules universelles pour les liens.

`useRipple.tsx` est un helper d'implémentation interne, pas une nouvelle primitive. Il porte le ripple AndroidX sur `Button`, `IconButton`, `Card`, `FilterChip`, `InputChip`, la ligne de sélection du comparateur et les destinations de navigation : ces ripples bornés partent du point de pression, rayon initial de 30 % de la surface visible (et non de la cible tactile), rayon final couvrant la surface avec 10 dp supplémentaires, expansion 225 ms, apparition 75 ms, disparition 150 ms et alpha 10 %. `Checkbox` utilise l'exception non bornée AndroidX : origine centrée et rayon fixe 20 dp. Les couches d'état hover/focus/drag restent séparées et utilisent les tokens AndroidX ; la pression est portée par le ripple à 10 %. Les insets distinguent la cible tactile de la surface visible : Button/IconButton 40 dp dans une cible de 48 dp, FilterChip/InputChip 32 dp dans 48 dp. Checkbox conserve une cible 48 dp mais son ripple AndroidX est non borné, centré, de rayon fixe 20 dp. Le mouvement est ramené à 1 ms lorsque `prefers-reduced-motion` est actif.

## Recettes de composition

| Écran | Composition |
|---|---|
| Accueil | TopAppBar, NavigationBar/NavigationRail, SearchBar, Button et Card sémantique navigable |
| Catalogue | Shell, SearchBar, FilterChip avec libellés complets pour le genre et cartes de résultats navigables |
| Fiche | Shell, en-tête natif compact, GenderLabel, FavoriteButton, NameCommunity, Button text de comparaison, IconButton de partage et cartes éditoriales sémantiques |
| Comparateur | Shell, SearchBar, Checkbox, ComparisonSelection, Button et cartes de comparaison |
| Favoris | Shell, SearchBar, FilterChip avec libellés complets pour le genre, `select` natif pour le tri, Snackbar, états vides Card outlined et cartes navigables |
| Compte | Shell, Card outlined pour chaque état, TextField, Button et Snackbar |
| Administration | Shell, AdminClient, AdminAccessGate, liens vers la modération et les statistiques, champs natifs, Button, Snackbar et cartes de prévisualisation |

## Ajouter un composant

Avant toute création, vérifier le nom officiel, l'anatomie, les tokens, les variantes, les états et la source AndroidX versionnée dans [Vérification Material 3](../MATERIAL-3-VERIFICATION.md). Le suivi des preuves et de la conformité de chaque composant est tenu dans le [registre d'audit Material 3](MATERIAL-3-AUDIT.md). Si le besoin est métier, placer la composition dans `components/features/` et la construire avec les composants Material 3 existants. Ne jamais créer une nouvelle primitive générique Namesia pour contourner un composant existant.

## Contrats des props

Les compositions de catalogue utilisent des props anglaises : `names`, `initialSearch`, `initialGender`, `initialLetter`, `initialVisibleCount` et `syncUrl` pour `NameSearch` ; `names` pour `FeaturedNames`, `RelatedNames` et `RandomDiscovery`. `FavoritesList` reçoit `names`, `initialSearch`, `initialGender`, `initialSort` et `initialVisibleCount`. `NameComparator` reçoit `names` et `initialSelection`. `RelatedNames` reçoit également `returnContext`. Les noms des routes, paramètres d'URL et clés de réponse API restent français lorsqu'ils font partie d'un contrat public.
