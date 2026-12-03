# Architecture — Namesia

- **Statut :** architecture cible retenue pour la V1
- **Version :** 4.36
- **Mis à jour le :** 2026-12-03 08:43:37 (Europe/Paris)

## Structure de la page

Le layout racine utilise une colonne flex de hauteur minimale égale à la fenêtre. La zone applicative répartit verticalement le contenu principal et le pied de page : le contenu absorbe l'espace libre sur une page courte, tandis que les pages longues conservent leur défilement naturel. La position du pied de page ne dépend ni d'une hauteur arbitraire du contenu ni d'un positionnement fixe.

## 1. Besoin réel

Namesia publie un catalogue de fiches de prénoms. Le contenu est généré en dehors de l'application, soit par une API de modèle, soit dans une conversation avec un assistant. Il est ensuite fourni à Namesia sous la forme d'un JSON conforme au contrat du projet.

Namesia n'intègre pas actuellement de moteur de génération, de collecte documentaire ni de vérification factuelle. L'application importe, conserve, prévisualise et publie le contenu. La génération par IA ne constitue pas une validation de l'exactitude.

## 2. Architecture retenue

```mermaid
flowchart TD
  A["Conversation avec un assistant ou API IA externe"] --> B["JSON conforme au schéma Namesia"]
  B --> C["Administration privée /admin"]
  C --> D["Validation du contrat et prévisualisation"]
  D --> E["API Next.js protégée"]
  E --> F["Supabase Auth + contrôle admin"]
  E --> G["Fonctions SQL transactionnelles"]
  G --> H[("PostgreSQL / Supabase")]
  H --> I["Lecture des fiches publiées"]
  I --> J["Site public Next.js"]
```

Le fournisseur IA est volontairement hors du périmètre applicatif. Il n'existe pas de raison actuelle d'ajouter un adaptateur multi-fournisseurs, un orchestrateur de génération ou une file de traitements.

## 3. Responsabilités

### Production du contenu
- Génération réalisée à l'extérieur de Namesia, par API ou conversation.
- La sortie attendue est un JSON strict conforme à schemas/fiche-prenom.schema.json.
- Le modèle ne choisit jamais le statut de publication.
- Aucun champ de source, référence, preuve ou vérification n'appartient au contrat.

### Comptes et administration
- Un seul système Supabase Auth par adresse e-mail et mot de passe sert les visiteurs et les administrateurs. Le parcours public est disponible sur `/compte` ; la connexion, l'inscription, la confirmation d'adresse et la récupération de mot de passe utilisent le même client navigateur partagé.
- Les formulaires de compte imposent 8 caractères minimum, une majuscule et un chiffre ; la limite Supabase Auth de 72 octets UTF-8 est vérifiée. Le minimum de longueur peut être appliqué côté Supabase Auth. Ses préréglages de composition ne permettent pas d'exiger exactement une majuscule et un chiffre sans aussi imposer une minuscule ; la règle exacte est donc contrôlée dans le formulaire et peut être contournée par un appel direct à l'API Auth.
- La vérification HIBP n'est pas activée et n'est pas un prérequis ; Namesia n'impose pas de passage à Supabase Pro. Cette décision est un compromis explicite et ne vaut pas déclaration de conformité complète au NIST.
- Les réponses de connexion et de récupération restent génériques pour limiter l'énumération des comptes. Supabase Auth fournit les limites de débit des endpoints d'authentification ; les paramètres de production doivent être vérifiés.
- Les sessions sont gérées par `@supabase/ssr` dans des cookies de même origine (`SameSite=Lax`, `Secure` en production) avec le flux PKCE. Ces cookies ne sont pas `HttpOnly`, car le client navigateur Supabase doit les lire ; la prévention des XSS reste donc essentielle. Les routes API lisent la session depuis les cookies et vérifient l'identité avec `auth.getUser()` avant de réévaluer les droits administrateur côté serveur ; aucun jeton Bearer n'est transmis manuellement par l'interface. Les mutations administrateur exigent un `Origin` identique à l'origine de la requête. Le navigateur ne décide jamais du rôle.
- Les comptes ordinaires n'ont aucun droit d'administration. L'attribution du droit administrateur reste une opération privée explicite dans `private.admin_users`, séparée de l'identité Auth et inaccessible aux métadonnées modifiables par l'utilisateur.
- Les comptes administrateurs existants conservent leur identifiant Auth et leur autorisation ; ils doivent définir leur premier mot de passe via le parcours « Mot de passe oublié ».
- L'annuaire `/admin/accounts` ouvre une vue `/admin/accounts/[id]` des commentaires et notes d'un compte. La route API `GET /api/admin/accounts/[id]/contributions` utilise `requireAdmin`, valide l'UUID et la pagination, désactive le cache et appelle une RPC `SECURITY INVOKER` dont l'implémentation privée vérifie une seconde fois `private.admin_users`. La réponse n'inclut aucun identifiant Auth ni e-mail ; le booléen `accountExists` distingue un compte supprimé d'un compte existant sans contribution.
- Les profils communautaires sont facultatifs et privés par défaut. Le membre choisit un pseudonyme unique depuis `/compte/profil` et active séparément sa visibilité ; aucune adresse e-mail, identité civile, avatar ou biographie n'est publiée. Les commentaires ne renvoient vers `/membres/[handle]` que si le membre a activé cette visibilité. La désactivation retire les liens sans supprimer les commentaires ; la suppression du compte efface le profil en cascade.
- Les clients serveur, navigateur et administrateur sont typés avec `Database`, généré depuis le schéma PostgreSQL actif dans `lib/supabase/database.types.ts`. Les relations, colonnes et RPC sont contrôlées à la compilation.
- `lib/supabase/config.ts` est l'unique frontière de configuration publique : elle exige l'URL et la clé, valide l'origine et impose HTTPS en production et réserve HTTP aux hôtes loopback en développement.
- Import d'un fichier JSON ou d'un contenu collé, validation du contrat, prévisualisation et publication explicite en opérations distinctes.

