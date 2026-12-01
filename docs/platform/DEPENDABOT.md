# Exploitation de Dependabot

- **Version :** 1.2
- **Mis à jour le :** 2026-12-01 22:46:31 (Europe/Paris)

## Périmètre

Ce guide décrit le comportement configuré dans [`.github/dependabot.yml`](../../.github/dependabot.yml). Le fichier YAML reste la source de vérité des paramètres exécutés.

## Écosystèmes suivis

Deux écosystèmes sont surveillés à la racine du dépôt :
- `npm` pour les dépendances du projet ;
- `github-actions` pour les actions utilisées par les workflows.

## Planification et regroupement

Les deux écosystèmes sont vérifiés chaque jour calendaire à 12 h, fuseau `Europe/Paris`, via une planification cron. Le choix de cron évite la limite de la fréquence `daily`, qui ne s'exécute que du lundi au vendredi. Un délai minimal d'un jour (`cooldown.default-days: 1`) est appliqué aux mises à jour de version afin de limiter l'exposition aux publications compromises sans laisser une semaine de retard. La documentation GitHub indique que le délai configurable doit être compris entre 1 et 90 jours et que le cooldown ne retarde pas les mises à jour de sécurité. Vérification : [options Dependabot — cooldown](https://docs.github.com/fr/code-security/reference/supply-chain-security/dependabot-options-reference#cooldown), le 1 décembre 2026.

Les mises à jour de la chaîne Cloudflare/OpenNext (`@opennextjs/*`, `glob`, `minimatch`, `wrangler`) sont regroupées dans une PR `cloudflare-toolchain`. Ces dépendances interagissent dans le même environnement de build et leurs mises à jour transitives peuvent sinon produire plusieurs PR redondantes. Les autres dépendances restent isolées dans leurs PR respectives.

## Limite de PR ouvertes

La limite configurée est de 1 000 PR ouvertes par écosystème. Cette valeur est volontairement très haute et ne constitue pas un mécanisme de maîtrise du flux. Si le volume devient gênant, réévaluer cette limite plutôt que d'ajouter un traitement automatique.

## Revue et fusion

- Les PR Dependabot sont indépendantes des PR de travail humaines ; elles constituent l'exception documentée à la règle d'une seule PR de travail ouverte.
- Aucune fusion automatique n'est configurée ni autorisée par ce guide.
- Examiner le changelog et les notes de version, les changements de comportement, les ruptures potentielles et les avis de sécurité.
- Vérifier les SHA épinglés pour les actions GitHub et relire le code amont avant toute mise à jour.
- Laisser GitHub Actions exécuter les contrôles applicables. Les PR Dependabot ne reçoivent pas les secrets Cloudflare et ne créent pas de Preview ; ne jamais contourner cette frontière de confiance. Pour une Preview complète, reprendre les mêmes changements sur une branche Namesia distincte, sans exposer de secret au bot.
- Fusionner manuellement uniquement après revue et succès des contrôles requis.

## Diagnostic

Vérifier la configuration dans `.github/dependabot.yml`, puis consulter l'historique des PR Dependabot et les runs GitHub Actions associés. Une PR en attente ne doit pas être fusionnée uniquement parce qu'elle est générée par Dependabot.

## Évolution de la configuration

Toute modification de calendrier, écosystème, cooldown ou limite doit être expliquée dans la PR et ce document doit être actualisé dans la même PR.
