# GitHub Actions — CI et automatisation

- **Version :** 1.24
- **Mis à jour le :** 2026-12-03 09:19:00 (Europe/Paris)

## Sources de vérité

Les workflows exécutés sont dans [`.github/workflows/`](../../.github/workflows/). Ce guide décrit leur rôle ; leurs fichiers YAML font autorité pour les déclencheurs, permissions, conditions et commandes.

## Workflows actuels

### Vérifications — `ci.yml`

Déclencheurs : chaque PR, chaque push sur `main` et une exécution mensuelle planifiée (le premier jour du mois à 08:17 UTC).

Le job `quality` :
1. récupère le dépôt sans conserver les identifiants Git ;
2. installe la version Node définie dans `.nvmrc` et les dépendances via `npm ci` ;
3. exécute l'audit bloquant des dépendances de production (`npm audit --omit=dev --audit-level=high`) ;
4. exécute un audit complet du graphe à titre diagnostique non bloquant ;
5. vérifie les 64 sources Material 3/AndroidX épinglées et les marqueurs attendus ;
6. exécute les tests, dont le contrat de complétude du registre d'audit Material 3, les contrats de gouvernance documentaire, le contrôle TypeScript et le build ;
7. publie une synthèse distincte des résultats.

Les contrats documentaires bloquent notamment les métadonnées absentes ou invalides, les noms descriptifs non conformes, les ADR dupliquées ou non indexées, les statuts incohérents, les liens locaux cassés et les documents canoniques absents du README racine. Le contrat Material 3 vérifie aussi que le registre couvre chaque composant et fondation, que les sources épinglées et les fichiers d'implémentation/tests référencés existent, et qu'aucun statut conforme n'est accordé sans date, SHA et preuves visuelles. Ces contrôles formels ne jugent pas à eux seuls la qualité visuelle.

Les tests, types et build sont exécutés même si l'un des contrôles précédents échoue afin de diagnostiquer les causes indépendantes. La synthèse échoue si l'audit de production, les tests, les types ou le build échouent. Un diagnostic de dépendances de développement seul ne bloque pas le job.

### Déploiement Cloudflare — `cloudflare.yml`

Déclencheurs : PR ouvertes, synchronisées, réouvertes, labellisées ou fermées ; push sur `main` ; lancement manuel.

- Les PR internes peuvent obtenir une Preview Cloudflare si le dépôt source est le dépôt Namesia, si l'auteur n'est pas Dependabot et si `CLOUDFLARE_DEPLOY_ENABLED` vaut `true`.
- Les PR de forks et Dependabot ne reçoivent pas les secrets Cloudflare et ne créent pas de Preview.
- Sur une PR, un job léger interroge l'API GitHub avec `pull-requests: read` et détecte les fichiers qui affectent réellement le site. Le build web et la Preview sont ignorés pour les PR uniquement documentaires, MCP ou tests MCP ; une PR mixte qui touche aussi le site déclenche toujours la Preview. Le statut global du workflow reste exploitable : le job de détection réussit et le job de build est explicitement ignoré.
- Les pushes sur `main` qui ne modifient que `docs/**`, des fichiers Markdown ou le paquet MCP isolé n'exécutent pas le build/déploiement du Worker de production. Le navigateur Playwright complet reste opt-in.
- Chaque Preview est contrôlée par des requêtes HTTP essentielles (routes publiques, Open Graph, compte et frontière administrateur) et doit rester sans données privées et porter `X-Robots-Tag: noindex`.
- La suite Playwright complète n'est plus exécutée par défaut à chaque PR. Elle est déclenchée à la demande par le label `diagnostic-playwright` sur une PR qui touche le site et dispose donc d'une Preview ; le label active également les captures/traces diagnostiques ponctuelles. Sur une PR uniquement documentaire/MCP, aucune Preview n'est créée et le label n'a pas d'effet. Sans ce label, Chromium n'est pas installé dans le job Preview.
- Le job conserve un commentaire unique de Preview par PR : il met à jour le commentaire existant à chaque nouveau déploiement, crée le commentaire uniquement lors de la première Preview et supprime les doublons historiques du bot. Un marqueur HTML identifie ce commentaire sans polluer son affichage.