- La section « Informations institutionnelles » de `/admin` enregistre un brouillon privé. `GET/PATCH/POST/DELETE /api/admin/settings/institutional` passent par `requireAdmin` ; les wrappers `get_admin_institutional_settings`, `save_admin_institutional_settings`, `publish_admin_institutional_settings` et `unpublish_admin_institutional_settings` sont `SECURITY INVOKER` et délèguent à des fonctions privées qui revérifient `auth.uid()`, `private.admin_users` et l'origine de production. Les Previews ne peuvent ni lire le brouillon ni publier.
- La migration `20261203072829_publish_institutional_content` ajoute une publication explicite et réversible. Elle exige une confirmation, la complétude des 21 champs requis et une paire DPO cohérente, puis copie une liste blanche de 25 champs dans `published_content`. Le brouillon reste indépendant du snapshot public. Les pages `/a-propos`, `/mentions-legales` et `/confidentialite` lisent exclusivement `get_public_institutional_content()` ; elles restent non indexables tant que leurs champs requis ne sont pas présents, et le sitemap n'inclut que les pages complètes publiées. Les exemples du formulaire ne sont jamais persistés. L'issue humaine #430 reste ouverte : aucune donnée éditeur ou pratique réelle n'est inventée et la complétude technique ne vaut pas validation juridique.

### Sauvegarde et restauration du catalogue
- L’administration peut exporter toutes les identités, versions et associations dans le format JSON versionné 1.0.
- La restauration accepte uniquement ce format et ajoute les slugs absents. Un slug déjà présent est ignoré dans son intégralité : aucune version existante n’est remplacée, fusionnée ou supprimée.
- La restauration est une transaction SQL atomique ; elle conserve les numéros de version, statuts, dates de création/publication, contenus et ordre des associations. Les identifiants internes sont recréés et les données personnelles sont exclues de la sauvegarde.
- La route serveur impose la session administrateur, une taille maximale de 5 Mo et `Cache-Control: private, no-store`. La fonction privée `SECURITY DEFINER` revérifie le rôle et l’origine de production ; son wrapper public reste `SECURITY INVOKER`.

