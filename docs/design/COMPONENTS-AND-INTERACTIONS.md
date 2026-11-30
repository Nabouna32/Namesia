# Composants et interactions — Namesia

- **Version :** 3.23
- **Mis à jour le :** 2026-11-30 08:50:00 (Europe/Paris)


Pour les API et recettes d'implémentation, consulter la [bibliothèque de composants](COMPONENTS.md). La source des contrats M3 est détaillée dans la [vérification Material 3](../MATERIAL-3-VERIFICATION.md) ; le suivi de conformité par composant et fondation est tenu dans le [référentiel d'audit](MATERIAL-3-AUDIT.md).

## 5. Bibliothèque de composants

Le registre complet, les API, les états, les recettes de composition et les conventions d'implémentation sont maintenus dans la [bibliothèque de composants](COMPONENTS.md). Cette section ne duplique pas cet inventaire.


## 6. Composants et états

Les composants doivent partager les mêmes rôles, formes et interactions :
- boutons filled, tonal, outlined et text ;
- champs de saisie, recherche et sélection ;
- cartes élevées, remplies ou avec contour ;
- chips de filtre et de suggestion ;
- navigation bar, navigation rail et barre supérieure ;
- notifications via `Snackbar`, avec actions et fermeture optionnelles ;
- confirmations nécessitant une décision explicite via `AlertDialog` ;
- menus, feuilles et boutons flottants uniquement lorsqu'un parcours utilisateur réel les justifie. Ils ne font pas partie de la bibliothèque actuelle et ne doivent pas être créés par anticipation : le besoin produit, le contrat AndroidX et les états nécessaires doivent être établis avant leur ajout.

États attendus : repos, survol, focus clavier, pressé, sélectionné, désactivé, chargement, erreur et succès. Les états sont explicites et ne reposent jamais sur la couleur seule.

Les surfaces de l'accueil, des cartes vedettes, des fiches, du catalogue, du comparateur et du pied de page sont définies dans leurs règles canoniques, sans seconde couche de redéfinition tardive. Le conteneur des outils de recherche du hero d'accueil compose `Card` en variante `outlined` ; `app/home.module.css` ne gère que sa disposition et la typographie du titre, sans redéfinir la bordure, la surface ni la forme M3. Les actions de réinitialisation, d'effacement et de pagination utilisent `Button` en variante `text` ; les options de comparaison appliquent un état tonal sélectionné et des survols réservés aux pointeurs fins.

Les interactions utilisent les tokens M3 `--md-sys-motion-easing-*` et `--md-sys-motion-duration-*` ; les valeurs utilisées sont `short3`, `medium1` et `medium4`. Les couches d'état utilisent `--md-sys-state-hover-state-layer-opacity`, `--md-sys-state-focus-state-layer-opacity` et `--md-sys-state-dragged-state-layer-opacity` pour hover, focus et drag. Les valeurs M3 unitaires 0,08/0,1/0,16 sont exprimées en pourcentages CSS équivalents pour `color-mix`. Le token `PressedStateLayerOpacity` à 0,1 fournit l'alpha du ripple, pas une couche d'état pressée. Aucun pourcentage d'état n'est recopié dans les règles. Le lien d'évitement suit les mêmes tokens : aucune durée ni courbe n'est codée localement. La couche utilise la couleur de premier plan du composant, y compris sur l'indicateur sélectionné. Les cartes interactives réagissent par une surface tonale et un ripple borné AndroidX, sans déplacement ni ombre artificielle. Le mouvement doit rendre l'action compréhensible : indicateur qui s'étend, surface qui réagit à la pression, changement d'état animé. Les animations décoratives restent secondaires. `prefers-reduced-motion: reduce` ramène les animations du ripple à 1 ms et supprime les transitions non essentielles.

