# Dépendances et correctifs de sécurité

- **Version :** 1.1
- **Mis à jour le :** 2026-12-01 23:02:47 (Europe/Paris)

Ce document décrit les correctifs temporaires appliqués aux dépendances transitives et les conditions vérifiables de leur retrait.

## Correctifs temporaires actifs

| Paquet | Version résolue | Chaîne transitive | Condition de retrait |
| --- | --- | --- | --- |
| `terser` | `5.51.3` | `@opennextjs/cloudflare@1.20.19` → `@opennextjs/aws@4.2.1` → `@node-minify/terser@10.5.0` → `terser@5.46.0` | Une version stable d'OpenNext doit accepter une version corrigée de `@node-minify/terser` sans retour de version majeur incompatible. |
| `ws` | `8.23.0` | `wrangler@4.167.0` / OpenNext → `miniflare@5.20261123.0-beta` → `ws@8.21.0` | Une version stable de Wrangler/Miniflare ou d'OpenNext doit accepter `ws@8.23.0` sans préversion imposée ni rétrogradation d'OpenNext. |

Les deux valeurs résolues sont confirmées dans `package-lock.json`. Elles restent des correctifs temporaires, pas des versions déclarées directement par Namesia.

## Blocage Dependabot constaté le 1er décembre 2026

Les exécutions suivantes ont échoué pendant la résolution, avant de produire une mise à jour compatible :

- [Terser — run #46727924719](https://github.com/Nabouna32/Namesia/actions/runs/46727924719) : Dependabot a identifié `@node-minify/terser@10.5.0` comme contrainte de `terser@5.46.0`. Son autre chemin aurait rétrogradé `@opennextjs/cloudflare` de `1.20.19` à `0.2.1`.
- [ws — run #46727925285](https://github.com/Nabouna32/Namesia/actions/runs/46727925285) : Dependabot a identifié `miniflare@5.20261123.0-beta` comme contrainte de `ws@8.21.0`. Son autre chemin aurait rétrogradé `@opennextjs/cloudflare` de `1.20.19` à `0.5.6`.

Ces rétrogradations sont rejetées : elles ne constituent pas une mise à jour acceptable de la chaîne de build et d'exécution. Aucune préversion amont ne doit être adoptée pour contourner l'absence de version stable compatible.

Le suivi du retrait est centralisé dans [l'issue #447](https://github.com/Nabouna32/Namesia/issues/447).

## Régénération du lockfile

Le lockfile est généré par npm dans GitHub Actions, jamais modifié manuellement ni régénéré sur un poste local.

- Runtime utilisé lors du correctif : Node.js 26.13.1 et npm 11.20.0.
- Commande : `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`.
- Exécution : [workflow #46728489919](https://github.com/Nabouna32/Namesia/actions/runs/46728489919).
- Commit automatisé : `39489753b478eb0818d8ac8e01ac703f12b6b6c8`.

Le workflow de génération était temporaire et a été supprimé après usage ; il ne fait pas partie des workflows permanents du dépôt.

## Validation obligatoire avant retrait

1. Une version stable des dépendances parentes accepte les versions corrigées sans rétrogradation ni override résiduel.
2. Le lockfile est régénéré dans GitHub Actions et confirme les versions transitives réellement résolues.
3. Les audits npm, les tests, TypeScript et le build réussissent.
4. La Preview Cloudflare et les parcours Playwright réussissent.
5. Les alertes GitHub correspondantes sont effectivement closes.

Ne pas retirer les correctifs sur la seule base d'une plage semver théorique ou d'une mise à jour du manifeste : contrôler le lockfile et l'état des alertes.
