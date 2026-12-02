# Dépendances et correctifs de sécurité

- **Version :** 1.4
- **Mis à jour le :** 2026-12-02 22:26:00 (Europe/Paris)

Ce document décrit les correctifs temporaires appliqués aux dépendances transitives et les conditions vérifiables de leur retrait.

## Correctifs temporaires actifs

| Paquet | Version résolue | Chaîne transitive | Condition de retrait |
| --- | --- | --- | --- |
| `terser` | `5.51.4` | `@opennextjs/cloudflare@1.20.19` → `@opennextjs/aws@4.2.1` → `@node-minify/terser@10.5.0` → `terser@5.46.0` | Une version stable d'OpenNext doit accepter une version corrigée de `@node-minify/terser` sans retour de version majeur incompatible. |
| `ws` | `8.23.1` | `wrangler@4.167.0` / OpenNext → `miniflare@5.20261123.0-beta` → `ws@8.21.0` | Une version stable de Wrangler/Miniflare ou d'OpenNext doit accepter `ws@8.23.1` sans préversion imposée ni rétrogradation d'OpenNext. |

Les deux valeurs résolues sont confirmées dans `package-lock.json`. Les correctifs ont été actualisés vers les derniers patchs stables disponibles ; ils restent des overrides temporaires, pas des versions déclarées directement par Namesia. Aucun parent stable n'a encore supprimé la contrainte transitive identifiée, donc les overrides sont conservés.

## Blocage Dependabot constaté le 1er décembre 2026

Les exécutions suivantes ont échoué pendant la résolution, avant de produire une mise à jour compatible :

- [Terser — run #46727924719](https://github.com/Nabouna32/Namesia/actions/runs/46727924719) : Dependabot a identifié `@node-minify/terser@10.5.0` comme contrainte de `terser@5.46.0`. Son autre chemin aurait rétrogradé `@opennextjs/cloudflare` de `1.20.19` à `0.2.1`.
- [ws — run #46727925285](https://github.com/Nabouna32/Namesia/actions/runs/46727925285) : Dependabot a identifié `miniflare@5.20261123.0-beta` comme contrainte de `ws@8.21.0`. Son autre chemin aurait rétrogradé `@opennextjs/cloudflare` de `1.20.19` à `0.5.6`.

Ces rétrogradations sont rejetées : elles ne constituent pas une mise à jour acceptable de la chaîne de build et d'exécution. Aucune préversion amont ne doit être adoptée pour contourner l'absence de version stable compatible.

Le suivi du retrait est centralisé dans [l'issue #447](https://github.com/Nabouna32/Namesia/issues/447).

## Régénération du lockfile

Le lockfile est généré par npm dans GitHub Actions, jamais modifié manuellement ni régénéré sur un poste local.

- Workflow permanent : [`refresh-dependency-lock.yml`](../.github/workflows/refresh-dependency-lock.yml).
- Runtime : Node.js défini par `.nvmrc`.
- Génération : `npm install --package-lock-only --ignore-scripts --no-audit --no-fund --lockfile-version=3`.
- Vérification d'installabilité : `npm ci --ignore-scripts --no-audit --no-fund`.
- Exécution du présent correctif : [workflow #46965382655](https://github.com/Nabouna32/Namesia/actions/runs/46965382655), artefact `dependency-lockfile` produit et vérifié avant intégration.

Le workflow commit automatiquement le lockfile généré sur la branche de maintenance, puis déclenche explicitement la CI principale sur le nouveau SHA. Le checkout conserve `persist-credentials: false` ; le jeton `GITHUB_TOKEN` n'est disponible qu'après l'installation npm sans scripts. Les permissions `contents: write` et `actions: write` sont limitées au job et aux branches `chore/refresh-*` / `chore/deps-*`. Le niveau global reste `contents: read`. L'artefact est conservé un jour pour inspection.

## Validation obligatoire avant retrait

1. Une version stable des dépendances parentes accepte les versions corrigées sans rétrogradation ni override résiduel.
2. Le lockfile est régénéré dans GitHub Actions et confirme les versions transitives réellement résolues.
3. Les audits npm, les tests, TypeScript et le build réussissent.
4. La Preview Cloudflare et les parcours Playwright réussissent.
5. Les alertes GitHub correspondantes sont effectivement closes.

Ne pas retirer les correctifs sur la seule base d'une plage semver théorique ou d'une mise à jour du manifeste : contrôler le lockfile et l'état des alertes.

## Lockfile du Worker MCP

Le serveur MCP est un paquet autonome dans `workers/namesia-mcp/` : il possède son propre `package.json` et son propre `package-lock.json`. Ses dépendances exactes (`agents`, `@modelcontextprotocol/server`, `@cloudflare/workers-oauth-provider`, `libsodium-wrappers`, `fflate`, `zod`, Wrangler et TypeScript) ne sont pas ajoutées au runtime ni au manifeste de l'application web.

Le workflow [`refresh-dependency-lock.yml`](../.github/workflows/refresh-dependency-lock.yml) régénère les deux lockfiles sur une branche de maintenance `chore/refresh-*`, puis vérifie l'installation. La CI MCP installe uniquement le paquet isolé avec `npm ci --prefix workers/namesia-mcp`. Les mises à jour du Worker ne doivent pas modifier le lockfile racine sans besoin explicite.

Le paquet MCP déclare aussi une politique `allowScripts` versionnée : seuls les scripts d'installation épinglés de `esbuild@0.28.2` et `workerd@1.20261123.1`, requis par Wrangler, sont autorisés ; `core-js-pure` est explicitement refusé. Ne pas remplacer cette liste par une approbation globale de tous les scripts npm.