### Mesure agrégée de la recherche
- La recherche publique reste exécutée côté navigateur ; après 500 ms sans modification, le catalogue enregistre uniquement un type d’événement agrégé : recherche effectuée, zéro résultat exact ou reformulation après un zéro résultat. Un clic sur une fiche depuis une recherche est également compté.
- La requête de mesure ne contient jamais le terme saisi. Le navigateur n’envoie ni cookie ni référent ; aucun identifiant de compte, adresse IP, session ou parcours n’est conservé par Namesia.
- L’API accepte uniquement les quatre événements prévus depuis l’origine canonique de production. La fonction SQL privée vérifie à nouveau l’origine et incrémente un compteur quotidien UTC plafonné.
- Le Worker applique avant Supabase le binding Rate Limiting natif de Cloudflare : 120 événements par 60 secondes et par localisation, avec la clé constante `search-metrics`. Un refus renvoie 429 et abandonne uniquement la mesure, jamais la recherche du visiteur. La limite est approximative et n'est pas une garantie antifraude.
- Tous les appels, y compris les appels directs à la RPC Supabase avec la clé publishable, passent aussi par le compteur global `private.search_metrics_rate_limit` plafonné à 300 événements par minute. La RPC directe contourne le Worker mais pas le plafond PostgreSQL ; un client peut toutefois consommer l'enveloppe commune et influencer les compteurs. Le compteur ne conserve aucun identifiant et n'a aucun accès direct via RLS.
- La route mappe l'erreur SQL `P0001` vers HTTP 429 pour la seule mesure ; la recherche du catalogue continue même lorsque le compteur global est saturé.
- Le compteur SQL cesse également toute mise à jour une fois le plafond quotidien atteint.
- Le tableau administrateur lit uniquement les totaux et la série agrégée des 30 derniers jours via une RPC réservée aux administrateurs. Les données servent à repérer les recherches sans résultat et les reformulations, sans établir de profil individuel.

### API et base de données
- Routes Next.js côté serveur pour les opérations administratives.
- Vérification du jeton Supabase et de l'autorisation par RPC sur chaque requête.
- Fonctions SQL transactionnelles pour créer une version et publier une version.
- Les fonctions de création et de publication restent SECURITY INVOKER et respectent RLS. Les exceptions SECURITY DEFINER sont confinées au schéma privé, avec search_path fixe, droits d'exécution limités et périmètre vérifiable (triggers, lecture du commentaire propre, agrégats publics et statistiques administrateur).
- Aucune clé privilégiée Supabase dans le navigateur.
- Les visiteurs disposent uniquement de la lecture des identités ayant une version publiée et de ces versions publiées.
- `public.user_profiles` est protégée par RLS ; les clients ne lisent jamais la colonne `user_id` et ne disposent d'aucun privilège direct d'insertion ou de modification. Les membres authentifiés ne lisent directement que leur propre ligne ; `get_public_profile(text)` sert les lectures publiques par pseudonyme sans identifiant Auth. La RPC `save_my_public_profile` passe par une fonction privée qui vérifie la session et l'origine de production. Les RPC de lecture des profils et commentaires publics ne retournent que des pseudonymes et commentaires publiés sur des fiches publiées.
- `public.user_favorites` conserve les favoris personnels dans une table exposée avec RLS activée. Les policies `SELECT`, `INSERT` et `DELETE` vérifient `auth.uid() = user_id` ; l'insertion exige également que le prénom possède une version publiée. Le privilège SQL `INSERT` est limité aux colonnes `user_id` et `name_id`, tandis que `created_at` est fourni par PostgreSQL. La clé primaire `(user_id, name_id)` empêche les doublons. Les suppressions de compte et de prénom déclenchent les cascades correspondantes.

- public.name_ratings conserve une note unique par compte et prénom publié ; RLS ne laisse lire que la note propre au membre et les agrégats sont exposés par get_name_rating_summary(uuid).
- public.name_comments conserve les propositions avec statut de modération. Les visiteurs anonymes ne lisent que les commentaires publiés sur une fiche publiée ; les colonnes d'identité ne sont pas accordées aux clients. Le membre lit son commentaire personnel via get_my_name_comment(uuid).
- public.name_comment_reports conserve les signalements authentifiés, uniques par commentaire et membre. Les administrateurs traitent les commentaires et signalements via /api/admin/community, protégé par requireAdmin, RLS et le contrôle de l'origine de production. La file de modération utilise des pages de 100 lignes, des compteurs exacts et un ordre stable par date puis identifiant ; les commentaires et signalements sont chargés indépendamment afin de ne pas tronquer les files.
- Le rejet d'un commentaire signalé passe par `public.reject_name_comment_report(uuid)`, RPC `SECURITY INVOKER` réservée aux administrateurs et à l'origine de production. Elle verrouille le signalement puis met à jour le commentaire et le signalement dans une transaction unique ; les deux écritures réussissent ensemble ou sont annulées ensemble. Le contrôle d'origine utilise `IS DISTINCT FROM TRUE` pour refuser explicitement une valeur absente ou `NULL`.
- /api/admin/analytics appelle get_namesia_admin_analytics(). La fonction interne vérifie le rôle dans private.admin_users et ne retourne que des métriques agrégées et des classements de prénoms ; aucun e-mail, identifiant Auth, adresse IP ou suivi de pages vues.
- Les contributions membres et les mutations de modération sont refusées hors de l'origine de production, y compris en Preview. Les fonctions de lecture restent disponibles en Preview.