Les icônes fonctionnelles utilisent les tracés officiels Google Material Symbols Rounded, poids 400, embarqués localement et affichés sur une grille de 24 × 24 avec `currentColor`. Les variantes pleines ne sont utilisées que lorsqu'elles ont une forme réellement distincte : Accueil et Favoris changent de glyphe à l'état actif ; Recherche et Comparer conservent leur dessin officiel, et leur sélection est portée par l'indicateur tonal et le libellé. Les pictogrammes restent décoratifs pour les technologies d'assistance, le nom étant porté par le lien ou le bouton. Sur toutes les cartes qui naviguent vers une fiche interne (découverte, suggestions liées, résultats de recherche et favoris), la carte entière est l'unique lien `Card` ; le chevron `chevron_right` est rendu par le composant partagé `Icon`, décoratif (`aria-hidden`), sans `IconButton` imbriqué, cercle de fond ni seconde action. Les liens internes utilisent `chevron_right` pour progresser et `chevron_left` pour revenir dans la hiérarchie. Le retour en bas d'une fiche compose `Button` en variante `text` avec `chevron_left` en icône de tête ; les liens du sommaire composent `Button` en variante `outlined` au lieu de recréer des puces CSS. Le hero identitaire de la fiche compose `Card` en variante `elevated` ; ses styles métier ne gèrent que la disposition et le filigrane. Le glyphe partagé reste `inline-block` avec alignement vertical pour conserver la ligne de texte dans les liens qui l'emploient. L'action `Mon compte` du `TopAppBar` conserve son libellé sur une seule ligne et sa cible de 48 px sur les fenêtres étroites ; l'espacement horizontal du shell se réduit avant que le contrôle ne soit compressé. `arrow_outward` est réservé aux ressources qui quittent le site ; il ne remplace jamais un chevron interne. Les glyphes directionnels sont centralisés dans `components/material3/Icon.tsx`, et leurs sources officielles Google sont consignées dans `licenses/NOTICE-MATERIAL-SYMBOLS.md`. Le registre `Icon` ne contient que des glyphes Google vérifiés au commit épinglé ; les pictogrammes de genre sont des formes Namesia propres aux données, isolées dans `GenderIcon` et `lib/gender-icons.ts`, sans être présentées comme des Material Symbols. Les états vides des favoris utilisent également `Card` en variante `outlined` ; les CSS métier ne redéfinissent que leur disposition et leurs espacements, pas la surface, la bordure ni la forme M3. L'encadré de prudence et la section de suggestions des fiches suivent la même règle et composent `Card` outlined ; le glyphe d'information utilise le symbole Google `info` centralisé. Les parcours Compte utilisent un H1 stable « Votre compte » et une introduction courte, puis une Card outlined avec un H2 propre au mode. Les champs sont des TextField outlined : contour `outline` de 1 dp au repos, contour `primary` de 2 dp au focus et label compact dans la découpe du contour. La variante filled reste disponible, mais n’est pas choisie pour ces formulaires : AndroidX la décrit comme plus emphatique et réserve outlined aux formulaires comportant plusieurs champs. Le lien de récupération se place sous le mot de passe, avant l’action principale ; les actions secondaires restent en dessous. La colonne titre/formulaire est centrée et limitée à 560 px, convention de composition Web déjà retenue par le guide responsive et la page Compte historique, pas token AndroidX ni gabarit universel de connexion. Sur compact, elle reste fluide ; le bouton principal s’aligne au début sur les fenêtres larges et prend la largeur disponible sur compact. Le tableau de bord utilise Switch pour le réglage des inscriptions ; le composant est relié aux tokens AndroidX et reste en audit partiel jusqu’à la revue visuelle. Les cibles interactives restent d'au moins 48 × 48 px ; le SVG ne porte pas lui-même la cible. Les SVG de marque peuvent être colorés. Le monogramme propriétaire « N en ruban » est rendu par `components/brand/NamesiaLogo.tsx` ; il reste distinct du registre des Material Symbols fonctionnels. Source et licence : `licenses/NOTICE-MATERIAL-SYMBOLS.md` et `licenses/Apache-2.0-Material-Symbols.txt`.

### Liens, actions et chips

Un lien dans un texte conserve la sémantique HTML `a` / Next Link et l'apparence définie par AndroidX `Text.kt` : rôle `primary` et soulignement. Une navigation autonome utilise `Button` en variante `text` avec `href`, et une carte navigable utilise `Card` avec `href`. Il n'existe pas de pastille générique pour les liens Web dans Material 3. `FilterChip` et `InputChip` sont des composants de sélection/action, de forme `CornerSmall`, pas des liens.

