# Modèle de données — Namesia

- **Statut :** modèle cible retenu pour la V1
- **Version :** 2.29
- **Mis à jour le :** 2026-12-03 08:43:37 (Europe/Paris)

## 1. Principes

Le besoin réel est de stocker un catalogue de prénoms et des versions de fiches éditoriales importées en JSON.

Le modèle de stockage est relationnel. Le JSON est uniquement le contrat d'échange avec le générateur et l'API d'import : il est validé, puis décomposé en colonnes et lignes dans une transaction SQL unique. Aucune colonne ne conserve le document complet.

## 2. Tables métier

### names

Identité stable d'un prénom.

| Colonne | Rôle |
|---|---|
| id | UUID, clé primaire |
| slug | Identifiant URL unique et stable |
| display_name | Graphie affichée |
| gender | feminin, masculin, mixte ou inconnu |
| created_at | Date de création |

L'initiale est calculée depuis display_name. Un booléen de publication n'est pas stocké ici : la publication appartient à une version de fiche. Dès la création, slug, display_name et gender sont stables : un import de contenu ne peut pas les modifier. Un renommage éventuel devra être une opération administrative dédiée.

### name_profiles

Une ligne représente une version complète d'une fiche.

| Colonne | Rôle |
|---|---|
| id | UUID, clé primaire |
| name_id | Référence à names.id |
| version | Numéro croissant par prénom |
| schema_version | Version du contrat JSON reçu à l'import |
| introduction | Présentation courte, colonne texte |
| origin_text | Origine, colonne texte nullable |
| history_text | Histoire, colonne texte nullable |
| usage_text | Usages et variantes, colonne texte nullable |
| status | brouillon, publie ou archive |
| created_at | Date d'import |
| published_at | Date de publication, nulle tant que la version n'a jamais été publiée |

Contraintes :
- unicité de (name_id, version) ;
- version strictement positive ;
- introduction est non vide ;
- les longueurs maximales des rubriques sont contrôlées ;
- une version publiée possède une date de publication ;
- au plus une version publiée par prénom ;
- une version publiée n'est jamais écrasée.

### name_profile_associations

Une ligne par association symbolique d'une version de fiche. Cette séparation permet de filtrer par catégorie ou valeur sans parcourir un document JSON.

| Colonne | Rôle |
|---|---|
| id | UUID, clé primaire |
| profile_id | Référence à name_profiles.id |
| position | Ordre éditorial dans la fiche |
| category | Catégorie filtrable |
| value | Valeur ou association filtrable |
| context_note | Explication éditoriale |

Les rubriques textuelles restent des colonnes de `name_profiles` : une table supplémentaire par paragraphe n'apporterait rien. Une fiche publiée est immuable : toute correction ou enrichissement crée une nouvelle ligne versionnée, puis archive l'ancienne lors de la publication explicite. Les associations sont copiées vers la nouvelle version lorsqu'elles restent pertinentes. Les associations ont leur table car elles sont répétables, structurées et potentiellement filtrables. Les index ne sont pas ajoutés par anticipation sur chaque colonne : ils seront choisis à partir des filtres réellement proposés et des volumes observés. La recherche plein texte pourra utiliser un index dédié lorsqu'elle fera partie du besoin produit.

### private.search_metrics_daily

Compteurs anonymes et agrégés de qualité de recherche, regroupés par jour UTC et type d’événement.

| Colonne | Rôle |
|---|---|
| `metric_date` | Jour UTC du compteur |
| `event_type` | `search_performed`, `search_zero_results`, `search_result_clicked` ou `search_reformulated` |
| `event_count` | Compteur entier plafonné à 1 000 000 par jour et événement |
| `updated_at` | Dernière incrémentation |

La clé primaire est `(metric_date, event_type)`. RLS est activé et aucun droit de lecture ou d’écriture directe n’est accordé à `anon` ou `authenticated`. La fonction privée d’incrémentation vérifie l’origine de production et ne reçoit que le type d’événement. La RPC de lecture renvoie 30 jours agrégés et exige un compte présent dans `private.admin_users`. Aucun terme de recherche, identifiant utilisateur, adresse IP, cookie, session ou URL consultée n’est stocké.

