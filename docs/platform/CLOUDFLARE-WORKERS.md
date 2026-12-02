# Cloudflare Workers — Hébergement et déploiement

- **Version :** 1.10
- **Mis à jour le :** 2026-12-02 22:26:00 (Europe/Paris)

## Source de vérité

La configuration du Worker est dans [`wrangler.jsonc`](../../wrangler.jsonc) et les workflows de livraison dans [`cloudflare.yml`](../../.github/workflows/cloudflare.yml). Cloudflare Workers est l'unique hébergement de production actuel ; OpenNext construit l'application Next.js pour le runtime Workers.

## Worker de production

- Nom du Worker : `namesia`.
- Entrée : `.open-next/worker.js`.
- Assets : `.open-next/assets`, binding `ASSETS`.
- Compatibilité : `nodejs_compat`, date déclarée dans `wrangler.jsonc`.
- `workers_dev` est activé.
- L'observabilité Cloudflare est activée.
- La variable de runtime `NAMESIA_DEPLOYMENT_ENVIRONMENT` distingue la production des previews.

Les valeurs précises restent définies par `wrangler.jsonc`, pas par ce résumé.

## Environnements Preview

Les PR internes peuvent créer un Worker nommé `pr-<numéro>`. Les previews utilisent le même code de base, mais la variable `NAMESIA_DEPLOYMENT_ENVIRONMENT` vaut `preview`.

Conditions actuelles :
- PR issue du dépôt Namesia ;
- auteur différent de `dependabot[bot]` ;
- variable GitHub `CLOUDFLARE_DEPLOY_ENABLED` égale à `true` ;
- secrets Cloudflare disponibles dans le contexte autorisé.

Les Previews sont accessibles publiquement sur `workers.dev` et portent l'en-tête `X-Robots-Tag: noindex` ; ce signal limite l'indexation mais ne constitue pas un contrôle d'accès. Elles utilisent la configuration publique du projet Supabase de production. Les comptes créés, connexions et récupérations utilisent donc le véritable projet Auth. L'administration est accessible uniquement à une session valide dont le rôle est confirmé côté serveur dans `private.admin_users`. Les mutations administrateur depuis une Preview sont refusées par `requireAdmin`. Les routes de la PR transmettent l'en-tête `Origin` à PostgREST ; les politiques RLS refusent toute origine navigateur non-production. Les requêtes serveur historiques sans `Origin` restent autorisées pendant la transition pour ne pas interrompre la version actuellement déployée. L'interface indique simplement « Lecture seule » ; aucun avertissement technique n'est affiché. Les lectures et prévisualisations restent disponibles pour les données prévues à cet effet. Exception : la route `GET /api/admin/settings/institutional` refuse les Previews, même pour un administrateur, afin de ne pas transférer le brouillon contenant potentiellement des coordonnées privées dans un Worker public de validation. Aucun secret privilégié Supabase n'est fourni au Worker. La fermeture de la PR déclenche le nettoyage de la Preview.

## Limitation des mesures anonymes

Le Worker déclare dans `wrangler.jsonc` le binding natif `SEARCH_METRICS_RATE_LIMITER` (120 événements par 60 secondes et par localisation Cloudflare). La route `/api/search/metrics` utilise une clé constante `search-metrics`, commune à tous les visiteurs, avant tout appel à Supabase. Aucun compte, cookie, session, adresse IP, fingerprint ou terme recherché ne sert de clé. Lorsqu'une limite est atteinte, l'API renvoie 429 et seule la mesure est abandonnée ; la recherche du catalogue continue.

