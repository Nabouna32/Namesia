# Tests et validation — Namesia

- **Version :** 1.9
- **Mis à jour le :** 2026-12-02 22:26:00 (Europe/Paris)
- **Portée :** stratégie de tests, vérification des comportements et diagnostics

Ce guide définit quels comportements protéger et comment valider les changements. Les workflows exécutés et les résultats CI sont décrits dans [GitHub Actions](platform/GITHUB-ACTIONS.md). Les diagnostics visuels s'exécutent sur les Previews Cloudflare décrites dans [Cloudflare Workers](platform/CLOUDFLARE-WORKERS.md).

## Priorité des contrôles

La validation doit protéger les comportements critiques sans faire de chaque diagnostic de présentation un prérequis à la livraison.

- **Bloquants :** sécurité et permissions/RLS, intégrité des données et migrations, authentification, suppression et export des données personnelles, tests métier et contrats des comportements modifiés, type-check, build et contrôles HTTP essentiels de Preview/déploiement.
- **Facultatifs par défaut :** captures, revue visuelle de finition, assertions CSS transitoires et scénarios Playwright purement cosmétiques. La suite navigateur complète s'exécute uniquement sur demande via le label `diagnostic-playwright`.
- Un diagnostic facultatif rouge doit être qualifié : défaut réel, test obsolète, panne externe ou écart cosmétique. Il peut être suivi séparément et ne bloque pas un chantier indépendant. Toute dérogation est nommée et documentée dans la PR avec son risque et son suivi.
- Un scénario navigateur qui protège un parcours critique n'est pas cosmétique par nature : sa nécessité doit être évaluée selon le risque du changement. Les tests de sécurité et d'intégrité ne deviennent jamais facultatifs pour accélérer une livraison.

## Stratégie de validation

Chaque changement est validé au niveau adapté à son risque :

- Tests unitaires pour les règles métier et transformations isolées.
- Les exports et vues de données personnelles doivent parcourir explicitement toutes les pages Supabase avec un compte exact ; un résultat partiel ne doit jamais être présenté comme un export complet. Les tris paginés utilisent une clé secondaire stable.
- Les tests Node natifs importent les modules TypeScript avec des chemins relatifs et l'extension `.ts`. Les fonctions pures testées par Node vivent dans des modules cœur sans alias `@/`, client Supabase ou runtime Next.js ; la couche applicative peut les réexporter.
- Tests d'intégration pour les accès aux données, contrats et interactions entre modules.
- Tests de composants ou E2E pour les parcours utilisateur critiques.
- Chaque Preview exécute systématiquement les contrôles HTTP essentiels (HTML, catalogue, fiche, compte, frontière admin, Open Graph). La suite Playwright Chromium complète n'est plus lancée par défaut à chaque PR : elle s'exécute uniquement lorsque le label `diagnostic-playwright` est ajouté. Ce label active aussi les captures/traces diagnostiques ponctuelles. Sans ce label, Chromium n'est ni installé ni lancé. Les Edge Functions Supabase sont vérifiées par `deno check` dans la CI principale ; cette vérification statique ne nécessite aucun secret de déploiement. Les assertions CSS, géométriques ou de rendu propres à une correction restent temporaires et sont supprimées après validation.
- **Aucune capture, vidéo, trace ou rapport Playwright n'est produit ou publié systématiquement.** La configuration normale désactive les captures, vidéos et traces.
- Pour lancer la suite navigateur complète sur une PR interne, ajouter le label `diagnostic-playwright`. Il active les captures sur échec, les traces d'échec et la publication conditionnelle de `test-results/` comme artefact GitHub Actions avec une rétention d'un jour. Un appel temporaire à `page.screenshot()` permet de capturer aussi un rendu qui passe. L'artefact est consultable depuis le run Actions ; le supprimer dès que le diagnostic est terminé, ou le laisser expirer au plus tard après un jour.
- Retirer le label, le code de diagnostic, les assertions temporaires et les captures une fois le rendu validé. Aucune galerie, baseline visuelle ou collection historique n'est maintenue ; l'upload ne s'exécute jamais sans le label explicite.
- axe-core est exécuté comme diagnostic consultatif ; ses constats sont consignés dans les logs sans bloquer le rendu. Les erreurs HTTP, JavaScript et les débordements responsive restent bloquants.
- Les tests sont choisis selon le risque : métier et parcours critiques d'abord. Éviter les assertions sur les textes éditoriaux, les détails CSS transitoires et les implémentations internes susceptibles d'évoluer. Retirer les tests devenus sans objet au lieu d'accumuler des contrats historiques.
- Les tests E2E n'ouvrent aucune route d'administration et n'utilisent aucune session ni donnée privée. Les PR issues de forks ne reçoivent pas de Preview Cloudflare ni de secrets.
- GitHub Actions exécute les vérifications officielles statiques, tests, type-check et build sur le SHA de la PR.
- Les outils locaux (shell, Python, scripts, navigateur, Playwright, etc.) sont autorisés pour les diagnostics, tests/builds exploratoires, l'extraction d'artefacts ZIP et l'inspection/affichage des captures. Ces résultats aident à diagnostiquer et comparer le rendu, mais ne remplacent pas la validation officielle CI/Preview du SHA sur GitHub Actions.
- tests/community-contract.test.mjs protège les contraintes d'unicité, les statuts de modération, les politiques RLS, les privilèges de colonnes, les restrictions d'origine, les RPC privés, les routes administrateur, l'export complet des données personnelles et l'intégration sur les fiches. Ces contrats SQL et d'accès sont validés par les tests Node et la CI ; ils ne nécessitent pas une suite Playwright à chaque changement.
- Les tests de gouvernance documentaire vérifient les métadonnées de tous les Markdown maintenus dans `README.md`, `AGENTS.md`, `docs/` et `licenses/`, le nommage descriptif, l'unicité et les métadonnées des ADR, la cohérence exacte du registre, l'indexation des documents canoniques et l'existence des cibles des liens Markdown locaux.
- Les outils de build Cloudflare et de test navigateur (`@opennextjs/cloudflare`, `wrangler`, `@playwright/test`, `@axe-core/playwright`) sont des dépendances de développement exactes, verrouillées dans `package-lock.json`. Chaque job utilise `npm ci`. La CI exécute deux périmètres distincts : `npm audit --omit=dev --audit-level=high` bloque sur les vulnérabilités hautes ou critiques du graphe de production ; `npm audit --audit-level=high` audite aussi les dépendances de développement à titre diagnostique non bloquant. Ce second résultat apparaît dans les logs et le résumé du job pour suivre les vulnérabilités de l’outillage sans confondre leur présence avec une exposition du Worker. Il ne constitue pas une acceptation définitive : les avis restent à corriger et à réévaluer, notamment pour Wrangler/Miniflare.
- Les audits de configuration CI et les contrôles Dependabot sont décrits dans les guides [GitHub Actions](platform/GITHUB-ACTIONS.md) et [Dependabot](platform/DEPENDABOT.md).
- Contrôles manuels ciblés lorsque l'accessibilité, le responsive ou le rendu visuel ne sont pas couverts par l'automatisation.
Ne pas ajouter des tests purement décoratifs. Les tests doivent protéger un comportement ou une règle identifiable. Ne jamais déclarer un contrôle exécuté s'il ne l'a pas été.