### private.search_metrics_rate_limit

Compteur global de limitation, indépendant de tout visiteur. Une ligne unique conserve la minute UTC courante, le nombre d'événements acceptés et l'heure de mise à jour. Le plafond est de 300 appels par minute pour l'ensemble des événements, y compris les appels directs à la RPC publique. RLS est activé, une politique refuse tout accès direct et aucun privilège n'est accordé à `anon` ou `authenticated`. Aucune adresse IP, session, cookie, compte ou empreinte n'est enregistrée.

### Sauvegarde et restauration du catalogue

Le format de sauvegarde JSON `1.0` contient les identités de prénoms, toutes les versions, leurs statuts, leurs dates, les contenus éditoriaux et les associations dans leur ordre d’origine. Il exclut les identifiants internes, les comptes, les contributions personnelles et les métadonnées privées de génération.

La restauration est strictement additive et transactionnelle : un slug déjà présent entraîne l’ignorance de tout ce prénom sauvegardé, sans fusion ni écrasement ; les slugs absents sont recréés avec leurs versions et statuts conservés. Les identifiants UUID sont régénérés. Une sauvegarde invalide ou une erreur sur une seule version annule toute l’opération. L’accès est réservé à un administrateur depuis l’origine de production ; le fichier est limité à 5 Mo côté API.

### private.admin_users

Affectation du droit administrateur à un compte Supabase Auth ordinaire. La table réside dans le schéma PostgreSQL privé, qui n'est pas exposé par la Data API.

- user_id : clé primaire et référence à auth.users.id ;
- created_at : date d'attribution du droit.

Cette table ne stocke aucun mot de passe et ne constitue pas un second système d'identité : Supabase Auth gère l'identité et la session, tandis que `private.admin_users` représente uniquement l'autorisation d'administrer le catalogue. Un compte qui n'y figure pas reste un compte utilisateur ordinaire. Le trigger `private.prevent_last_admin_deletion`, attaché à `auth.users` avant suppression, interdit de supprimer le dernier administrateur. Il sérialise les suppressions administrateur concurrentes avec un verrou transactionnel consultatif afin que deux suppressions simultanées ne puissent pas laisser le projet sans administrateur. La fonction est `SECURITY DEFINER` dans le schéma privé et n'est pas exposée par la Data API.

RLS est activé. Un utilisateur authentifié peut uniquement lire sa propre autorisation. L'ajout et le retrait d'un administrateur passent par le SQL Editor Supabase, jamais par le navigateur ni par des métadonnées modifiables par l'utilisateur.

### private.institutional_settings

Table singleton des informations institutionnelles. Elle contient `id = 1`, `draft_content jsonb`, `published_content jsonb` (instantané public nullable), `published_at` (nullable) et `updated_at`. Le JSON est limité à une liste de champs explicites : identité et présentation du site, éditeur et directeur de publication, hébergeur, contacts publics, propriété intellectuelle, responsable de traitement, DPO facultatif, finalités, catégories et durées de conservation, sous-traitants, cookies et traceurs.

La table réside dans le schéma privé, RLS est activé et aucun privilège direct n'est accordé aux rôles clients. Les RPC `public.get_admin_institutional_settings()` et `public.save_admin_institutional_settings(jsonb)` sont des wrappers `SECURITY INVOKER` vers des implémentations privées `SECURITY DEFINER` qui revérifient l'administrateur et l'origine de production. La lecture administrateur retourne aussi `published_at` afin de distinguer le brouillon de la version publique.