### Ripple AndroidX

Le ripple est l'indication de pression ; il est distinct des couches d'état hover/focus/drag. Le cycle de vie sépare l'élément géométrique `.circle` (expansion du rayon) de la couche visible `.fill` (apparition/disparition). Chaque élément pilote son propre événement de fin ; le code ne compare pas les noms de keyframes, car CSS Modules les renomme. Pour les composants bornés, il commence à la position du pointeur puis rejoint le centre. Checkbox constitue l'exception non bornée : l'origine reste au centre et le rayon final est fixé à 20 dp. Le port Web reprend les dimensions et animations de la source épinglée : rayon initial à 30 % de la plus grande dimension de la surface visible (pas de la cible tactile), rayon final à la moitié de la diagonale plus 10 dp, fade-in de 75 ms, expansion de 225 ms (centre linéaire, rayon FastOutSlowIn), fade-out de 150 ms et opacité de 10 %. Le helper partagé est utilisé par Button, IconButton, Card, FilterChip, InputChip, Checkbox, la ligne de sélection du comparateur et les destinations de navigation. Pour NavigationBar et NavigationRail, l'interaction reste portée par le lien natif, mais `MappedInteractionSource` recale le ripple sur l'indicateur 56 × 32 px ; la vague ne recouvre pas toute la destination. Les insets sont alignés sur les surfaces AndroidX : 40 dp dans une cible 48 dp pour Button et IconButton ; 32 dp dans 48 dp pour les chips. Checkbox conserve une cible 48 dp et un ripple non borné, centré, avec un rayon fixe de 20 dp. Les couches d'état hover/focus/drag utilisent respectivement 8 %, 10 % et 16 % ; le ripple de pression utilise l'alpha AndroidX de 10 %. Les cibles désactivées ne produisent pas de ripple. Si le relâchement survient pendant l'expansion, l'onde termine son expansion avec l'alpha pressé final puis lance le fade-out de 150 ms, conformément à `RippleAnimation.finish()`. En réduction des mouvements, l'animation est ramenée à 1 ms. Le test Playwright `tests/e2e/material3-interactions.spec.mjs` vérifie les phases expanding/releasing et génère des captures de pression sur TextButton, IconButton, FilterChip et Card.

### Focus clavier

Le sélecteur global applique l'indicateur de focus visible (contour primaire de 3 px avec décalage de 3 px) aux liens, boutons et champs natifs standards. `SearchBar` constitue une exception intentionnelle et documentée : l'anneau primaire de 2 px entoure le conteneur complet de la capsule (`CornerFull`), déclenché par `:has(input:focus-visible)` ; le champ intérieur ne dessine aucun rectangle concurrent. Cette géométrie est une partie du rendu M3/Fidelity et ne doit pas être remplacée par un indicateur générique. Les composants peuvent enrichir leur état sélectionné ou pressé, mais toute géométrie de focus propre à un composant doit être vérifiée contre son anatomie AndroidX et observée ponctuellement dans un vrai navigateur lorsqu'une modification le justifie. Cette vérification visuelle est un diagnostic de développement : elle ne crée ni capture persistante ni assertion Playwright permanente une fois le rendu validé. Le sélecteur de fichier des favoris conserve son input natif transparent sur toute la surface du libellé : le focus clavier reste ainsi visible autour du contrôle réellement focalisé, sans simuler un focus sur le libellé. Le lien d'évitement apparaît sur `:focus-visible`, comme les autres liens : la navigation au clavier est mise en évidence sans afficher un contour au simple toucher. Son calque reste au-dessus de la barre supérieure et des navigations fixes afin que le lien ne soit jamais masqué lorsqu'il reçoit le focus.

### Structure verticale et pied de page

L'application occupe au minimum la hauteur de la fenêtre avec une colonne flex. La zone de contenu est elle-même une colonne flex ; son élément principal prend l'espace libre et le pied de page reste après le contenu, poussé en bas lorsque la page est courte. Aucune hauteur minimale arbitraire du contenu éditorial ne sert à simuler cet alignement : les pages longues grandissent naturellement et le pied de page suit leur fin.

