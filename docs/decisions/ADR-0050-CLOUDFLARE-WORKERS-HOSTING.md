# ADR-0050 — Hébergement Next.js sur Cloudflare Workers

- **Statut :** active
- **État opérationnel :** production Cloudflare active ; migration d'hébergement terminée
- **Version :** 1.4
- **Décision prise le :** 2026-11-25 (heure non consignée)
- **Mis à jour le :** 2026-11-29 21:20:47 (Europe/Paris)
- **Portée :** hébergement, builds, déploiements et previews de Namesia

## Contexte

Namesia est une application Next.js 16 App Router avec rendu serveur, Route Handlers, administration Supabase Auth et PostgreSQL. Le précédent hébergement Vercel a été supprimé après le transfert de la production vers Cloudflare Workers. L'application reste servie par `https://namesia.nabouna.workers.dev`.

Le besoin est un hébergement compatible avec Next.js, dont les builds et déploiements sont maîtrisés dans GitHub Actions, sans dépendance à un quota de builds tiers.

## Challenge

- **Cloudflare Pages en export statique :** incompatible avec les routes serveur, l'administration et les Route Handlers actuels.
- **Workers Builds :** simple à connecter, mais ferait exécuter les builds par Cloudflare au lieu de GitHub Actions ; ce n'est pas le flux recherché.
- **vinext :** voie recommandée par Cloudflare pour les nouvelles applications Next.js, mais le projet est déjà construit sur Next.js et vinext reste en développement actif avec des écarts de compatibilité documentés.
- **OpenNext :** adaptateur qui consomme le build Next.js standard et documente le support d'App Router, SSR, Route Handlers, RSC et des principales fonctionnalités utilisées ici.

## Décision

Utiliser **Cloudflare Workers Free**, avec **GitHub Actions comme moteur de build et d'orchestration** et **OpenNext for Cloudflare** comme adaptateur.

- Le Worker de production s'appelle `namesia` et utilise le sous-domaine `nabouna.workers.dev` du compte Cloudflare.
- Le build est produit dans GitHub Actions avec des versions d'outils explicitement épinglées dans les workflows.
- La branche `main` déploie le Worker de production via `opennextjs-cloudflare deploy`, uniquement après fusion d'une PR. Le workflow peut aussi être lancé manuellement sur `main`.
- Les Pull Requests internes humaines créent ou mettent à jour une **Workers Preview** nommée `pr-<numéro>` via `wrangler preview`. Le workflow `.github/workflows/cloudflare.yml` commente l'URL dans la PR, vérifie le HTML, le catalogue public et l'en-tête `X-Robots-Tag: noindex`, puis supprime la Preview à la fermeture de la PR.
- Les secrets Cloudflare ne sont jamais exposés aux PR provenant de forks ni aux PR créées par Dependabot. Les PR Dependabot exécutent toujours le build et les vérifications qualité, mais ne créent ni ne suppriment de Preview, car leurs exécutions ne disposent pas des secrets Cloudflare. Cette exclusion évite un échec de déploiement attendu sans affaiblir les contrôles de code.
- Les Previews sont publiques par défaut sur `workers.dev` et portent l'en-tête `X-Robots-Tag: noindex`. Cette directive ne constitue pas un contrôle d'accès.
- Le bloc Wrangler `previews` définit explicitement `NAMESIA_DEPLOYMENT_ENVIRONMENT=preview`, distinct de `production`. Le projet Supabase utilisé par le build reste cependant celui de production : les comptes créés depuis une Preview sont de vrais comptes Auth de production.
- L'administration est disponible depuis une Preview, mais reste soumise à une session Supabase valide et au rôle privé `private.admin_users`, revérifié côté serveur sur chaque route. Les mutations exigent un `Origin` strictement identique à l'origine de la requête.
- Les imports et publications depuis une Preview écrivent dans la base de production et peuvent modifier le catalogue public. Un avertissement explicite est affiché sur la page d'administration avant ces opérations.
- Les fichiers lus à l'exécution via `node:fs` doivent être inclus explicitement dans le système de fichiers virtuel du Worker. Wrangler utilise `find_additional_modules`, une règle `Text` et `preserve_file_names` pour embarquer la police Open Graph à son chemin attendu ; les fichiers non importés ne sont pas présents automatiquement dans `/bundle`.
- Aucune clé privilégiée Supabase n'est fournie au Worker. Les Previews n'utilisent que l'URL publique et la clé publishable du projet ; RLS et les privilèges SQL restent applicables.
- L'ancien projet et le domaine Vercel ont été supprimés par le propriétaire ; Cloudflare Workers est désormais l'unique hébergement de production.