La migration `20261203072829_publish_institutional_content` ajoute `public.publish_admin_institutional_settings(boolean)` et `public.unpublish_admin_institutional_settings(boolean)`. Les wrappers `SECURITY INVOKER` sont réservés à `authenticated` ; les implémentations privées `SECURITY DEFINER` revérifient `auth.uid()`, `private.admin_users`, l'origine de production et une confirmation explicite. La publication exige les 21 champs indispensables des trois pages ; les coordonnées du DPO restent facultatives mais doivent être renseignées ensemble. Seule une liste blanche de 25 champs est copiée vers `published_content`. Modifier le brouillon après publication ne modifie pas le snapshot ; une nouvelle publication est nécessaire. Le retrait remet `published_content` et `published_at` à `NULL`.

Le wrapper public `public.get_public_institutional_content()` retourne uniquement l'enveloppe `{ content, publishedAt }` issue de `published_content`, jamais `draft_content`. Les routes À propos, Mentions légales et Confidentialité lisent exclusivement cette RPC ; elles restent non indexables tant que leur groupe de champs requis n'est pas complet. Le sitemap n'inclut que les pages complètes publiées. La complétude technique ne constitue pas une validation juridique : l'issue humaine #430 reste ouverte et aucun contenu n'est publié sans vérification du propriétaire.


### Vue administrateur des contributions par compte

La consultation des contributions depuis l'annuaire /admin/accounts utilise la RPC public.get_namesia_admin_account_contributions(uuid, integer, integer). Le wrapper est SECURITY INVOKER ; l'implémentation private.get_namesia_admin_account_contributions_impl est SECURITY DEFINER, utilise un search_path vide et vérifie à nouveau que auth.uid() appartient à private.admin_users. Les droits d'exécution sont retirés à PUBLIC et anon, puis accordés à authenticated uniquement ; un membre authentifié non administrateur est refusé.

La réponse ne contient que le booléen d'existence du compte, les compteurs, les commentaires et les notes nécessaires à cette vue, avec les identifiants des contributions, la fiche associée, les dates et le statut de modération des commentaires. Elle ne retourne ni e-mail, ni jeton, ni métadonnées Auth, ni identifiant Auth cible. Les deux collections sont paginées indépendamment avec un tri stable par date puis identifiant ; la limite SQL est de 50 éléments par collection et l'API applique 25 éléments par page. Les réponses sont privées et sans cache. La vue ne fournit aucune action de suspension, suppression ou modification du compte.
### user_profiles

Identité communautaire facultative, sans création automatique pour les comptes existants ou nouveaux.

| Colonne | Rôle |
|---|---|
| `user_id` | Clé primaire et référence à `auth.users.id`, supprimée en cascade |
| `handle` | Pseudonyme public unique, en minuscules, de 3 à 24 caractères |
| `is_public` | Visibilité explicite, `false` par défaut |
| `created_at`, `updated_at` | Dates gérées par PostgreSQL |

Le membre crée sa ligne uniquement depuis `/compte/profil`. Aucun e-mail, nom civil, avatar externe ou texte biographique n'est stocké. Les pseudonymes réservés sont refusés ; un index unique empêche les doublons. RLS autorise aux visiteurs anonymes la lecture des profils publics ; les membres authentifiés ne lisent directement que leur propre ligne. La consultation d'un profil public par pseudonyme passe par `public.get_public_profile(text)`, wrapper `SECURITY INVOKER` vers une fonction privée qui ne retourne que le pseudonyme et sa date de création. Les privilèges de lecture n'exposent jamais `user_id`, y compris aux autres membres authentifiés. Aucune permission directe d'insertion ou de modification n'est accordée au navigateur : `public.save_my_public_profile(text, boolean)` est un wrapper `SECURITY INVOKER` vers une fonction privée `SECURITY DEFINER` qui vérifie `auth.uid()`, l'origine de production et le format du pseudonyme.

