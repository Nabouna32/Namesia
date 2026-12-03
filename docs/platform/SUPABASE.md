# Supabase — Données, authentification et exploitation

- **Version :** 1.35
- **Mis à jour le :** 2026-12-03 09:40:40 (Europe/Paris)

## Périmètre et sources de vérité

Supabase fournit la base PostgreSQL et Supabase Auth de Namesia. Le dépôt contient un `supabase/config.toml` minimal pour le projet CLI et la configuration JWT de l'Edge Function de suppression. Il ne configure pas le moteur local ni les paramètres Auth ; les migrations SQL versionnées dans [`supabase/migrations/`](../../supabase/migrations/) et le schéma réellement appliqué au projet connecté restent les références pour la base.

Les paramètres exécutés restent dans le Dashboard Supabase et ne doivent pas être supposés à partir de ce document. Ce guide décrit les invariants applicatifs et les procédures de maintenance.

## Configuration applicative

Les seules variables publiques attendues par les clients sont :
- `NEXT_PUBLIC_SUPABASE_URL` ;
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

Elles sont validées exclusivement par [`lib/supabase/config.ts`](../../lib/supabase/config.ts). Les clients navigateur, serveur et session sont séparés dans `lib/supabase/`. Le type [`lib/supabase/database.types.ts`](../../lib/supabase/database.types.ts) est généré depuis le schéma actif ; il ne doit pas être édité manuellement.

La clé publishable est destinée au navigateur et n'est pas une clé de service. Ne jamais exposer une clé `service_role`, un mot de passe de base ou une clé privée dans le code, le README, une issue ou un journal.

## Authentification

- Un seul système Supabase Auth par e-mail et mot de passe est partagé entre les visiteurs et l'administration.
- La création d'un compte ne confère aucun droit administrateur.
- Le rôle administrateur est attribué séparément dans `private.admin_users`.
- Le serveur vérifie l'identité avec `auth.getUser()` et les droits dans la table privée ; les métadonnées modifiables par l'utilisateur ne constituent jamais une autorisation.
- Les formulaires Namesia exigent huit caractères minimum, une majuscule et un chiffre, sans symbole obligatoire. Les préréglages serveur Supabase ne permettent pas d'exprimer exactement cette règle ; la composition peut être contournée par un appel direct à l'API Auth.
- La limite technique du mot de passe est de 72 octets UTF-8.
- La protection HIBP n'est pas activée ; ce compromis ne doit pas être présenté comme une conformité complète au NIST.

Les Previews Cloudflare utilisent le même projet Supabase de production que le site principal. Un compte créé depuis une Preview existe donc en production. Une session reste attachée à l'origine du Worker Preview par ses cookies, mais l'identité et les données Auth sont celles du projet partagé. Les URL de confirmation et de récupération utilisent l'origine courante de la Preview ; celle-ci doit figurer dans les URL de redirection autorisées du projet Supabase pour que le parcours e-mail puisse revenir correctement. L'administration reste consultable depuis une Preview pour le rôle autorisé, mais toutes les mutations sont refusées par `requireAdmin` dans les Previews et par les politiques RLS pour toute origine non-production. Toute écriture administrateur doit porter explicitement l'en-tête `Origin` égal à l'origine canonique de production ; une origine absente, une Preview ou toute autre origine est refusée. Les clients serveur transmettent l'origine reçue par la route. L'interface présente un état « Lecture seule » sans avertissement technique. La sécurité reste fondée sur `auth.getUser()`, la vérification du rôle privé et le contrôle CSRF par `Origin`, pas sur le caractère privé de l'URL Preview.


## Récupération du mot de passe

Le parcours de récupération utilise un jeton Supabase Auth TokenHash à usage unique plutôt que le vérificateur local du flux PKCE. L'utilisateur peut ainsi ouvrir le message sur un appareil différent de celui qui a demandé le lien. Le flux PKCE reste inchangé pour les autres opérations Auth.

Dans **Authentication → Email Templates → Reset Password**, le lien du modèle doit pointer vers la redirection Namesia demandée par l'application et transporter le jeton :