## Limites et conditions de validation

Le plan Workers Free impose notamment une limite CPU par invocation et une taille maximale de Worker compressé. Le build seul ne prouve donc pas que l'application peut fonctionner dans ces limites.

Les images Open Graph des fiches référencent explicitement l'image statique commune. Le rendu Satori dynamique par fiche a été retiré après des annulations HTTP 500 sur le Worker ; les métadonnées textuelles restent personnalisées.

La production publique utilise désormais l'URL `workers.dev`. Les vérifications automatisées exécutées par GitHub Actions couvrent :
- le rendu SSR du catalogue et d'une fiche, l'API de comparaison et les Route Handlers ;
- les réponses `401` des routes d'administration sans jeton ;
- robots.txt, sitemap et l'image Open Graph statique commune, référencée par les fiches dont le titre et la description restent spécifiques ;
- l'activation du fournisseur e-mail Supabase (contrôle automatique). La délivrance effective des e-mails de confirmation et de récupération, les URL de redirection et la session restent à valider manuellement ;
- la taille compressée du Worker et le CPU consommé sur les parcours représentatifs.

Les environnements de test ne doivent contenir aucun secret privilégié. L'administration reste protégée par Supabase Auth et RLS dans tous les environnements. En Preview, elle peut agir sur les données de production pour le compte d'un administrateur autorisé ; ce choix est explicite et signalé dans l'interface.

Aucune clé Supabase privilégiée n'est ajoutée au Worker ou à GitHub Actions. Seuls l'URL publique Supabase et la clé publishable sont nécessaires aux lectures du catalogue.

## Conséquences

- Les builds de contrôle, de Preview et de production Cloudflare sont exécutés par GitHub Actions, sans dépendre de Workers Builds.
- Les PR internes éligibles disposent d'une URL stable de Preview et d'une URL de déploiement propre à chaque mise à jour. Les PR Dependabot conservent les vérifications de build et de qualité, sans Preview faute de secrets disponibles.
- Les previews ouvertes peuvent être consultées publiquement ; leur suppression automatique évite de conserver les environnements de PR fermées.
- Les quotas Cloudflare d'exécution, de requêtes, de taille de Worker et d'observabilité restent applicables.
- Le transfert d'hébergement est terminé et le contrôle HTTP post-déploiement couvre les parcours publics. La validation manuelle de la confirmation d'adresse, des liens de récupération, de la redirection et de la session reste une limite connue ; elle ne remet pas en cause l'hébergement Cloudflare.
- Vercel n'est plus un mécanisme de retour arrière. Les versions et déploiements Worker Cloudflare constituent le mécanisme opérationnel de retour arrière.
- Réexaminer OpenNext au regard de vinext après la première validation de production, sans changer d'adaptateur dans cette migration initiale.

## Sources vérifiées le 25 novembre 2026

- Cloudflare — [Workers Previews](https://developers.cloudflare.com/workers/previews/) : cycle de vie, URLs, isolation et limites.
- Cloudflare — [Previews configuration](https://developers.cloudflare.com/workers/previews/configuration/) : variables, secrets et bindings dédiés.
- Cloudflare — [GitHub Actions examples](https://developers.cloudflare.com/workers/previews/examples/) : création, commentaire, probe et suppression des Previews.
- Cloudflare — [Compare workflows](https://developers.cloudflare.com/workers/previews/compare-workflows/) : différence entre Previews, Version URLs et environnements Wrangler.
- Cloudflare — [OpenNext adapter](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) : configuration et matrice de fonctionnalités.
- Cloudflare — [Wrangler bundling](https://developers.cloudflare.com/workers/wrangler/bundling/) et [Node.js fs](https://developers.cloudflare.com/workers/runtime-apis/nodejs/fs/) : inclusion des modules additionnels dans le système de fichiers virtuel du Worker.
- OpenNext — [CLI](https://opennext.js.org/cloudflare/cli) : commandes `build`, `preview` locale et `deploy`.
- OpenNext — [Cloudflare Get Started](https://opennext.js.org/cloudflare/get-started) : migration d'une application Next.js existante.
- Cloudflare — [vinext](https://github.com/cloudflare/vinext) : statut et limites de compatibilité.