Les RPC publiques `get_public_name_comments(uuid)` et `get_public_profile_comments(text)` ne retournent que les commentaires modérés publiés associés à des fiches publiées. La première ajoute un pseudonyme uniquement si son propriétaire a activé la visibilité ; sinon l'auteur reste affiché comme « Membre ». La seconde limite le profil à 50 commentaires récents et ne retourne aucun identifiant Auth. Désactiver la visibilité retire immédiatement les liens publics sans supprimer les commentaires. La suppression du compte efface la ligne par cascade. L'export personnel inclut le pseudonyme et son état de visibilité. Le script transactionnel `tests/sql/public-profile-rls.sql` vérifie les lectures privé/public, la neutralisation des auteurs privés, l'absence d'identifiants Auth et l'absence d'écriture directe ; son exécution sur le projet connecté a réussi avec rollback complet.

### user_favorites

Favoris personnels d'un compte Namesia, synchronisés entre appareils.

| Colonne | Rôle |
|---|---|
| user_id | Référence à `auth.users.id`, propriétaire du favori |
| name_id | Référence à `names.id` |
| created_at | Date d'enregistrement du favori |

Contraintes et sécurité :
- clé primaire composite `(user_id, name_id)`, sans doublon ;
- suppression en cascade lorsque le compte ou le prénom est supprimé ;
- RLS activé ; `SELECT` et `DELETE` sont accordés à `authenticated`, tandis que `INSERT` est limité aux colonnes `user_id` et `name_id` ; `created_at` est exclusivement fourni par défaut par PostgreSQL ;
- chaque policy vérifie que `auth.uid() = user_id` ;
- l'insertion exige qu'une version publiée du prénom existe ;
- aucun accès n'est accordé au rôle `anon` ;
- l'index sur `name_id` sert aux recherches inverses et aux suppressions en cascade d'un prénom.

Les favoris sont lus et modifiés depuis le client Supabase public, dont les requêtes restent soumises à RLS. Aucune clé privilégiée n'est utilisée. Les anciennes données locales de favoris et d'historique ne sont pas migrées : l'ancien stockage local est supprimé et les sélections antérieures sont abandonnées, Namesia étant encore en phase de développement. L'import/export JSON reste disponible pour sauvegarder explicitement les favoris associés au compte.

### user_preferences

Préférences personnelles liées au compte. La table est privée, protégée par RLS et accessible uniquement à son propriétaire.

- `user_id` : clé primaire et référence à `auth.users.id`, supprimée en cascade ;
- `history_enabled` : consentement explicite à l'enregistrement de l'historique, `false` par défaut ;
- `created_at` et `updated_at` : dates de création et de modification.

La lecture est limitée à `auth.uid()`. Les écritures passent par `set_name_history_enabled(boolean)`, une fonction `SECURITY INVOKER` soumise aux privilèges SQL et aux policies RLS. Désactiver l'historique efface immédiatement toutes les consultations enregistrées.

### user_name_history

Historique privé des fiches consultées, synchronisé entre les appareils du compte.

| Colonne | Rôle |
|---|---|
| user_id | Référence au compte propriétaire |
| name_id | Référence au prénom consulté |
| last_viewed_at | Date de la dernière consultation |
| created_at | Date de création de l'entrée |

Contraintes et sécurité :
- clé primaire `(user_id, name_id)` : une ligne par prénom et compte ;
- index `user_name_history_name_id_idx(name_id)` pour les recherches par prénom et les suppressions en cascade depuis `names` ;
- RLS limite la lecture, l'insertion, la modification et la suppression au propriétaire ;
- aucun accès au rôle `anon` ; les écritures passent par `record_name_visit(uuid)` ou les policies personnelles ;
- le trigger privé vérifie le consentement, exige une fiche publiée, horodate côté base, purge les entrées expirées et conserve au plus 1 000 prénoms ;
- les consultations de plus de 30 jours sont purgées chaque jour à 03:00 UTC par le job Supabase Cron `namesia-purge-user-name-history` ;
- désactiver l'historique ou effacer la liste supprime les lignes immédiatement.

Les fonctions RPC exposées sont `SECURITY INVOKER`. La seule fonction `SECURITY DEFINER` de cette chaîne est le trigger situé dans le schéma privé `private`, non exposé par la Data API. Les visites ne sont jamais enregistrées avant activation explicite.