```html
<a href="{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=recovery">Réinitialiser mon mot de passe</a>
```

Ne pas remplacer ce lien par `{{ .ConfirmationURL }}` pour le modèle Recovery. `{{ .RedirectTo }}` contient l'origine et les paramètres de retour de la demande Namesia ; les paramètres ajoutés transmettent le jeton et le type attendus par `verifyOtp`.

Dans Namesia, le client Compte lit `token_hash` et `type=recovery`, retire immédiatement ces paramètres de l'URL avec l'historique du navigateur, puis appelle `supabase.auth.verifyOtp({ token_hash, type: "recovery" })`. Le formulaire de nouveau mot de passe n'est accessible qu'après établissement d'une session de récupération. Un jeton invalide, expiré ou déjà consommé affiche une erreur et permet de demander un nouveau lien.

**Configuration du projet :** le modèle d'e-mail doit être mis à jour manuellement dans le Dashboard Supabase du projet ftiikxwjaduecvuexlkk, rubrique Authentication → Email Templates → Reset Password. Les URL de redirection Namesia doivent rester autorisées dans Authentication → URL Configuration. Tant que le modèle actif n'a pas été enregistré et qu'un test réel entre deux appareils n'a pas réussi, le parcours ne doit pas être considéré comme validé en production.

Références officielles vérifiées le 3 décembre 2026 :
- [Modèles d'e-mails Auth](https://supabase.com/docs/guides/auth/auth-email-templates)
- [URL de redirection Auth](https://supabase.com/docs/guides/auth/redirect-urls)
- [Vérifier un OTP](https://supabase.com/docs/reference/javascript/auth-verifyotp)
- [Flux PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow)

## Sessions et déconnexion

L'application distingue explicitement les trois portées Supabase Auth ; elle ne s'appuie jamais sur la portée par défaut de `signOut()`, qui est globale.

- **Se déconnecter** appelle `supabase.auth.signOut({ scope: "local" })` : seul le navigateur courant perd sa session.
- **Déconnecter les autres appareils** appelle `supabase.auth.signOut({ scope: "others" })` après confirmation ; la session courante reste active.
- Supabase révoque les jetons de renouvellement des sessions concernées. Les jetons d'accès déjà émis restent valides jusqu'à leur expiration : la révocation ne signifie donc pas une invalidation instantanée de tous les appels déjà authentifiés.

Référence vérifiée le 2 décembre 2026 : [Supabase Auth — Signing out](https://supabase.com/docs/guides/auth/signout).

## Contrôle des inscriptions

- Le réglage global est stocké dans `public.namesia_settings.public_signup_enabled`, initialisé à `true` pour conserver les inscriptions actives pendant le pré-lancement.
- RLS autorise la lecture du seul état public. La mise à jour passe par la fonction contrôlée `public.update_namesia_signup_enabled`, qui réserve l'opération aux comptes présents dans `private.admin_users` et à l'origine de production. La colonne `production_origin` conserve l'origine canonique `https://namesia.nabouna.workers.dev`, vérifiée dans Cloudflare : le Worker `namesia` n'a aucun domaine personnalisé et utilise le sous-domaine `nabouna.workers.dev`.
- La mise à jour passe par `public.update_namesia_signup_enabled` ; la fonction privée vérifie le rôle admin et l'en-tête `Origin`. Le droit SQL `UPDATE` direct est révoqué pour `authenticated`.
- Les politiques RLS des tables `names`, `name_profiles` et `name_profile_associations` refusent toute écriture dont l'en-tête `Origin` n'est pas exactement celui de la production, y compris lorsqu'il est absent. Les migrations additives `20261130151540_require_production_origin` et `20261130152505_require_explicit_production_origin_boolean` suppriment l'exception temporaire de `20261130073837_preserve_legacy_server_admin_origin` sans réécrire une migration déjà appliquée. La seconde garantit que l'absence d'en-tête produit explicitement `false`, et non `NULL`.
- Le tableau de bord utilise le Switch Material 3. Lorsqu'il est désactivé, le bouton « Créer un compte » est désactivé et `/compte?mode=register` n'est plus accessible.
- La fonction `private.before_user_created(event jsonb)` est activée dans le hook Auth **Before User Created** du projet de production (URI `pg-functions://postgres/private/before_user_created`). Elle refuse les créations directes lorsque le réglage est fermé. L'activation a été confirmée par le propriétaire le 30 novembre 2026 dans [l'issue #427](https://github.com/Nabouna32/Namesia/issues/427).

## Mesure agrégée de la recherche

La route `POST /api/search/metrics` accepte uniquement l’origine canonique de production et quatre types d’événements. Elle transmet explicitement l’en-tête `Origin` à Supabase avec la clé publishable, sans session, cookie ni clé privilégiée. Le corps est limité à 128 octets et ne peut contenir qu’un `eventType`.

La route applique d’abord le binding Cloudflare `SEARCH_METRICS_RATE_LIMITER` (120 événements par 60 secondes et par localisation, clé constante) ; les événements refusés ne sollicitent pas Supabase. Cette limite locale est approximative et n’est pas antifraude. La RPC Supabase publique `public.increment_namesia_search_metric` reste appelable directement par `anon` avec la clé publishable, mais tous les appels, y compris directs, sont également bornés par `private.search_metrics_rate_limit`, un plafond global PostgreSQL de 300 événements par minute. La limite SQL globale empêche donc de contourner tout plafonnement en appelant directement la RPC ; un client peut toutefois consommer l'enveloppe commune et influencer les compteurs. Les tables `private.search_metrics_daily` et `private.search_metrics_rate_limit` sont protégées par RLS et n’accordent aucun accès direct. Le compteur quotidien cesse toute écriture lorsque le plafond de 1 000 000 est atteint. `public.increment_namesia_search_metric` est un wrapper `SECURITY INVOKER` vers une fonction privée `SECURITY DEFINER` qui revalide l’origine, valide l’événement et incrémente les compteurs UTC plafonnés. `public.get_namesia_admin_search_metrics` expose les agrégats des 30 derniers jours uniquement aux administrateurs. Aucun terme, identifiant utilisateur, adresse IP, cookie ou session n’est enregistré.

## Sauvegarde et restauration du catalogue

La route `POST /api/admin/prenoms/restore` restaure une sauvegarde JSON 1.0 exportée par Namesia. Elle est réservée à l’administration, limitée à 5 Mo et protégée contre le cache. La fonction privée `private.restore_namesia_admin_catalogue(jsonb)` vérifie à nouveau le compte administrateur et l’origine de production avant toute écriture ; le wrapper exposé reste `SECURITY INVOKER`.

La restauration est additive : un slug déjà présent est ignoré dans son intégralité. Aucun contenu, statut ou historique existant n’est modifié ou supprimé. Pour les slugs absents, toutes les versions, statuts, dates, rubriques et associations sont recréés dans une seule transaction. Les UUID sont régénérés. Une donnée invalide ou une erreur annule toute la restauration. Le fichier ne contient aucune donnée personnelle de compte.

## Profils communautaires facultatifs

Les migrations `20261202200652_user_public_profiles`, `20261202200731_harden_user_public_profiles`, `20261202200920_remove_unused_public_profile_index` et `20261202201408_secure_public_profile_lookup` créent `public.user_profiles`. Aucune ligne n'est créée automatiquement : le membre choisit un pseudonyme et doit activer séparément sa visibilité. Le profil est privé par défaut, sans e-mail, nom civil, avatar externe ni biographie.

- RLS permet à `anon` de lire uniquement les profils publics ; `authenticated` ne lit directement que sa propre ligne. La RPC `get_public_profile(text)` fournit une lecture publique assainie par pseudonyme, sans identifiant Auth.
- Les colonnes de lecture n'incluent jamais `user_id` ; la migration de durcissement révoque explicitement ce privilège même aux membres authentifiés.
- Aucune permission directe `INSERT` ou `UPDATE` n'est accordée au navigateur. `public.save_my_public_profile(text, boolean)` est `SECURITY INVOKER` et appelle une fonction privée `SECURITY DEFINER` qui vérifie `auth.uid()`, l'origine de production et le format du pseudonyme.
- Les RPC publiques de lecture sont des wrappers `SECURITY INVOKER`. Leurs fonctions privées retournent exclusivement les commentaires publiés associés à des fiches publiées ; elles n'exposent ni identifiant Auth ni adresse e-mail.
- Désactiver la visibilité retire les liens vers le profil, sans supprimer les commentaires. La suppression du compte déclenche la cascade sur la ligne de profil.
- L'espace compte ajoute le pseudonyme et son état de visibilité à l'export JSON personnel. Les modifications restent désactivées sur les Previews.

Le helper privé de déclencheur n'est pas exécutable par les rôles clients. La fonction privée d'écriture n'est exécutable que par `authenticated` pour permettre l'appel depuis son wrapper public ; le schéma `private` n'est pas exposé par la Data API. Les fonctions privées de lecture publique ne retournent que des champs explicitement publics.

## Edge Functions et suppression de compte

La fonction `supabase/functions/delete-account/index.ts` réalise la suppression autonome du compte Auth depuis l'espace personnel.

- La passerelle exige un JWT valide (`verify_jwt = true`) ; la fonction revérifie l'identité avec `auth.getUser()`.
- La fonction exige l'origine de production exacte `https://namesia.nabouna.workers.dev`, une nouvelle vérification du mot de passe par `signInWithPassword` et la confirmation explicite `SUPPRIMER`. Aucun identifiant de compte cible n'est accepté dans le corps de requête : la suppression porte exclusivement sur l'utilisateur authentifié.
- La clé `service_role` est lue uniquement depuis l'environnement d'exécution Supabase Edge Functions pour appeler `auth.admin.deleteUser()`. Elle n'est jamais transmise au navigateur, à GitHub Actions ou au dépôt. L'URL et la clé publishable sont également fournies par l'environnement Edge.
- Le trigger privé `private.prevent_last_admin_deletion` bloque la suppression du dernier administrateur, y compris via l'API Auth Admin, et sérialise les suppressions administrateur concurrentes.
- La fonction refuse les appels depuis les Previews et toute origine différente de la production. Un GET authentifié expose uniquement un état de disponibilité ; l'interface garde le bouton désactivé tant que la fonction n'est pas déployée et disponible. La réponse ne révèle ni adresse e-mail ni identifiant utilisateur.
- La CI vérifie le code avec Deno. Le workflow `.github/workflows/supabase-functions.yml` déploie la fonction uniquement depuis `main` (ou un lancement manuel ciblant `main`). Il utilise le secret GitHub `SUPABASE_ACCESS_TOKEN` et la variable `SUPABASE_PROJECT_REF`. Si l'un manque, le déploiement est explicitement ignoré avec un avertissement ; l'action humaine [#431](https://github.com/Nabouna32/Namesia/issues/431) reste nécessaire pour activer le déploiement.

## E-mails et SMTP

Le SMTP Supabase par défaut est conservé pour le développement. Il est limité à deux e-mails par heure et aux destinataires membres de l'équipe du projet. Il ne convient pas à l'ouverture publique des confirmations et récupérations.

Aucun fournisseur externe n'est configuré tant que le domaine d'envoi n'est pas disponible. Les pages de compte présentent les parcours standards d'inscription et de récupération, sans exposer le fournisseur, l'environnement Preview ni l'état de configuration SMTP. Les retours présentés aux visiteurs restent standards et ne détaillent pas la configuration d’envoi ; la délivrabilité externe demeure un point d’exploitation distinct. La limite de délivrabilité externe, le choix du domaine, la vérification DNS, la configuration SMTP, les URL de redirection et les essais sont suivis dans [l'issue #402](https://github.com/Nabouna32/Namesia/issues/402). Aucun abonnement payant ne doit être activé sans accord explicite.

## Données et sécurité

- Les tables exposées au client utilisent RLS et des privilèges SQL minimaux.
- Les favoris sont stockés dans `public.user_favorites`, rattachés au propriétaire, limités aux prénoms publiés et protégés par RLS.
- Les droits d'administration résident dans le schéma privé.
- Les clients du navigateur ne reçoivent jamais de secret privilégié.
- Toute mutation sensible est validée côté serveur ; les politiques RLS restent une seconde frontière de sécurité.

### Brouillon institutionnel administrable

Les migrations `20261202212638_admin_institutional_settings_draft`, `20261202213516_institutional_public_content_boundary`, `20261202214013_institutional_draft_read_origin_guard` et `20261202215042_institutional_public_snapshot_envelope` créent et protègent `private.institutional_settings`, une ligne singleton contenant `draft_content`, `published_content`, `published_at` et `updated_at`. RLS est activé et aucun privilège direct n'est accordé à `anon` ou `authenticated`.

Les fonctions privées `get_admin_institutional_settings_impl` et `save_admin_institutional_settings_impl` sont `SECURITY DEFINER`, utilisent un `search_path` vide et vérifient indépendamment `auth.uid()` dans `private.admin_users`. La lecture et l'écriture vérifient aussi `private.is_namesia_production_origin()`. Les wrappers administrateur sont `SECURITY INVOKER`, sans exécution pour `anon`, avec exécution réservée à `authenticated`.

La migration appliquée `20261203072829_publish_institutional_content` ajoute les RPC `public.publish_admin_institutional_settings(boolean)` et `public.unpublish_admin_institutional_settings(boolean)`. Leurs wrappers sont `SECURITY INVOKER` ; les fonctions privées `SECURITY DEFINER` vérifient à nouveau le compte administrateur, l'origine de production et la confirmation explicite. La publication exige 21 champs indispensables, contrôle la paire DPO facultative et copie uniquement une liste blanche de 25 clés. L'enregistrement ultérieur d'un brouillon ne modifie jamais le snapshot public ; le retrait explicite le remet à `NULL`.

Le wrapper public `public.get_public_institutional_content()` reste accessible à `anon` et `authenticated`, mais retourne exclusivement l'enveloppe `{ content, publishedAt }` issue de `published_content`, jamais `draft_content`. Les pages `/a-propos`, `/mentions-legales` et `/confidentialite` ne lisent que cette RPC. Elles sont non indexables tant que les champs de leur page ne sont pas complets ; le sitemap n'ajoute que les pages complètes publiées. Le brouillon reste interdit aux Previews.

Les routes `GET/PATCH/POST/DELETE /api/admin/settings/institutional` passent par `requireAdmin`, désactivent le cache et valident strictement le corps JSON. Les actions de publication et de retrait exigent une confirmation dédiée. Les scripts `tests/sql/institutional-settings.sql` et `tests/sql/institutional-publication.sql` couvrent les privilèges, l'origine, la validation, l'isolation du snapshot, l'indépendance du brouillon et le retrait dans des transactions annulées. La complétude technique ne valide pas les mentions juridiquement ; l'issue humaine #430 reste ouverte.

Les valeurs restent un brouillon interne. Aucun contenu n'est publié et aucune mention légale n'est rendue publique avant que le propriétaire ait fourni et vérifié les informations exactes (issue #430).


Consulter [`DATA-MODEL.md`](../DATA-MODEL.md) pour le schéma et les relations, et les ADR liés à l'authentification pour les raisons des choix.

Sur `name_profile_associations`, les policies actives sont séparées par rôle :
- `read_published_profile_associations` : lecture publique du contenu publié pour `anon` ;
- `read_published_or_admin_profile_associations` : lecture des fiches publiées et des brouillons autorisés pour `authenticated` ;
- `admin_insert_profile_associations` : insertion réservée aux administrateurs authentifiés.

Les fichiers de migration restent la source de vérité des expressions SQL exactes. Les privilèges SQL et RLS doivent être examinés ensemble ; une policy ne remplace pas un privilège minimal.

### Historique personnel

`public.user_name_history` conserve les consultations uniquement après activation explicite de l'utilisateur. RLS limite chaque ligne à son propriétaire ; le rôle `anon` n'a aucun accès. La base conserve au plus 1 000 fiches par compte pendant 30 jours et le job `namesia-purge-user-name-history` purge chaque jour à 03:00 UTC. L'utilisateur peut supprimer une entrée ou tout son historique ; aucun stockage local ni migration des anciennes clés n'est utilisé. La migration `20261202141250_index_user_name_history_name_id` ajoute l'index `user_name_history_name_id_idx(name_id)` pour les recherches par prénom et les suppressions en cascade.

### Données communautaires et statistiques

Les migrations 20261202105402_name_community_and_admin_analytics, 20261202105428_index_name_community_user_foreign_keys, 20261202110015_split_name_comments_public_policy, 20261202110216_combine_comment_owner_admin_policies, 20261202111722_add_personal_comments_export_rpc, 20261202111955_add_personal_rating_report_export_rpcs, 20261202134358_atomic_comment_report_rejection, 20261202135026_harden_atomic_comment_report_origin et 20261202135516_global_search_metrics_rate_limit ajoutent et sécurisent :

- public.name_ratings : une note de 1 à 5 par compte et prénom ;
- public.name_comments : un commentaire de 10 à 1 000 caractères par compte et prénom, privé jusqu'à validation ;
- public.name_comment_reports : un signalement par compte et commentaire, avec motif contrôlé et statut de traitement.

Les tables ont RLS activée, des privilèges SQL limités aux colonnes nécessaires et des index sur les clés étrangères utilisées par les suppressions en cascade. Le rôle anon ne peut lire que les colonnes publiques de commentaires publiés pour une fiche actuellement publiée ; ni user_id, ni reporter_id, ni les métadonnées de modération ne sont accordés aux clients. Les membres ne lisent que leurs propres notes, commentaires en attente/refusés et signalements. Les administrateurs lisent les files de modération et les métriques via leurs droits explicites.

Le rejet d'un commentaire signalé passe par `public.reject_name_comment_report(uuid)`, une RPC `SECURITY INVOKER` accordée uniquement à `authenticated`. Elle vérifie l'identité, l'appartenance à `private.admin_users` et l'origine de production, verrouille le signalement en attente (`FOR UPDATE`), puis met à jour le commentaire et le signalement dans la même transaction PostgreSQL. Les policies RLS restent appliquées ; une erreur sur l'une des écritures annule les deux. Un signalement déjà traité retourne `false`. La migration de durcissement utilise `IS DISTINCT FROM TRUE` pour refuser également une origine `NULL` ; le contrôle est ainsi fermé par défaut.

Les insertions, modifications, suppressions de contributions et mutations de modération exigent private.is_namesia_production_origin(). Les Previews peuvent lire les données publiques et les vues administrateur, mais ne peuvent pas écrire dans les tables de communauté.

Les wrappers publics get_name_rating_summary(uuid), get_my_name_comment(uuid) et get_namesia_admin_analytics() sont SECURITY INVOKER. Ils appellent des fonctions SECURITY DEFINER du schéma privé avec search_path vide et droits d'exécution limités : résumé agrégé public, commentaire propre à auth.uid() (lecture unitaire et export de tous les commentaires personnels, notes et signalements), et statistiques réservées aux administrateurs. Les statistiques ne retournent aucune donnée personnelle ni mesure de pages vues.

### Consultation des contributions dans l'administration

Les migrations 20261202204310_admin_account_contributions, 20261202204503_fix_admin_account_contributions_coalesce et 20261202204657_admin_account_contributions_account_exists et 20261202205159_create_admin_account_contributions_wrapper ajoutent la consultation paginée des commentaires et notes d'un compte depuis l'annuaire administrateur.

La route GET /api/admin/accounts/[id]/contributions vérifie le rôle avec requireAdmin, valide l'UUID et la pagination, désactive le cache et appelle la RPC publique. Le wrapper public.get_namesia_admin_account_contributions est SECURITY INVOKER et délègue à une implémentation SECURITY DEFINER du schéma privé, avec search_path = '' et une vérification SQL indépendante de private.admin_users. Les droits d'exécution sont limités à authenticated ; l'implémentation refuse explicitement les membres non administrateurs. Les résultats ne contiennent ni adresse e-mail, ni jeton, ni métadonnée Auth, ni identifiant Auth du compte cible. Le booléen accountExists permet de distinguer un compte supprimé d'un compte sans contribution sans charger une seconde fois l'annuaire.

Le script tests/sql/admin-account-contributions.sql crée des comptes synthétiques et une contribution de chaque type dans une transaction annulée. Il vérifie 10 résultats : existence d'un compte et absence d'un autre, compteurs, tableaux vides pour un compte supprimé, absence d'identifiant Auth dans la réponse, refus d'un membre standard et absence de droit d'exécution pour anon. Il ne conserve aucun compte ni aucune contribution de test.
## Migrations SQL

Avant toute évolution :
1. comparer l'historique des migrations appliquées dans le projet Supabase avec les fichiers de `supabase/migrations/` ;
2. vérifier que chaque version appliquée possède un fichier dont le préfixe correspond exactement à la version distante ;
3. ne jamais réécrire une migration déjà appliquée ;
4. corriger un schéma appliqué par une nouvelle migration additive ;
5. examiner les policies RLS, les privilèges par colonne, les index, les contraintes et les suppressions en cascade ;
6. régénérer `lib/supabase/database.types.ts` depuis le schéma actif ;
7. faire relire les changements par la CI GitHub Actions.

Les migrations appliquées sont immuables. Ne pas conserver un doublon horodaté ou une séquence abandonnée qui crée puis détruit un modèle refusé.

## Vérifications et exploitation

- Consulter Supabase Advisors après une modification de schéma ou de sécurité.
- Une alerte d'index inutilisé sur une table récente ne justifie pas automatiquement sa suppression ; vérifier les usages de FK, de jointure et de cascade.
- Ne pas interpréter l'absence d'alerte Advisor comme une preuve complète de sécurité.
- Ne jamais utiliser des données de production privées dans les Previews.
- Les paramètres Auth (inscriptions, confirmation e-mail, redirections, limites de débit et SMTP) se vérifient dans le Dashboard ; le dépôt n'en constitue pas une source fiable.

### Vérification des profils communautaires

Le script `tests/sql/public-profile-rls.sql` crée deux comptes synthétiques, un profil privé et un profil public, ainsi que deux commentaires publiés sur une fiche existante. Il vérifie que le propriétaire voit son profil privé, que les visiteurs anonymes ne le voient pas, que le pseudonyme d'un auteur privé est masqué, que seul le commentaire du profil public apparaît sur sa page et que les identifiants Auth et les écritures directes restent interdits. Le script se termine par `ROLLBACK` et ne conserve aucun compte ni commentaire de test.

Exécution Supabase du 2 décembre 2026 : les quatorze résultats attendus sont conformes. Le contrôle des privilèges confirme également que la fonction trigger privée n'est pas exécutable par les rôles clients.

### Test d'isolation RLS à deux comptes

Le script `tests/sql/account-data-rls.sql` vérifie l'isolation des favoris, préférences et historiques entre deux comptes synthétiques. Il crée deux utilisateurs `@invalid.example`, passe successivement sous le rôle `authenticated`, vérifie la lecture des données propres, l'invisibilité des données de l'autre compte et l'impossibilité de les supprimer, supprime ensuite le compte B dans la transaction et vérifie la cascade sur ses favoris, préférences, historiques, commentaires, notes, signalements émis et profil public. Un commentaire appartenant au compte A doit rester présent. Le script se termine par `ROLLBACK` et ne conserve aucune donnée de test.

Le contrôle a été exécuté sur le projet Supabase actif le 2 décembre 2026 : les 24 résultats attendus ont été obtenus (données propres visibles : 1 ; données de l'autre compte, suppressions croisées et lignes restantes après suppression Auth : 0 ; commentaire du compte A conservé : 1). Le test est une vérification d'intégration manuelle reproductible ; il n'est pas présenté comme un job CI automatisé.
