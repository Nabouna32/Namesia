# Dépendances et correctifs de sécurité

- **Version :** 1.0
- **Mis à jour le :** 2026-12-01 20:37:09 (Europe/Paris)

Ce document est la référence pour les overrides npm maintenus dans `package.json` et leur retrait.

## Overrides de sécurité actifs

| Paquet | Version épinglée | Origine transitive | Critère de retrait |
| --- | --- | --- | --- |
| `terser` | `5.51.3` | Chaîne de minification de build via `@node-minify/terser` et OpenNext | Retirer seulement quand la chaîne amont accepte une version corrigée et que le lockfile confirme cette résolution. |
| `ws` | `8.23.0` | Dépendance WebSocket transitive de l'environnement Miniflare/OpenNext | Retirer seulement quand la chaîne amont accepte une version corrigée et que le lockfile confirme cette résolution. |

Les versions sont exactes pour conserver une résolution déterministe. Ces overrides compensent les contraintes transitives amont qui empêchaient Dependabot de proposer directement les versions corrigées.

## Régénération du lockfile

Le lockfile est généré par npm dans GitHub Actions, jamais modifié manuellement ni régénéré sur un poste local.

- Runtime utilisé : Node.js 26.13.1 et npm 11.20.0.
- Commande : `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`.
- Exécution de génération : [workflow #46728489919](https://github.com/Nabouna32/Namesia/actions/runs/46728489919).
- Commit automatisé du lockfile : `39489753b478d3b2e3b4cfe64c7b9f4b0d5f7c8a`.
- Résolution confirmée dans `package-lock.json` : `node_modules/terser@5.51.3` et `node_modules/ws@8.23.0`.

Le workflow de génération était temporaire et a été supprimé après cette exécution. Il ne fait pas partie de la production ni du dépôt final.

## Validation obligatoire

Après toute modification des overrides ou du lockfile, la CI doit confirmer :

1. `npm ci` sans divergence entre manifeste et lockfile.
2. `npm audit --omit=dev --audit-level=high` et `npm audit --audit-level=high`.
3. Tests, vérifications TypeScript et build.
4. Preview Cloudflare et parcours Playwright avant fusion.

Ne retirer aucun override sur la seule base d'une plage semver annoncée par une dépendance : vérifier les versions réellement résolues dans le lockfile et l'état des alertes GitHub.