### name_ratings

Notes privées attribuées par un compte authentifié à un prénom publié.

- id : identifiant UUID ;
- name_id : référence à public.names.id, supprimée en cascade ;
- user_id : référence à auth.users.id, supprimée en cascade ;
- rating : entier de 1 à 5 ;
- created_at et updated_at : dates gérées par PostgreSQL.

La contrainte unique (name_id, user_id) limite chaque compte à une note par prénom. RLS autorise la lecture de sa propre note et la lecture administrateur ; aucun accès public direct aux notes individuelles. get_name_rating_summary(uuid) expose uniquement la moyenne et le nombre de notes d'un prénom publié. Les insertions, modifications et suppressions sont réservées à l'origine de production et limitées au compte propriétaire. Depuis la fiche du prénom, le membre peut retirer sa propre note après confirmation ; la moyenne et le nombre publics sont recalculés à la lecture.

### name_comments

Commentaires proposés par les membres et publiés uniquement après modération.

- id, name_id, user_id, body, status, moderated_by, moderated_at, created_at et updated_at ;
- une seule ligne par couple (name_id, user_id) ;
- texte de 10 à 1 000 caractères ;
- statuts pending, published et rejected ;
- suppression en cascade avec le compte ou le prénom.

Le rôle anon ne lit que les commentaires publiés associés à une fiche actuellement publiée. Les privilèges de colonnes ne révèlent jamais user_id ou les informations de modération. Un membre retrouve son propre commentaire, y compris en attente ou refusé, via get_my_name_comment(uuid). Il peut le modifier ou le supprimer ; toute modification du texte remet le statut à pending et efface les métadonnées de modération. Les écritures sont refusées hors de l'origine de production.

### name_comment_reports

Signalements authentifiés de commentaires publiés appartenant à un autre membre.

- id, comment_id, reporter_id, reason, details, status, reviewed_by, reviewed_at et created_at ;
- une seule ligne par couple (comment_id, reporter_id) ;
- motifs contrôlés : spam, harassment, inappropriate, misinformation ou other ;
- statuts pending, reviewed et dismissed ;
- suppression en cascade avec le commentaire ou le compte signalant.

Le membre ne peut lire que ses propres signalements. Les administrateurs disposent de la file de traitement, sans exposition des identifiants Auth dans l'interface. La création et le traitement sont réservés à l'origine de production.

### Fonctions RPC de communauté et d'administration

Les fonctions privées `private.get_admin_institutional_settings_impl` et `private.save_admin_institutional_settings_impl` sont également `SECURITY DEFINER`, limitées aux administrateurs authentifiés ; leurs wrappers publics sont `SECURITY INVOKER` et réservés à `authenticated`. Les fonctions internes private.get_name_rating_summary, private.get_my_name_comment, private.get_my_name_comments, private.get_my_name_ratings, private.get_my_name_comment_reports, private.get_public_name_comments, private.get_public_profile, private.get_public_profile_comments, private.save_my_public_profile, private.get_namesia_admin_analytics et private.get_namesia_admin_account_contributions_impl utilisent SECURITY DEFINER avec search_path vide et des droits d'exécution limités. Leurs wrappers exposés dans public sont SECURITY INVOKER. Le résumé de notes ne retourne que des agrégats ; les fonctions personnelles de commentaire, note et signalement filtrent strictement sur auth.uid() (elles servent aussi à l'export complet) ; les statistiques administrateur vérifient l'appartenance à private.admin_users et ne retournent que des compteurs et classements de prénoms. Aucun identifiant personnel, e-mail, adresse IP ou nombre de pages vues n'est exposé.