## 8. Architecture

- Les cartes Open Graph du site et des fiches utilisent la même famille Roboto que l’interface, chargée depuis un fichier TTF local au runtime Node de `ImageResponse`. Le poids 400 suffit à cette surface de partage ; aucun appel Google Fonts, aucune police de substitution et aucune seconde famille ne sont utilisés. Les fonds, textes et accents reprennent les rôles clairs Fidelity ; aucun dégradé de marque hors M3 n'est conservé.

- `@material/material-color-utilities` génère les rôles Fidelity/Rainbow et les quatre rôles des couleurs sémantiques personnalisées ; aucun autre moteur de thème n'est ajouté.
- Les images Open Graph du site et des fiches utilisent le schéma clair généré par `getMaterialThemeTokens(false)` : fond, surfaces, textes, monogramme et accents proviennent des rôles Fidelity. Elles ne définissent aucune couleur hexadécimale ni dégradé de marque parallèle.
- Les références de composants sont les guides M3 et les sources AndroidX Compose Material 3 ; les ports React/HTML portent les noms M3 et sont centralisés dans `components/material3/`.
- Material 3 Fidelity est la base visuelle et comportementale forte : les composants M3 réalisables proprement en React/HTML sont privilégiés. Une adaptation Web ou une exception est motivée par un besoin concret (accessibilité, ergonomie, limite de plateforme, qualité ou maintenance), documentée et réexaminable ; elle ne vaut pas interdiction d'évoluer ultérieurement.
- `lib/material-theme.ts` génère le CSS Fidelity/Rainbow et les couleurs de barre navigateur. Le navigateur applique les schémas clair/sombre avec `prefers-color-scheme` ; aucune couche React cliente n'est nécessaire.
- `app/layout.tsx` charge Roboto via `next/font/google` et expose `--font-roboto` à tous les rôles typographiques ; les tokens ne désignent jamais une famille non chargée.
- `components/material3/TopAppBar.tsx`, `NavigationBar.tsx` et `NavigationRail.tsx` portent le shell ; `NavigationDestinations.tsx` centralise les quatre destinations sans dupliquer leurs liens ni leurs états.
- `components/material3/` contient les composants de présentation M3 ; `components/features/` contient les compositions propres au produit.
- `app/layout.tsx` compose la barre supérieure, le rail/la barre de navigation, le contenu et le pied de page.
- `styles/material3/tokens.css` centralise les rôles typographiques, formes, mouvements et couches d'état M3. `app/globals.css` porte la structure du shell et les règles sémantiques globales ; les couleurs sont générées par `lib/material-theme.ts` dans le `<head>` dès le rendu serveur. Aucune palette statique parallèle ni fallback CSS n'existe.
- Les CSS Modules consomment les tokens partagés. Ils gèrent la disposition propre à un composant, sans redéfinir les styles d'un contrôle commun. Les règles du comparateur sont isolées dans `components/features/comparison/NameComparator.module.css` et celles des filtres catalogue dans `components/features/catalog/NameSearch.module.css` ; `app/globals.css` ne contient plus leurs classes de présentation.
- Les contrats AndroidX sont portés explicitement en React/HTML. Material Web 2.5.0 n'est pas retenu comme dépendance structurante : son projet est en maintenance en attente de nouveaux mainteneurs et son implémentation ne garantit pas la parité AndroidX.

## 10. Fidélité d'interaction Pixel

La fidélité ne se limite pas aux couleurs. Les interactions doivent reproduire les conventions observables de Material 3 sur Android :

