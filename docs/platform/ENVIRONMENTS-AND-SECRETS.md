# Environnements et secrets

- **Version :** 1.6
- **Mis à jour le :** 2026-12-02 22:26:00 (Europe/Paris)

## Principe

Les environnements de développement, Preview et production doivent être distingués. Les valeurs publiques de configuration peuvent être présentes dans le navigateur ; les secrets privilégiés restent dans les paramètres sécurisés de GitHub Actions ou du fournisseur concerné.

## Variables publiques

Les variables suivantes sont publiques par conception et ne doivent jamais contenir de secret :
- `NEXT_PUBLIC_SUPABASE_URL` : origine du projet Supabase ;
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` : clé publishable Supabase ;
- `NEXT_PUBLIC_SITE_URL` : origine canonique du site.

Le fichier [`.env.example`](../../.env.example) fournit les noms et valeurs de configuration publique de référence pour le développement et les workflows. Le code valide la configuration Supabase dans `lib/supabase/config.ts`.

## Secrets GitHub Actions

Les secrets Cloudflare utilisés par le workflow sont :
- `CLOUDFLARE_API_TOKEN` ;
- `CLOUDFLARE_ACCOUNT_ID`.

La variable `CLOUDFLARE_DEPLOY_ENABLED` active ou désactive les opérations de déploiement et de Preview. Elle n'est pas un secret.

Le déploiement des Edge Functions Supabase utilise :
- le secret `SUPABASE_ACCESS_TOKEN`, jeton d'accès à la plateforme Supabase utilisé par le CLI ;
- la variable `SUPABASE_PROJECT_REF`, référence publique du projet Supabase, qui doit correspondre à `project_id` dans `supabase/config.toml`.

Ces deux valeurs sont nécessaires uniquement au workflow de déploiement sur `main`. Si elles ne sont pas configurées, le workflow signale l'absence et ne déploie pas. La clé `SUPABASE_SERVICE_ROLE_KEY` n'est pas un secret GitHub : elle reste dans l'environnement d'exécution Supabase Edge Functions et ne doit jamais être copiée dans GitHub Actions ou dans le dépôt.

Ne jamais :
- committer un secret dans Git ;
- afficher une valeur de secret dans un log, une issue ou une PR ;
- copier une clé privilégiée dans un fichier `NEXT_PUBLIC_*` ;
- transmettre des secrets Cloudflare à un fork ou à une PR Dependabot.

## Séparation des environnements

- Le build CI utilise la configuration publique déclarée dans le workflow.
- Les Workers Preview sont isolés par PR, mais leur backend Supabase n'est pas isolé : le build utilise la configuration publique du projet Supabase de production.
- Le Worker distingue le contexte Preview et production via `NAMESIA_DEPLOYMENT_ENVIRONMENT` ; toutes les mutations administrateur sont refusées côté serveur en Preview. L'interface affiche seulement l'état « Lecture seule », sans avertissement technique.
- Les comptes créés depuis une Preview sont de vrais comptes du projet Auth de production. Les URL de retour e-mail doivent être autorisées dans la configuration Auth Supabase pour que confirmation et récupération aboutissent sur l'origine Preview.
- L'administration reste protégée par la vérification serveur de la session et du rôle `private.admin_users`, ainsi que par le contrôle strict de l'en-tête `Origin`. Les mutations passent par `requireAdmin` ; les politiques RLS refusent les origines navigateur non-production. Les requêtes serveur historiques sans `Origin` restent autorisées pendant la transition pour préserver la version déjà déployée. Les lectures sont autorisées en Preview ; les imports, publications et réglages y sont refusés.
- L'URL Preview est publique : `noindex` n'est pas une authentification. Ne pas y saisir de contenu privé ni partager son URL comme un espace confidentiel.
- Les paramètres Supabase Auth et les clés privilégiées sont gérés dans le Dashboard Supabase, jamais déduits d'un fichier du dépôt.

## Rotation et incident

En cas d'exposition suspectée :
1. identifier le secret concerné et les systèmes qui l'utilisent ;
2. révoquer ou faire tourner le secret depuis le fournisseur ;
3. mettre à jour le secret dans GitHub Actions ou le gestionnaire approprié ;
4. vérifier les runs et services concernés ;
5. documenter l'incident sans publier la valeur compromise.

La rotation d'un secret n'autorise pas à afficher son ancienne ou sa nouvelle valeur dans le suivi public.

## Secrets et variables du Worker MCP

Le Worker distant `namesia-mcp` est isolé du Worker web. Les noms suivants sont des prérequis de l'action humaine [#469](https://github.com/Nabouna32/Namesia/issues/469) ; aucune valeur réelle ne doit apparaître dans Git, les fichiers de configuration ou les logs.

### Secrets GitHub du dépôt

| Secret | Usage |
| --- | --- |
| `NAMESIA_MCP_GITHUB_API_TOKEN` | Fine-grained PAT limité au dépôt `Nabouna32/Namesia` |
| `NAMESIA_MCP_GITHUB_OAUTH_CLIENT_ID` | Identifiant de la GitHub OAuth App |
| `NAMESIA_MCP_GITHUB_OAUTH_CLIENT_SECRET` | Secret de la GitHub OAuth App |
| `CLOUDFLARE_API_TOKEN` | Déploiement Wrangler, déjà utilisé par le Worker web |
| `CLOUDFLARE_ACCOUNT_ID` | Compte Cloudflare, déjà utilisé par le Worker web |

### Variables GitHub du dépôt

| Variable | Usage |
| --- | --- |
| `NAMESIA_MCP_KV_ID` | Identifiant hexadécimal du namespace KV dédié |
| `NAMESIA_MCP_DEPLOY_ENABLED` | Verrou de déploiement manuel ; doit être explicitement `true` après configuration |

### Secrets Cloudflare du Worker

Le workflow manuel copie les trois secrets GitHub MCP vers les secrets du Worker :

- `NAMESIA_GITHUB_API_TOKEN`
- `NAMESIA_GITHUB_OAUTH_CLIENT_ID`
- `NAMESIA_GITHUB_OAUTH_CLIENT_SECRET`

Le fichier Wrangler ne contient qu'un identifiant KV fictif et `MCP_ENABLED=false`. Le workflow remplace l'identifiant par la variable du dépôt, déploie d'abord le Worker désactivé, installe les secrets Cloudflare, puis redéploie avec `MCP_ENABLED=true`. La vérification `/health` doit répondre `ready`.

### Frontière des runners

Les workflows `mcp-runner.yml` et `mcp-playwright.yml` n'injectent **aucun secret du dépôt** dans les commandes shell ou scripts navigateur arbitraires. Le token automatique GitHub n'est pas transmis au processus utilisateur. Les opérations authentifiées sur GitHub passent par le serveur MCP et son PAT ; les outils de gestion des secrets peuvent créer/remplacer (avec chiffrement sealed-box), lister les noms et supprimer, mais ne peuvent pas lire les valeurs existantes.

Ne jamais placer de secret dans les inputs de workflow, les commandes, les scripts Playwright, les patches ou les captures. Les commandes et scripts sont conservés dans les événements GitHub Actions. Les logs retournés par MCP sont filtrés, mais aucune redaction ne peut garantir la suppression de secrets transformés, encodés ou visibles dans une capture. Les identifiants de test destinés aux parcours authentifiés nécessitent une action humaine distincte et un environnement non-production dédié.