La fonction `public.reject_name_comment_report(uuid)` est une RPC `SECURITY INVOKER` réservée aux comptes administrateurs et à l'origine de production. Elle verrouille le signalement en attente puis rejette le commentaire et marque le signalement comme traité dans une seule transaction. Une erreur sur l'une des deux écritures annule l'ensemble ; un signalement déjà traité retourne `false` sans modifier de donnée. La migration suivante `20261202135026_harden_atomic_comment_report_origin` traite une origine absente comme un refus (`IS DISTINCT FROM TRUE`) afin que le contrôle échoue explicitement en cas de valeur SQL `NULL`.

## 3. Contrat JSON

Le contrat canonique d'entrée est [fiche-prenom.schema.json](../schemas/fiche-prenom.schema.json). L'API le valide avant d'appeler une fonction SQL transactionnelle qui répartit le contenu dans les colonnes `name_profiles` et les lignes `name_profile_associations`.

Structure du contrat 2.0.0 :
- schema_version : version du schéma ;
- identity : slug, graphie et genre ;
- content : introduction, origine, histoire, usages et tableau `symbolic_associations` obligatoire, qui peut être vide lorsqu'aucune association n'est retenue.

Les rubriques `origin`, `history` et `usage` peuvent être absentes lorsqu'une information n'est pas disponible. `symbolic_associations` est un tableau obligatoire, éventuellement vide : son absence est une entrée invalide et ne doit pas être convertie silencieusement en liste vide. Une génération ne doit pas inventer de texte pour remplir artificiellement le document.

Les associations symboliques restent explicitement présentées comme des interprétations culturelles ou éditoriales, sans valeur scientifique ou prédictive.

## 4. Publication

1. L'import valide le JSON et crée une nouvelle version brouillon.
2. L'administration affiche une prévisualisation du contenu importé.
3. Une action distincte demande la publication.
4. La fonction SQL archive l'ancienne version publiée et publie la version brouillon dans une seule transaction.
5. Le site public ne lit que les versions publiées.

Le JSON entrant ne contient aucun statut, date de publication ou identifiant interne contrôlé par le modèle.

## 5. Données volontairement absentes

Les éléments suivants ne sont pas modélisés dans la V1 :
- sources, références documentaires et statuts de vérification ;
- affirmations atomiques et statuts de preuve ;
- statistiques structurées ;
- génération IA intégrée et métadonnées de fournisseur ;
- formes linguistiques et marchés multilingues ;
- exécutions de génération et coûts par fournisseur.

Ils ne seront ajoutés que lorsqu'un besoin produit concret et un processus réellement appliqué le justifieront. Ne pas créer de tables anticipant un workflow inexistant.

## 6. Schéma en production

Le schéma de production correspond au modèle relationnel décrit dans ce document. Les tables `sources`, `claims`, `claim_sources`, `symbolic_associations` et `name_profile_versions` ainsi que la colonne JSONB historique ont été supprimées. Les colonnes redondantes de `names` (`first_letter` et `is_published`) n'existent plus : l'initiale est calculée depuis le nom affiché et la publication appartient à une version de fiche.

Le contrat JSON reste exclusivement un format d'entrée. La persistance se fait dans les colonnes de `name_profiles` et les lignes de `name_profile_associations`, sans document JSON complet stocké en base.
## 7. Administration

La table privée private.admin_users associe un compte Supabase Auth à l'autorisation d'administrer Namesia. Elle ne contient pas de profil utilisateur public ni de rôle générique. La RPC `public.get_namesia_admin_account_contributions(uuid, integer, integer)` fournit aux administrateurs une vue paginée des commentaires et notes d'un compte, avec fiche associée, statut et dates, ainsi qu'un booléen `accountExists` pour distinguer un compte supprimé d'un compte sans contribution. Son implémentation privée revérifie l'administrateur et ne retourne ni identifiant Auth, ni e-mail, ni métadonnée de session ; la route Next.js applique également `requireAdmin`.

Aucune lecture anonyme, aucun ajout public et aucune modification de l'autorisation depuis le navigateur. L'identifiant du premier administrateur est ajouté explicitement après création du compte Auth. L'auto-inscription est désactivée.