Cette API Cloudflare est approximative et indépendante par localisation : des dépassements restent possibles et elle ne constitue ni une authentification ni une protection antifraude stricte. Le binding ne protège que le chemin qui traverse le Worker. La RPC Supabase publique reste appelable directement avec la clé publishable ; ces appels sont toutefois bornés par le compteur global PostgreSQL `private.search_metrics_rate_limit` (300 événements par minute), qui ne dépend d'aucune identité. Une limite stricte mondiale directement au niveau du Worker demanderait des Durable Objects ; le plafond SQL global couvre déjà les appels directs à la RPC, donc cette ressource n'est pas activée. Le binding n'ajoute ni stockage Namesia, ni KV, ni service payant distinct. Les chiffres de recherche restent donc des indicateurs qualitatifs susceptibles d'être influencés par l'automatisation.

## Production

Le déploiement est réalisé par GitHub Actions après un push sur `main`, ou par lancement manuel du workflow ciblant `main`, lorsque `CLOUDFLARE_DEPLOY_ENABLED` vaut `true`.

Aucun déploiement de production local n'est autorisé par le processus du dépôt. Une fusion sur `main` déclenche le workflow ; vérifier le résultat du déploiement et les contrôles HTTP post-déploiement avant d'annoncer la mise en production.

## Secrets et variables

Les secrets `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` sont consommés par GitHub Actions. Le contrôle `CLOUDFLARE_DEPLOY_ENABLED` est une variable de dépôt. Ne jamais copier leurs valeurs dans le code ou la documentation.

L'origine publique est définie par `NEXT_PUBLIC_SITE_URL` (variable GitHub, avec une origine workers.dev par défaut dans le workflow). Voir [`ENVIRONMENTS-AND-SECRETS.md`](ENVIRONMENTS-AND-SECRETS.md).

## Retour arrière et incident

En cas d'échec :
1. consulter le run GitHub Actions, ses jobs et ses logs ;
2. vérifier si le Worker précédent est toujours disponible ;
3. corriger la cause dans une PR ;
4. utiliser les mécanismes de déploiement/versions Cloudflare uniquement si une restauration est nécessaire et autorisée par les procédures du compte ;
5. vérifier les routes publiques, le catalogue, une fiche, robots/sitemap et les frontières d'administration.

Ne pas prétendre qu'un rollback a eu lieu sans confirmation Cloudflare.

## Worker MCP séparé

Le serveur de développement distant est un second Worker nommé `namesia-mcp`, distinct de l'application web `namesia`. Sa configuration est versionnée dans [`workers/namesia-mcp/wrangler.jsonc`](../../workers/namesia-mcp/wrangler.jsonc) et son architecture opérationnelle dans [`NAMESIA-MCP.md`](NAMESIA-MCP.md).

- Le Worker MCP utilise un namespace KV dédié (`OAUTH_KV`) pour l'état et les jetons OAuth.
- Le binding KV du fichier versionné est volontairement un identifiant fictif ; aucun namespace Cloudflare n'est créé automatiquement.
- `MCP_ENABLED=false` est la valeur versionnée par défaut. Le Worker ne sert que le health check tant qu'il n'a pas été activé.
- Le workflow [`namesia-mcp.yml`](../../.github/workflows/namesia-mcp.yml) valide le bundle en CI et ne déploie qu'après déclenchement manuel depuis `main`, avec la variable `NAMESIA_MCP_DEPLOY_ENABLED=true`.
- Le déploiement installe d'abord le binding KV et les secrets, puis active le Worker et contrôle `/health`.
- Le workflow principal [`cloudflare.yml`](../../.github/workflows/cloudflare.yml) ignore les changements MCP-only sur les push vers `main`, ce qui évite un déploiement web de production sans rapport. Les Previews PR restent actives pour toutes les PR ; la suite Playwright navigateur demeure opt-in via le label `diagnostic-playwright`.

Ce Worker n'ajoute pas de produit payant ; son utilisation reste dans les quotas du compte Cloudflare et de GitHub. Les prérequis OAuth, PAT et KV restent une action humaine suivie dans l'issue [#469](https://github.com/Nabouna32/Namesia/issues/469). Il ne faut pas activer le Worker avant la fin de cette configuration.