Sur les Previews et après le déploiement de production, le workflow extrait la balise `og:image` du HTML de la fiche avec `scripts/verify-open-graph.mjs`. Le script exige une URL HTTPS absolue de même origine que l'origine canonique configurée (`NEXT_PUBLIC_SITE_URL`). En Preview, cette origine canonique reste celle de production ; le workflow récupère ensuite l'URL annoncée, affiche le statut HTTP et le type MIME, puis exige `200 image/png`. Les erreurs réseau sont également explicites dans les logs. Ce contrôle valide la ressource réellement annoncée par la page plutôt que de rechercher un nom de route codé en dur.

Le contrôle de `robots.txt` vérifie l'interdiction d'explorer `/api` et la référence Sitemap. Il ne bloque pas `/admin` : la page d'administration porte `noindex, nofollow` et doit rester explorable pour que les moteurs lisent cette directive. La protection d'accès repose sur l'authentification serveur ; les endpoints admin non authentifiés doivent répondre `401`.
- La fermeture d'une PR déclenche le nettoyage de sa Preview.
- Seul un push sur `main` ou un lancement manuel ciblant `main`, avec le déploiement activé, peut déployer la production.

Les changements MCP-only sont validés par `namesia-mcp.yml` ; `ci.yml` ignore les modifications isolées du paquet MCP et des documents associés. `cloudflare.yml` ignore aussi les PR MCP-only et documentaires pour le build web/Preview, grâce au job de détection des chemins. Une PR qui mélange du code MCP et des fichiers du site conserve sa Preview. Les captures, vidéos et traces Playwright ne sont pas publiées systématiquement. La validation navigateur complète et le diagnostic visuel ponctuel utilisent le label `diagnostic-playwright` et un artefact temporaire à rétention d'un jour. Pour l'accueil, ce mode enregistre la page complète à 320, 390, 600, 768, 840 et 1280 px, ainsi qu'en fenêtre de hauteur compacte (768 × 420 px), et produit une capture mobile en thème sombre. La fiche Alice est capturée en pleine page à 390, 600, 840 et 1280 px en thème clair, ainsi qu'en mobile sombre ; le seuil medium de 600 px permet notamment de contrôler la largeur de lecture face au rail de navigation. Le catalogue, les tendances, le comparateur, les favoris et le compte sont également capturés en pleine page sur mobile et expanded, en thèmes clair et sombre. Pour vérifier les navigations fixes sans confondre leur position avec l'assemblage d'une capture longue, l'accueil et la fiche possèdent aussi des captures viewport séparées au premier écran et en bas de page. Le parcours Favoris attend l'état non connecté avant de produire son image, afin de ne pas archiver l'état transitoire de chargement. Ces captures permettent une revue visuelle des parcours et du shell sur Preview ; elles ne constituent pas des snapshots de référence permanents.

### Déploiement Supabase — `supabase-functions.yml`

- Le code des Edge Functions est vérifié par `deno check` dans la CI principale.
- Le workflow de déploiement ne publie aucune fonction depuis une PR ou une Preview. Il déploie `delete-account` uniquement après un push sur `main` ou un lancement manuel ciblant `main`.
- Le déploiement exige le secret GitHub `SUPABASE_ACCESS_TOKEN` et la variable `SUPABASE_PROJECT_REF`. Si l'un manque, le job émet un avertissement et ne déploie pas ; aucune clé `service_role` n'est stockée dans GitHub.
- Supabase CLI est installé en version épinglée ; la configuration `supabase/config.toml` impose `verify_jwt = true` pour la fonction.

### Sécurité des workflows — `workflow-security.yml`

Déclencheurs : PR ou push sur `main` touchant `.github/workflows/**` ou `.github/dependabot.yml`, ainsi que lancement manuel.

Le job utilise actionlint (avec ShellCheck) et zizmor pour auditer les workflows et la configuration Dependabot.

## Sécurité des workflows