- Les actions primaires utilisent les boutons filled ; les actions secondaires utilisent tonal, outlined ou text selon leur importance.
- Les états hover, focus-visible, pressed, disabled, selected, loading et error sont cohérents entre les contrôles. Les liens du fil d'Ariane et du pied de fiche ne changent de couleur au survol que sur pointeur fin. Toute règle `:hover` est réservée à `@media (hover: hover) and (pointer: fine)` ; les états tactiles utilisent le ripple AndroidX et ne dépendent jamais du hover ; `:active` ne doit pas ajouter une seconde couche pressée. La ligne de sélection du comparateur fait porter le ripple à toute sa surface et désactive celui du Checkbox enfant pour éviter deux vagues superposées. Les puces de filtre réservent le survol aux pointeurs fins et conservent un état pressé tactile.
- Les transitions utilisent les tokens de mouvement communs. Les éléments de navigation animent l'indicateur, pas la position des libellés ; les actions ne déclenchent pas de zoom agressif.
- Les composants interactifs gardent une cible tactile de 48 × 48 px au minimum. La taille visuelle de l'icône ne détermine pas celle de la cible.
- Les surfaces suivent les niveaux Material : fond, surface basse, surface, surface haute et surface la plus haute. Les dégradés et ombres ne remplacent pas cette hiérarchie.
- Les icônes restent cohérentes : SVG local, grille 24 px, épaisseur et remplissage harmonisés, couleur héritée. Les pictogrammes de genre sont centralisés dans `GenderIcon` et remplacent les libellés visibles sur toutes les vues de prénoms ; leur nom reste accessible aux lecteurs d'écran. Les pictogrammes de marque ne sont pas mélangés aux icônes fonctionnelles.
- Les cartes de découverte restent des surfaces de navigation sobres : aucun bouton de favori ou de comparaison ne vient réduire l'espace du nom, de son initiale ou de ses métadonnées. Ces deux actions sont proposées sur la fiche du prénom ; la page Comparateur conserve uniquement son mécanisme de sélection propre à cet outil.
- Les barres de navigation compactes et les rails medium/expanded sont des modèles de navigation de page ; ce ne sont ni des onglets ni une imitation des barres système Android.

La fidélité est évaluée sur l'ensemble des parcours (accueil, catalogue, fiche, comparateur, favoris et administration), en clair/sombre, à 320 px, 600 px, 840 px et sur grand écran. Une simple conformité des tokens ne suffit pas si les composants visibles conservent des styles concurrents.

## 11. Hiérarchie des pages et microcopy

Material 3 définit des composants, des rôles, des états et des interactions ; il ne prescrit pas à lui seul l'architecture éditoriale de Namesia ni les phrases exactes d'une application. Nous reprenons les conventions Android et les formulations d'interface éprouvées, sans copier la voix ou les textes d'une marque tierce.

### Hiérarchie commune

1. **Shell** — TopAppBar et navigation primaire stables ; une page ne recrée pas une seconde navigation concurrente.
2. **En-tête de page** — un seul H1 qui nomme la destination, suivi d'une introduction courte uniquement si elle aide à comprendre l'usage.
3. **Action principale** — placée au plus près de l'objet ou de la tâche ; une action secondaire ne doit pas prendre visuellement le dessus.
4. **Contenu** — sections H2 ordonnées selon la tâche réelle ; H3 pour les sous-parties. Les Cards regroupent un contenu ou une action cohérente, elles ne servent pas à encadrer chaque paragraphe.
5. **Compléments** — sources, précautions, suggestions et liens de retour restent visibles sans concurrencer l'action principale.

### Hiérarchie par parcours

- **Accueil** — recherche en premier, puis découverte éditoriale ; les cartes de découverte restent des liens entiers et n'embarquent pas d'actions de compte.
- **Catalogue** — SearchBar et filtres avant les résultats ; la liste garde la priorité, sans boutons de favoris ou de comparaison dans chaque carte. Le placeholder s'adapte à la largeur : « Rechercher » dans la recherche compacte de l'accueil, « Rechercher un prénom » dans le catalogue.
- **Fiche prénom** — fil d'Ariane, nom et introduction, actions contextuelles (cœur, comparaison), partage secondaire, puis données et rubriques éditoriales. Le cœur ne devient pas un appel permanent à la connexion.
- **Comparateur** — sélection d'abord, comparaison ensuite ; les précautions éditoriales ne bloquent pas la tâche.
- **Favoris** — titre et état de session explicites, puis recherche/filtres/tri et liste ; l'état vide propose « Connectez-vous pour retrouver vos favoris sur tous vos appareils », puis « Créer un compte », tout en rappelant que le catalogue et les fiches restent accessibles sans compte.
- **Compte** — H1 « Votre compte » et introduction courte ; Card outlined centrée avec H2 contextuel, TextField outlined, bouton principal puis actions secondaires. Largeur maximale de 560 px sur medium/expanded, fluide sur compact. Aucun détail d’architecture ou de fournisseur n’est visible. Une inscription désactivée retire l’accès direct au mode register et présente l’action « Créer un compte » comme désactivée.
- **Administration** — Les paramètres des comptes précèdent les outils de catalogue. Le réglage « Autoriser la création de comptes » suit la ligne interactive deux lignes de ListItem AndroidX : hauteur minimale 72 px, padding horizontal 16 px, vertical 10 px sur tactile et 12 px sur pointeur précis, avec libellé, description secondaire et Switch M3 trailing. L’état désactivé conserve les comptes existants, désactive l’action publique de création et rend le parcours register inaccessible. En Preview, le Switch est consultable mais désactivé ; l’interface indique « Lecture seule » sans mentionner l’infrastructure.
- **Tendances** — titre et période/statut du classement avant la liste ; la provenance et les limites statistiques restent proches des chiffres.

