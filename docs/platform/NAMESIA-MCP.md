# Namesia MCP — Serveur de développement distant

- **Version :** 1.2
- **Mis à jour le :** 2026-12-03 09:09:43 (Europe/Paris)
- **ADR :** [ADR-0057](../decisions/ADR-0057-MCP-REMOTE-DEVELOPER-TOOLS.md)
- **Suivi :** [Issue #450](https://github.com/Nabouna32/Namesia/issues/450) · [Action humaine #469](https://github.com/Nabouna32/Namesia/issues/469)

## Objectif et état

Namesia MCP fournit un point d'accès distant, authentifié et limité au dépôt `Nabouna32/Namesia` pour accélérer le développement, le diagnostic et l'exploitation GitHub. Il est séparé du Worker web `namesia` et n'ajoute aucune dépendance au runtime Next.js.

Le code est versionné dans `workers/namesia-mcp/`. Le Worker reste **désactivé par défaut** : `MCP_ENABLED=false`, identifiant KV fictif dans le fichier versionné et déploiement uniquement par déclenchement manuel après l'action humaine #469. Aucun identifiant, jeton ou secret réel n'est commité.

## Architecture

- **Runtime :** Cloudflare Worker `namesia-mcp`, configuration `workers/namesia-mcp/wrangler.jsonc`.
- **Transport :** MCP Streamable HTTP stateless sur `/mcp`, via `agents/mcp/server` et `@modelcontextprotocol/server`.
- **OAuth :** `@cloudflare/workers-oauth-provider` en mode combiné dans un seul Worker ; endpoints d'autorisation, de jeton, d'enregistrement dynamique et métadonnées protégées.
- **Identité :** connexion GitHub OAuth avec PKCE ; seul le login `Nabouna32` est autorisé par défaut. Les propriétés OAuth conservées sont limitées à l'identifiant numérique et au login GitHub. Le jeton OAuth amont est utilisé pour lire le profil puis abandonné.
- **Persistance OAuth :** namespace Cloudflare KV `OAUTH_KV`, purge des données expirées chaque jour à 03:00 UTC.
- **API GitHub :** appels REST vers l'origine fixe `https://api.github.com`, authentifiés par un fine-grained PAT limité au dépôt Namesia. Aucun en-tête d'authentification n'est renvoyé au client MCP.
- **Isolation :** dépendances et lockfile propres au Worker ; le CI web ignore les changements MCP-only ; le déploiement web de production les ignore sur push vers `main`. Les PR uniquement MCP/documentation ignorent aussi le build web et la Preview Cloudflare ; une PR mixte qui touche le site conserve sa Preview (sans Playwright sauf label explicite).

Le serveur n'utilise ni base de données supplémentaire, ni Durable Object, ni service payant supplémentaire. L'utilisation reste soumise aux quotas Cloudflare Workers/KV et GitHub.

## Scopes OAuth

| Scope | Capacités |
| --- | --- |
| `mcp:read` | Lecture GitHub et consultation des exécutions |
| `mcp:write` | Écritures GitHub ordinaires via l'API |
| `mcp:secrets` | Gérer les secrets de dépôt/environnement et les variables GitHub ; les valeurs de variables sont masquées à la lecture |
| `mcp:runner` | Gérer les workflows/exécutions Actions, déclencher shell/Playwright et consulter logs/artefacts |

`mcp:read` est obligatoire. Les autres scopes sont accordés explicitement sur l'écran de consentement et contrôlés à nouveau par les outils. Les opérations sur les secrets et les runners ne sont pas autorisées par le seul fait d'être connecté.

## Outils MCP

| Outil | Fonction |
| --- | --- |
| `namesia_whoami` | Vérifier le login GitHub et les scopes accordés |
| `github_api_request` | Requête REST générique sur `api.github.com`, sans liste blanche de chemins ; l'origine est fixe et les droits effectifs sont ceux du PAT |
| `github_list_action_secrets` | Lister les noms et dates des secrets, jamais leurs valeurs |
| `github_set_action_secret` | Chiffrer une valeur avec la clé publique du dépôt et l'envoyer via sealed box GitHub |
| `github_delete_action_secret` | Supprimer un secret Actions par son nom |
| `run_shell` | Exécuter une commande arbitraire sur un runner GitHub Actions éphémère |
| `run_playwright` | Exécuter un scénario Playwright arbitraire et produire captures/vidéos ; trace détaillée facultative |
| `find_workflow_run`, `get_workflow_run` | Retrouver et consulter une exécution |
| `get_workflow_logs` | Récupérer les logs texte avec masquage des formats de jetons connus |
| `list_workflow_artifacts`, `download_workflow_artifact` | Lister et télécharger les artefacts ; les images et textes sont transmis directement, les fichiers binaires via URL d'archive temporaire |

### Journal d'audit

Chaque appel à l'API GitHub et chaque téléchargement d'archive émet un événement structuré `namesia_mcp_audit` dans les logs du Worker Cloudflare. Il contient l'identifiant de requête, l'horodatage, l'outil MCP, l'action HTTP, la cible sans paramètres de requête, l'identité GitHub, le statut, la durée, le statut HTTP et les SHA avant/après lorsqu'ils sont présents. Les dispatchs Actions conservent aussi leur identifiant de corrélation.

Le journal n'inclut jamais le corps des requêtes, les valeurs de secrets, les tokens, les commandes shell ni les scripts Playwright. Les erreurs sont identifiées par leur type, pas par leur message. L'écriture du log est volontairement non bloquante : une indisponibilité du collecteur ne doit pas annuler une opération.

Ces événements sont consultables dans Cloudflare Workers Observability. Ils restent soumis à la rétention, à l'échantillonnage et à la disponibilité de Cloudflare ; ce n'est ni un registre immuable ni une garantie de restauration. Les opérations GitHub restent la source de vérité pour retrouver l'état réel du dépôt.

### Frontière des secrets des runners

Les workflows shell et Playwright **n'injectent aucun secret du dépôt dans une commande ou un script arbitraire**. Cette frontière évite qu'un scénario libre puisse exfiltrer les secrets de déploiement. Le runner reçoit uniquement le checkout demandé et son environnement éphémère ; le token automatique GitHub n'est pas exposé au processus utilisateur.

Les opérations GitHub authentifiées passent par le serveur MCP et son PAT. Les valeurs des secrets ne sont jamais lisibles via l'API GitHub ; le serveur sait uniquement les créer/remplacer (après chiffrement) ou les supprimer. Pour tester un parcours authentifié dans Playwright, une décision distincte sur des identifiants de test non-production et leur exposition limitée sera nécessaire.

Les commandes et scripts fournis au runner sont visibles dans l'événement GitHub Actions. Ne place pas de secret dans ces entrées. Les logs téléchargés sont masqués avant retour ; les artefacts Playwright peuvent contenir des informations visibles dans la page et restent accessibles aux personnes autorisées au dépôt pendant un jour.

## Déploiement — action humaine requise

Le workflow [`namesia-mcp.yml`](../../.github/workflows/namesia-mcp.yml) sépare validation et déploiement. La validation s'exécute sur PR/push ; le déploiement est manuel, uniquement depuis `main`, et exige la variable `NAMESIA_MCP_DEPLOY_ENABLED=true`.

L'action humaine #469 doit :

1. Créer un namespace KV Cloudflare et relever son identifiant.
2. Créer une GitHub OAuth App avec l'URL de callback exacte : `https://namesia-mcp.nabouna.workers.dev/oauth/callback`.
3. Créer un fine-grained PAT limité au seul dépôt `Nabouna32/Namesia`, avec `Contents`, `Issues`, `Pull requests`, `Actions`, `Workflows`, `Secrets` et `Variables` en lecture/écriture, et `Metadata` en lecture. Ajouter `Deployments`/`Environments` si ces API doivent être pilotées ; `Administration` en lecture/écriture uniquement si la gestion des paramètres, protections de branches ou webhooks est explicitement requise.
4. Ajouter les secrets GitHub du dépôt :
   - `NAMESIA_MCP_GITHUB_API_TOKEN`
   - `NAMESIA_MCP_GITHUB_OAUTH_CLIENT_ID`
   - `NAMESIA_MCP_GITHUB_OAUTH_CLIENT_SECRET`
   - les secrets Cloudflare déjà utilisés par le déploiement principal : `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`.
5. Ajouter les variables du dépôt `NAMESIA_MCP_KV_ID` et `NAMESIA_MCP_DEPLOY_ENABLED=true`.
6. Déclencher manuellement le workflow **Namesia MCP Worker** depuis `main`.

Le workflow déploie d'abord le Worker désactivé avec le vrai binding KV, installe les secrets Cloudflare, puis active le Worker et vérifie `/health`. En cas de besoin, remettre `MCP_ENABLED=false` et redéployer désactive immédiatement l'API.

## Configuration d'un client MCP

URL du serveur : `https://namesia-mcp.nabouna.workers.dev/mcp`.

Le client doit prendre en charge OAuth 2.1 / PKCE et l'enregistrement dynamique. Aucune clé statique ne doit être copiée dans la configuration du client. L'utilisateur se connecte avec GitHub et n'accorde que les scopes nécessaires.

## Validation et exploitation

- `npm ci --prefix workers/namesia-mcp`
- `npm --prefix workers/namesia-mcp run typecheck`
- `npm --prefix workers/namesia-mcp run test`
- `npm --prefix workers/namesia-mcp run build` (dry-run Wrangler, aucun déploiement)
- Workflows runners : `mcp-runner.yml` et `mcp-playwright.yml`, déclenchés uniquement par `workflow_dispatch`.
- Artefacts runner : rétention d'un jour ; workspace complet facultatif, avec exclusions récursives des fichiers `.env*`, configurations npm/Python/Git, répertoires SSH/AWS/Kubernetes/Azure, identifiants cloud, fichiers de credentials, clés/certificats et états Terraform ; les tests vérifient aussi les chemins imbriqués.
- Le serveur ne doit pas être activé tant que l'action #469 n'est pas terminée et que le health check n'est pas `ready`.

Les tests `namesia-mcp-audit` et `namesia-mcp-artifact-exclusions` vérifient la journalisation sans charge utile sensible et l'exclusion des secrets imbriqués. Les validations sont exécutées dans GitHub Actions. Aucun build ni test local n'est requis pour ce chantier.