- Les actions tierces sont épinglées sur un SHA complet ; le tag lisible reste en commentaire.
- Les workflows appliquent le moindre privilège via les permissions déclarées.
- `persist-credentials: false` est utilisé sur le checkout lorsqu'aucune écriture Git n'est nécessaire.
- Les secrets ne sont pas exposés aux forks ni aux PR Dependabot.
- Ne jamais afficher, copier dans une issue ou documenter la valeur d'un secret.

## Procédure de diagnostic

1. Identifier le workflow, le SHA exact et l'événement déclencheur.
2. Lire le résumé puis les jobs et les logs de chaque job en échec.
3. Distinguer une régression de code, un contrat de test devenu obsolète, une panne externe et une erreur de configuration.
4. Corriger la cause et attendre un run complet sur le nouveau SHA.
5. Ne jamais déclarer une vérification réussie avant la conclusion GitHub Actions correspondante.

## Règles de livraison

- Une seule PR de travail humaine ouverte à la fois ; les PR Dependabot indépendantes sont l'exception.
- Les contrôles bloquants sont ceux qui couvrent la sécurité, les permissions/RLS, l'intégrité et les migrations de données, l'authentification, les données personnelles, le type-check, le build et les contrôles HTTP essentiels de Preview/déploiement.
- Les captures, la revue visuelle de finition et les scénarios Playwright cosmétiques sont des diagnostics facultatifs déclenchés par le label `diagnostic-playwright`. Leur échec ne bloque pas un chantier indépendant.
- Tout échec est qualifié à partir du job et des logs. Une dérogation ne peut concerner qu'un contrôle secondaire précisément nommé ; la PR doit en documenter le risque et le suivi. Aucun contrôle de sécurité, d'intégrité, d'authentification, de données personnelles ou de build ne peut être ignoré.
- Si la CI de `main` est rouge, distinguer immédiatement les incidents critiques des diagnostics secondaires : corriger les premiers, poursuivre les travaux indépendants des seconds.
- Seule `main` déploie la production via GitHub Actions ; aucun déploiement local de production.

## Serveur MCP et runners distants

Les workflows MCP sont séparés du pipeline web :

- [`namesia-mcp.yml`](../../.github/workflows/namesia-mcp.yml) : validation du Worker isolé uniquement lorsque le code `workers/namesia-mcp/**`, les tests `tests/namesia-mcp-*.test.mjs` ou les workflows MCP changent (installation du lockfile propre, génération des types Wrangler, TypeScript, tests de contrat et build Wrangler en dry-run). Les changements documentaires seuls ne déclenchent pas ce build. Son job de déploiement n'est accessible que par `workflow_dispatch` depuis `main` avec `NAMESIA_MCP_DEPLOY_ENABLED=true` et les prérequis secrets/KV de l'action humaine #469.
- [`mcp-runner.yml`](../../.github/workflows/mcp-runner.yml) : commande shell arbitraire sur runner GitHub Actions éphémère, durée limitée à 1–30 minutes, patch/status et workspace complet facultatif.
- [`mcp-playwright.yml`](../../.github/workflows/mcp-playwright.yml) : scénario Playwright arbitraire, Chromium installé à la demande, captures et vidéo ; trace détaillée facultative.
- Les runners ne reçoivent aucun secret du dépôt et n'exposent pas le token automatique GitHub au processus utilisateur. Les actions GitHub authentifiées sont réalisées par le serveur MCP avec son PAT limité au dépôt. Les valeurs des secrets ne sont jamais lisibles via l'API GitHub.
- Les artefacts sont conservés un jour. Les logs sont accessibles via l'API GitHub puis filtrés avant retour au client MCP ; les images peuvent être transmises directement et les archives binaires via URL temporaire.
- Les workflows `ci.yml` et `cloudflare.yml` ignorent les changements MCP-only afin de ne pas lancer inutilement le build ou le déploiement web. La validation MCP dédiée reste active uniquement pour son propre code, ses tests et ses workflows ; les changements documentaires seuls n'exécutent pas de build Worker.
- [`refresh-dependency-lock.yml`](../../.github/workflows/refresh-dependency-lock.yml) prend également en charge le lockfile autonome de `workers/namesia-mcp`.

Les validations et builds sont exécutés dans GitHub Actions. Aucun build ni test local n'est requis pour le Worker MCP.