### Règles de microcopy

- Préférer des verbes d'action courts et explicites : « Se connecter », « Créer un compte », « Envoyer le lien de récupération », « Comparer ce prénom ».
- Nommer l'objet de l'action lorsque le contexte seul ne suffit pas : « Ajouter aux favoris » et « Retirer des favoris ». Le libellé accessible peut inclure le prénom ; le texte visible n'a pas à répéter l'action.
- Ne pas afficher un CTA de connexion en permanence à la place d'une action produit. Pour un favori sans session, conserver le cœur comme IconButton ; au clic, une Snackbar explique la condition et propose une seule action « Se connecter ». Après connexion, le retour vers la fiche et son contexte de navigation sont conservés. Le parcours Favoris n'ajoute pas de bouton de fermeture à la Snackbar : son action unique est « Se connecter » et sa durée de 10 secondes laisse le temps de l'activer.
- Réserver la Snackbar aux événements temporaires et aux actions réversibles ; les erreurs de formulaire, les confirmations durables et les explications nécessaires à la saisie restent en ligne.
- Une Snackbar avec action reste visible 10 secondes dans le port Web ; sans action, 4 secondes. Son action doit rester concise et accessible ; la fermeture explicite est proposée lorsqu'elle est utile.
- Formuler les erreurs sans blâme et donner une prochaine étape. Les erreurs de connexion et de récupération restent génériques pour ne pas révéler l'existence d'un compte.
- Ne jamais annoncer l'envoi d'un e-mail à une adresse externe tant que le SMTP transactionnel n'est pas configuré et vérifié. Les libellés doivent décrire la disponibilité réelle, pas le succès supposé de l'API.
- Éviter les slogans, les explications longues dans les boutons, les doubles CTA concurrents et les formulations qui donnent l'impression que le compte est nécessaire pour consulter le contenu public.

## Tableau comparatif

Le comparateur présente d'abord son action de sélection dans une `Card` outlined ; l'introduction reste concise et les précautions éditoriales sont placées après le sélecteur pour ne pas retarder l'action principale. Le comparateur utilise ensuite un tableau HTML natif : les critères sont des en-têtes de ligne et les prénoms des en-têtes de colonne. Le conteneur de défilement horizontal est focalisable au clavier ; sur petit écran, la colonne des critères reste fixe pendant le défilement. Les cellules conservent les surfaces, séparateurs, typographies et contrastes des rôles Fidelity. Ne pas remplacer ce tableau par des cartes indépendantes : l'alignement des critères est la fonction principale de cette vue.


### Preuves de revue responsive — 29 novembre 2026

Artefact Playwright [15327328258](https://github.com/Nabouna32/Namesia/actions/runs/46304635566/artifacts/15327328258), HEAD `3ca279fe8a6cf0e449bc51fbbdc1ea4f858b9e61` : accueil compact avec placeholder « Rechercher », catalogue compact avec « Rechercher un prénom », état vide Favoris raccourci et accès public sans compte explicite, fiche avec cœur seul et Snackbar. Les captures couvrent 320 px, clair/sombre et bureau ; les états de compte authentifiés ne sont pas disponibles dans la Preview.