Pour une refonte CSS ou de composants, vérifier au minimum :
- l'absence de régression fonctionnelle ;
- les tailles d'écran étroites, intermédiaires et larges ;
- le zoom et les tailles de texte augmentées ;
- les états focus, hover, disabled et erreurs lorsqu'ils existent ;
- les contrastes et la navigation clavier ;
- les pages représentatives, pas uniquement la page d'accueil.

Les builds de PR et les déploiements de production sont exécutés par GitHub Actions vers Cloudflare Workers. Les Previews internes servent aussi de cible aux tests navigateur ; aucune plateforme tierce de build ou de déploiement n'est requise.

## Validation du Worker MCP

Le serveur MCP est un paquet indépendant de l'application web. Son workflow dédié [`namesia-mcp.yml`](../.github/workflows/namesia-mcp.yml) exécute sur GitHub Actions :

1. `npm ci --prefix workers/namesia-mcp` à partir du lockfile isolé.
2. Génération des types Cloudflare avec Wrangler et vérification TypeScript.
3. Tests Node des contrats OAuth, allowlist GitHub, scopes, origine API et frontières des runners.
4. Build Wrangler en `--dry-run` ; aucune publication n'est effectuée par ce job.

Les tests purs du Worker sont également inclus dans `tests/namesia-mcp-core.test.mjs` et `tests/namesia-mcp-contract.test.mjs`. Le workflow racine `ci.yml` ignore les changements MCP-only ; `cloudflare.yml` ignore ces changements sur push vers `main`, mais conserve la Preview des PR. La suite Playwright complète reste opt-in. Le workflow MCP dédié reste le contrôle obligatoire pour ce périmètre.

Les workflows `mcp-runner.yml` et `mcp-playwright.yml` sont déclenchés uniquement par le serveur MCP après consentement `mcp:runner`. Ils utilisent des runners GitHub Actions éphémères, sans secrets du dépôt injectés dans les commandes ou scripts arbitraires. Les artefacts sont conservés un jour ; les traces Playwright sont facultatives. Les commandes et scripts fournis sont visibles dans l'événement GitHub Actions et ne doivent contenir aucun secret.

Le déploiement Cloudflare est distinct de la validation : il exige un déclenchement manuel depuis `main`, la variable `NAMESIA_MCP_DEPLOY_ENABLED=true`, la KV et les secrets configurés par l'action humaine #469. Un merge de code ne met jamais le serveur MCP en production automatiquement.