### Site public
- Rendu serveur Next.js, dynamique pour ne pas dépendre de la disponibilité ou du schéma Supabase pendant le build.
- Shell applicatif Material 3 Fidelity : barre supérieure commune, navigation basse sur fenêtres compactes (largeur ou hauteur) et rail latéral fixe de 80 px sur fenêtres medium/expanded. Les quatre destinations publiques sont partagées entre les deux modes ; les rôles d'interface proviennent du schéma Fidelity ; un schéma Rainbow indépendant fournit des couleurs tonales stables aux catégories éditoriales, avec le rôle on-container correspondant pour leurs badges et leurs libellés. Les deux schémas clair/sombre sont calculés par `lib/material-theme.ts` avec Material Color Utilities depuis la source Google Blue `#0B57D0` (`baseline_primary_600` de Chromium Android), choix de marque explicite et non baseline AndroidX par défaut ; le même résultat alimente le CSS du `<head>` au rendu serveur et le fournisseur client lors des changements de préférence. Fidelity et Rainbow utilisent explicitement ColorSpec 2021 (version de l'algorithme de couleur, pas version de M3) ; les rôles système absents font échouer le calcul au lieu d’être ignorés.
- Les composants de présentation Material 3 sont centralisés dans `components/material3/` et portent les noms AndroidX officiels. `Card` exige le choix explicite de son élément racine via `as` et de son état interactif : aucune balise ou interaction implicite ne masque la sémantique du contexte. Les composants comprennent : `AlertDialog`, `Button`, `IconButton`, `IconToggleButton`, `Checkbox`, `SearchBar`, `FilterChip`, `InputChip`, `Snackbar`, `TopAppBar`, `NavigationBar` et `NavigationRail`. `AlertDialog` encadre la confirmation de la publication publique d'une fiche avec le dialogue natif modal et les actions TextButton M3. Ce sont des ports React/HTML explicites des contrats AndroidX Compose Material 3 1.5.0, pas des wrappers de présentation aux noms Namesia. Les composants de catalogue exposent des props anglaises (`names`, `initialSearch`, `initialGender`, `initialLetter`, `initialVisibleCount`, `syncUrl`) ; les favoris et le comparateur utilisent également des contrats anglais (`names`, `initialSearch`, `initialGender`, `initialSort`, `initialSelection`). `RelatedNames` reçoit `returnContext`. Les routes et paramètres publics français restent inchangés. Les compositions métier sont séparées dans `components/features/` (`FavoriteButton`, `FavoritesList`, `FavoritesProvider`, `NameSearch`, `NamePopularityCard`, `FeaturedNames`, `RelatedNames`, `RandomDiscovery`, `NameComparator`, `ComparisonSelection`, `ShareLink`, `GenderIcon`, `NameCommunity`, `ProfileSettings`, `AdminAccessGate`, `AdminCommunityClient`, `AdminAnalyticsClient`, `AdminAccountContributionsClient`) et réutilisent ces composants sans redéfinir leurs états. Le module `lib/names.ts` expose le domaine `Name`, son index `NameIndexEntry` et les lectures `getNamesIndex`, `getNameBySlug`, `getNamesBySlugs` et `getNamesSitemap` ; le moteur sans état de normalisation, pertinence, distance et suggestions est isolé dans `lib/name-search.ts`. Le type `NameGender` définit les valeurs de genre du domaine. La correspondance exhaustive est centralisée dans `lib/gender-icons.ts` ; `GenderIcon` la rend avec un nom accessible. Les cartes de découverte restent purement navigables ; les actions de favori et de comparaison sont concentrées sur la fiche, tandis que le comparateur utilise le composant `Checkbox` M3 pour sa sélection contrôlée. Les sélecteurs restent des éléments HTML `select` natifs, stylés par les tokens M3 ; les sélecteurs de fichiers JSON des favoris et de l'administration restent natifs pour déléguer l'accès aux fichiers au navigateur. AndroidX Compose ne définit pas de composant `Select` et le navigateur conserve son interaction native. Le registre `components/material3/Icon.tsx` centralise les tracés Google Material Symbols Rounded 400, embarqués localement. L'échelle typographique Material 3 est centralisée dans `styles/material3/tokens.css`, utilise Roboto et applique les tokens `--md-sys-typescale-*` directement sur les éléments HTML sémantiques ; aucune pile de substitution ni couche `Typography` parallèle n'est ajoutée. Les rôles Fidelity/Rainbow sont calculés par `lib/material-theme.ts`, sans alias ni fallback CSS.
- Frontière d’erreur globale `app/error.tsx` pour les erreurs de rendu des pages : message compréhensible, référence technique éventuelle, tentative de rechargement du segment et retour à l’accueil ; l’erreur est journalisée côté navigateur sans exposer sa trace à l’utilisateur.
- Lecture des fiches publiées uniquement.
- La page `/tendances` présente les deux top 10 Insee 2025 à partir d'un snapshot typé versionné. Les fiches Namesia publiées sont liées directement ; les autres entrées restent visibles sans URL interne. Les cinq fiches du catalogue concernées affichent une carte de popularité avec rang et effectif arrondi.
- La recherche compacte de l'accueil affiche au plus six résultats pour rester un aperçu ; dès que d'autres correspondances existent, un lien ouvre le catalogue avec le terme déjà saisi afin de retrouver l'ensemble des résultats sans ressaisie.
- Recherche du catalogue synchronisée avec les paramètres q, genre et lettre de l'URL ; ces valeurs sont validées contre les filtres disponibles, restaurées à l'ouverture du lien et mises à jour sans créer d'entrée d'historique à chaque frappe. Le paramètre limite conserve aussi le nombre de résultats déjà révélés par lots de 24, à l'ouverture d'un lien et au retour d'une fiche ; toute modification de recherche ou de filtre revient à 24 et retire ce paramètre. L'URL canonique reste /prenoms pour éviter l'indexation de combinaisons de filtres. Une action de partage reconstruit un lien avec une liste blanche des seuls paramètres q, genre, lettre et limite ; aucun paramètre de navigation ou inconnu n'est transmis.
- Les pages d'accueil, de catalogue, de favoris et le sitemap utilisent un index léger (identité, nom, initiale et genre) ; les rubriques éditoriales ne sont chargées que pour les fiches et outils qui les affichent. Cet index est lu par pages demandées de 500 lignes avec `range()` et un ordre stable (`display_name`, puis `id`). Le premier appel demande un compte exact obligatoire et valide ; son absence, son invalidité ou une incohérence avec les lignes reçues interrompt explicitement la lecture. Chaque entrée de l'index vérifie également qu'elle possède exactement une version publiée et une date de publication valide ; une incohérence bloque le chargement au lieu d'exposer un lien vers une fiche détaillée invalide. Les offsets suivants avancent du nombre de lignes réellement reçues, même si le plafond de réponse configuré est inférieur à 500. Une page courte ne prouve jamais à elle seule que le catalogue est complet. Les suggestions de fiches réutilisent ce même index paginé au lieu de lancer une seconde lecture non paginée. La recherche et la vitrine d'accueil ne transfèrent donc pas les textes complets au navigateur.
- Vitrine de trois prénoms sur l'accueil, issue d'un échantillon réparti sur le catalogue alphabétique et décalé chaque jour en UTC ; les cartes affichent le nom, son initiale, le pictogramme de genre et l'accès à la fiche. L'échantillon s'adapte aux catalogues de moins de trois fiches et ne modifie jamais l'ordre du catalogue ni les résultats de recherche.
- Découverte aléatoire déclenchée depuis un composant client de l'accueil, à partir de la liste de fiches déjà chargée côté serveur ; le choix reste en mémoire dans le composant et évite la sélection précédente si plusieurs prénoms sont disponibles. Le résultat associe le prénom tiré au sort à son pictogramme de genre accessible et à un lien vers sa fiche, où les actions de favori et de comparaison sont disponibles.
- **Historique privé (PR #451) :** les consultations sont enregistrées uniquement après activation explicite, dans `public.user_name_history`, liée au compte et protégée par RLS. L'historique est synchronisé entre appareils, plafonné à 1 000 fiches et conservé 30 jours avec purge quotidienne à 03:00 UTC. L'utilisateur peut supprimer une entrée ou tout l'historique ; aucune visite n'est stockée localement et les anciennes clés locales ne sont pas migrées. L'index `user_name_history_name_id_idx(name_id)` accélère les recherches par prénom et les suppressions en cascade.
- **Favoris liés au compte (issue #404) :** `public.user_favorites` stocke les associations entre un utilisateur Auth et un prénom. La table est protégée par RLS ; chaque compte ne peut lire, ajouter et retirer que ses propres favoris, et l'ajout est limité aux prénoms publiés. Le navigateur utilise le client Supabase public avec la session de l'utilisateur, sans clé privilégiée. L'ancien stockage local des favoris est supprimé sans migration : les anciennes sélections ne sont pas récupérées. Les imports et exports JSON restent disponibles pour les sauvegardes explicites des favoris du compte.
- Les favoris sont persistés côté serveur et isolés par RLS. L'historique est disponible aux membres qui l'activent explicitement ; il reste privé et n'est jamais stocké localement. L'exploration, la recherche, la lecture et le partage des fiches restent libres sans compte. Les fonctions personnelles nécessitent une connexion, sans sollicitation bloquante à l'exploration.
- Accès au comparateur depuis une fiche via le paramètre d'URL `prenoms`, qui préselectionne le slug et laisse l'utilisateur choisir les autres prénoms publiés dans le comparateur. La sélection, limitée à trois prénoms, est gérée par le composant `Checkbox` M3 et ses puces de retrait ; elle est transmise par le même paramètre d'URL, sans stockage durable. Les cartes du catalogue, des favoris et des suggestions ne proposent pas d'action de comparaison.
- Les fiches comparées sont présentées dans un tableau HTML sémantique : chaque critère occupe une ligne et chaque prénom une colonne, ce qui aligne les informations pour une lecture croisée. Sur les écrans étroits, le tableau conserve une largeur minimale et son conteneur permet le défilement horizontal au clavier comme au pointeur ; la colonne des critères reste visible pendant ce défilement.
- Suggestions de découverte limitées à trois autres prénoms publiés du même genre. La fiche ne recharge pas l'index complet du catalogue : elle compte les candidats publiés du même genre, puis lit une fenêtre de 64 identités au maximum, déterminée de façon stable par le slug de la fiche et dans un ordre UUID stable. Les trois suggestions sont choisies dans cet échantillon par un score déterministe calculé à partir du slug de la fiche et de chaque candidat ; elles varient d'une fiche à l'autre et restent stables tant que le catalogue ne change pas. Ce compromis borne le transfert de données et le tri côté serveur, sans prétendre sélectionner les trois meilleurs prénoms du catalogue entier. Le genre est le seul critère éditorial ; aucune similarité étymologique ou culturelle n'est sous-entendue. Seul l'index léger est utilisé (identité, nom, initiale et genre), jamais les contenus éditoriaux des fiches suggérées. Chaque carte est une surface de navigation vers la fiche et n'embarque aucune action de favori ou de comparaison.
- Partage d'une fiche par l'API native du navigateur, avec copie du lien lorsque cette API n'est pas disponible.
- Comparateur client de deux à trois fiches : le sélecteur utilise l'index léger et les rubriques éditoriales sont chargées à la demande uniquement pour les deux ou trois slugs sélectionnés, via une route publique qui valide strictement les paramètres et ne retourne que les fiches publiées. Cette réponse non personnalisée est mise en cache 30 secondes par le navigateur et 1 minute par les caches partagés, avec une fenêtre de revalidation différée d'une minute ; les erreurs ne sont pas mises en cache explicitement. Les slugs sélectionnés sont synchronisés dans l'URL, sans stockage permanent ; le lien partagé ne conserve que ce paramètre de sélection. La page reste non indexée. La recherche normalise accents, casse et séparateurs internes (espaces, tirets, apostrophes) et applique le même classement par pertinence que le catalogue (correspondance exacte, préfixe, puis occurrence la plus proche du début du prénom). Lorsqu'aucune correspondance exacte n'existe et que la recherche comporte au moins quatre caractères, il réutilise le calcul commun de suggestions proches du catalogue (une modification, ou deux à partir de huit caractères), limité à cinq résultats. Un lien vers chaque fiche complète transmet les slugs sélectionnés comme contexte de retour ; le fil d'Ariane et le lien de bas de fiche ramènent au comparateur avec la sélection restaurée. Ce contexte n'est pas ajouté à l'URL canonique et n'est pas stocké durablement. Les prénoms sélectionnés restent visibles dans une liste dédiée, avec retrait individuel même s'ils ne figurent pas dans le lot actuellement affiché ou ne correspondent plus à la recherche en cours. Le sélecteur affiche 24 choix au départ, puis révèle les suivants par lots de 24 ; une nouvelle recherche repart du premier lot.
- Images Open Graph générées à la demande depuis les fiches publiées, dans le runtime Node.js pour conserver le client Supabase serveur ; aucune image ni donnée éditoriale supplémentaire n'est stockée.
- Sitemap dynamique construit depuis les fiches publiées ; chaque URL de fiche expose `lastModified` à partir de `name_profiles.published_at`, date réelle de publication de la version immuable (jamais une date de génération inventée). La lecture est paginée avec compte exact, ordre stable et validation explicite des dates. robots.txt exclut les routes API, mais laisse `/admin` explorable afin que les robots puissent lire sa directive `noindex, nofollow`.
- Métadonnées canoniques fondées sur NEXT_PUBLIC_SITE_URL obligatoire et validée ; aucune origine de secours ni date de mise à jour inventée.
- Données structurées Schema.org pour le site, le catalogue et les fiches ; aucune date, popularité ou affirmation non disponible n'est ajoutée.
- `lib/site-url.ts` centralise l'origine canonique ; `lib/json-ld.ts` sérialise les données structurées en échappant les chevrons.
- La génération des fichiers d'indexation ne modifie pas les contrôles d'accès ; le domaine de production est public. Les Workers Previews Cloudflare sont également publiques sur `workers.dev`, reçoivent `X-Robots-Tag: noindex` et désactivent l'interface ainsi que les routes d'administration.
- Pas d'appel à un modèle IA lors de l'affichage.
- Initiale calculée à partir du nom affiché ; elle n'est pas stockée.
- Mention visible indiquant que le contenu est généré par IA et peut comporter des erreurs.
- La recherche du catalogue normalise accents, casse et séparateurs internes (espaces, tirets, apostrophes), applique les filtres de genre et d'initiale, puis classe les résultats par pertinence : correspondance exacte, préfixe, puis occurrence la plus proche du début du prénom ; les correspondances de même rang et de même position conservent l'ordre alphabétique français. Les liens vers une fiche depuis les résultats et suggestions transportent les critères actifs dans des paramètres de retour dédiés ; le fil d'Ariane, le lien de retour et les suggestions suivantes reconstruisent une URL de catalogue avec q, genre et lettre. Ces paramètres de navigation ne changent ni l'URL canonique de la fiche ni ses métadonnées de partage. Les cartes de résultats et les suggestions affichent le genre de chaque prénom pour donner un repère sans ouvrir la fiche. Si aucun résultat normal n'existe et que le terme compte au moins quatre caractères, le client calcule une distance de Levenshtein bornée une seule fois par prénom candidat, sur les caractères Unicode et dans une bande de largeur proportionnelle à la tolérance (une ou deux modifications), puis affiche au plus cinq suggestions proches triées par distance et ordre alphabétique, sans ignorer les filtres actifs. Le catalogue n'affiche initialement que 24 résultats et permet d'en révéler 24 supplémentaires à la demande ; les filtres et la recherche repartent du premier lot. La liste filtrée peut être copiée en texte brut, avec tous les résultats dans leur ordre de pertinence, au-delà du lot affiché. Son retour est effacé dès que la recherche ou un filtre change ; une réponse asynchrone issue de l’ancienne sélection est ignorée.

## 4. Modèle de données

Le stockage métier est relationnel. L'identité stable des prénoms, les versions éditoriales, les associations symboliques et les favoris liés aux comptes sont décrits dans [DATA-MODEL.md](DATA-MODEL.md). Ce document d'architecture ne duplique pas le détail des tables, colonnes, index, contraintes et policies RLS.

## 5. Publication et historique

- Une nouvelle importation crée une nouvelle version en brouillon.
- Une version publiée n'est jamais modifiée en place.
- La publication est explicite et transactionnelle.
- Une seule version est publiée par prénom à un instant donné.
- La version publiée précédente passe à archive.
- Le statut de publication est une donnée Namesia, jamais un champ contrôlé par le JSON entrant.

## 6. Sécurité

Les frontières de sécurité reposent sur plusieurs contrôles complémentaires : identité Supabase Auth, autorisation administrateur séparée, vérifications serveur, RLS et privilèges SQL minimaux. Aucune clé privilégiée n'est exposée au navigateur.

Les règles opérationnelles de base et d'authentification sont décrites dans [SUPABASE.md](platform/SUPABASE.md) ; les en-têtes HTTP, protections navigateur et courses de session sont détaillés dans [WEB-SECURITY.md](platform/WEB-SECURITY.md).

## 7. Choix écartés pour la V1

| Option | Décision | Motif |
|---|---|---|
| Génération IA intégrée au site | Écartée | La génération a lieu en amont ; l'import JSON suffit |
| Une table par rubrique de texte | Écartée | Les rubriques ne sont pas exploitées indépendamment |
| Sources et références éditoriales | Écartées | Les fiches sont générées en amont ; Namesia importe le JSON sans workflow documentaire |
| Table dédiée aux associations symboliques | Retenue | Données répétables et filtrables, liées à une version |
| Historique de versions | Conservé | Permet de remplacer et restaurer un contenu sans écraser l'historique |
| Microservices / orchestrateur | Écartés | Complexité sans besoin démontré |
| Clé privilégiée dans le navigateur | Interdite | Risque de compromission des données |

## 8. Import et schéma en production

Le JSON est un contrat d'échange à l'import, pas le format de stockage des fiches. L'API valide le document puis crée atomiquement une version brouillon et ses associations ; la publication reste une opération distincte et explicite.

Le modèle relationnel et les migrations appliquées sont documentés dans [DATA-MODEL.md](DATA-MODEL.md) et [SUPABASE.md](platform/SUPABASE.md). La production des fiches, la validation du contrat JSON et le processus d'import sont décrits dans [AI-GENERATION-PIPELINE.md](AI-GENERATION-PIPELINE.md).

## 9. Stack

- Next.js App Router, React et TypeScript.
- Runtime Node.js 26.13.1, défini dans `.nvmrc` et vérifié par GitHub Actions ; les types Node 26 suivent cette branche et npm refuse les runtimes incompatibles via `engine-strict`.
- Supabase Auth et PostgreSQL.
- JSON Schema comme contrat d'échange ; validation TypeScript à la frontière de l'API.
- Les cartes Open Graph chargent localement `assets/fonts/Roboto-Regular.ttf.base64` depuis le runtime Node ; le fichier TTF est distribué sous licence Apache 2.0 avec sa notice dans `licenses/Roboto-Apache-2.0.txt`. Le décodage en mémoire évite un appel réseau au moment de générer les aperçus.
- GitHub Actions pour les contrôles des PR, le build OpenNext, les previews Cloudflare, le déploiement Cloudflare et les smoke tests HTTP.
- Cloudflare Workers avec OpenNext pour l'hébergement de production.
- Vercel est conservé temporairement comme retour arrière ; ses previews restent désactivées.

## 10. Déploiement et retour arrière

Cloudflare Workers est la cible de production actuelle. OpenNext construit l'application Next.js pour le Worker `namesia`. Seule la branche `main` déclenche le déploiement de production ; les PR internes peuvent obtenir une Preview isolée, sans sessions ni données privées de production. Les Previews sont indexées comme `noindex` et supprimées à la fermeture de la PR.

Les déclencheurs, contrôles, permissions et étapes de validation sont détaillés dans [GITHUB-ACTIONS.md](platform/GITHUB-ACTIONS.md) et [CLOUDFLARE-WORKERS.md](platform/CLOUDFLARE-WORKERS.md). Les variables et secrets sont décrits dans [ENVIRONMENTS-AND-SECRETS.md](platform/ENVIRONMENTS-AND-SECRETS.md).

Une configuration Vercel résiduelle est encore mentionnée dans les anciens documents et scripts. Elle ne doit pas être considérée comme le chemin actif de production ni supprimée avant vérification indépendante des DNS, du domaine et des intégrations éventuelles.
