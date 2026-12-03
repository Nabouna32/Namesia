# ADR-0057 — Serveur MCP distant de développement

- **Version :** 1.1
- **Décision prise le :** 2026-12-02 22:26:00 (Europe/Paris)
- **Mis à jour le :** 2026-12-03 08:59:59 (Europe/Paris)
- **Statut :** active
- **Décideur :** décision technique autonome dans le cadre de la mission déléguée par le propriétaire
- **Périmètre :** outillage de développement et d'exploitation GitHub de Namesia

## Contexte

Le développement de Namesia nécessite un accès distant aux sources, aux issues, aux pull requests, aux Actions, aux logs et aux artefacts, ainsi qu'un environnement éphémère pour les commandes shell et les diagnostics Playwright. L'outillage doit rester indépendant du runtime du site, ne pas introduire de service payant supplémentaire et ne pas exposer les secrets de déploiement à des scripts arbitraires.

## Décision

1. Créer un Worker Cloudflare distinct, `namesia-mcp`, dans `workers/namesia-mcp/`, avec ses dépendances et son lockfile propres.
2. Exposer MCP Streamable HTTP stateless sur `/mcp` avec `agents/mcp/server` et `@modelcontextprotocol/server`.
3. Héberger l'autorisation OAuth et le serveur MCP dans un seul Worker avec `@cloudflare/workers-oauth-provider`. L'identité amont est GitHub OAuth avec PKCE ; l'allowlist par défaut est limitée au login `Nabouna32`.
4. Utiliser un namespace KV dédié pour l'état OAuth et purger les données expirées quotidiennement.
5. Authentifier les opérations GitHub avec un fine-grained PAT limité au dépôt `Nabouna32/Namesia`. Les appels REST sont envoyés uniquement à `https://api.github.com`, sans liste blanche de chemins applicatifs ; les permissions effectives proviennent du PAT et des scopes MCP.
6. Séparer les capacités en scopes `mcp:read`, `mcp:write`, `mcp:secrets` et `mcp:runner`. `mcp:read` est obligatoire ; les autres scopes sont accordés explicitement et revérifiés dans chaque outil.
7. Utiliser des workflows GitHub Actions à la demande comme runners éphémères pour shell et Playwright. Les logs, exécutions et artefacts sont consultables via le MCP ; les artefacts expirent après un jour.
8. Ne transmettre aucun secret du dépôt ni le token automatique GitHub à un processus shell ou Playwright arbitraire. Les opérations sur les secrets sont faites par l'API GitHub : création/remplacement avec chiffrement sealed-box, liste des noms et suppression ; les valeurs existantes ne sont pas lisibles.
9. Garder `MCP_ENABLED=false` et un identifiant KV fictif dans la configuration versionnée. Le déploiement n'est permis que manuellement depuis `main`, après création humaine de la KV, de la GitHub OAuth App, du PAT et des secrets/variables nécessaires dans l'issue #469.
10. Ne pas ajouter de service payant, base de données supplémentaire, Durable Object ni dépendance au Worker web principal.
11. Émettre un événement d'audit structuré pour chaque appel GitHub et téléchargement d'archive : outil, cible, horodatage, acteur, résultat, statut HTTP, durée, identifiant de corrélation et SHA avant/après lorsque disponibles. Les corps de requête, commandes, scripts et valeurs sensibles sont exclus du journal. Le collecteur est non bloquant.

## Sécurité et limites

- Le jeton GitHub OAuth amont sert uniquement à lire le profil ; il n'est pas persisté dans les propriétés MCP. Seuls le login et l'identifiant numérique GitHub sont conservés.
- Le PAT est un secret Cloudflare du Worker, limité au dépôt. Il n'est jamais renvoyé au client ni placé dans les logs.
- Les scopes sont vérifiés dans les outils ; les opérations de secrets et runners nécessitent leur scope dédié.
- Les runners ne reçoivent aucun secret du dépôt. Les commandes et scripts fournis sont visibles dans les événements GitHub Actions ; les utilisateurs ne doivent pas y inclure de secret.
- Les logs retournés sont filtrés pour les formats courants de jetons. Cette redaction est une défense supplémentaire, pas une garantie contre les secrets transformés ou encodés.
- Les événements d'audit `namesia_mcp_audit` sont envoyés à Cloudflare Workers Observability sans corps, commandes, scripts ni valeurs secrètes. La journalisation est best-effort et non bloquante ; la rétention et l'échantillonnage dépendent de Cloudflare. Ce journal n'est pas immuable et ne garantit pas la restauration d'une opération.
- Les captures Playwright peuvent révéler ce qui est visible dans la page. Les traces détaillées sont facultatives.
- Les URL d'archive temporaires sont transmises uniquement à l'utilisateur authentifié qui demande l'artefact.
- L'activation de production reste bloquée jusqu'à l'action humaine #469 et au health check `ready`.

## Conséquences

### Positives

- Les outils de développement sont accessibles depuis un client MCP compatible OAuth, sans clé statique côté client.
- Le serveur peut lire et modifier le dépôt, gérer les secrets Actions, déclencher des workflows et récupérer leurs résultats.
- Les commandes et diagnostics sont exécutés dans des runners jetables, séparés de la production.
- Le site web conserve son pipeline et son runtime indépendants ; les changements MCP-only ne déclenchent pas son build/déploiement.
- Aucun service payant supplémentaire n'est introduit.

### Négatives et travaux restants

- La configuration initiale nécessite une action humaine : namespace KV, GitHub OAuth App, fine-grained PAT, secrets/variables GitHub et autorisation de déploiement.
- Les parcours Playwright authentifiés ne disposent pas de secrets de test injectés. Un environnement de test non-production et des identifiants explicitement autorisés devront faire l'objet d'une décision séparée.
- La capacité et la taille des artefacts sont limitées par les quotas GitHub Actions, Cloudflare Workers/KV et les limites de téléchargement MCP.
- Le Worker reste inactif tant que le déploiement manuel n'a pas été effectué.

## Alternatives examinées

- **Un jeton statique côté client :** rejeté, car il augmente le risque de fuite et ne fournit pas de consentement OAuth granulaire.
- **Un Worker MCP intégré au Worker web :** rejeté, car cela couple le cycle de déploiement et la surface d'attaque de l'application publique à l'outillage d'administration.
- **Deux Workers OAuth séparés :** rejeté pour cette première version, car un seul Worker combiné couvre le besoin sans service binding supplémentaire.
- **Durable Objects pour les sessions MCP :** rejetés, car le transport stateless et KV suffisent au périmètre actuel.
- **Secrets du dépôt transmis aux runners arbitraires :** rejetés, car ils permettraient l'exfiltration par une commande ou un script libre.
