# Poste de développement local — Nabouna-MCP

- **Version :** 3.0
- **Mis à jour le :** 2026-12-04 11:53:43 (Europe/Paris)
- **Portée :** environnement local Windows, exécution, Git, GitHub, tests navigateur et outils de plateforme

Ce document décrit l'outillage local utilisé depuis ChatGPT Web. Les contrats du dépôt restent prioritaires : [AGENTS.md](../AGENTS.md), le [contrat coopératif](COOP-CONTRACT.md), les guides [GitHub Actions](platform/GITHUB-ACTIONS.md), [Supabase](platform/SUPABASE.md) et [Cloudflare Workers](platform/CLOUDFLARE-WORKERS.md).

## Objectif et architecture

Le serveur MCP global **Nabouna-MCP** (profil de tunnel technique `namesia-local`) est en version **0.14.0** et expose **40 outils MCP stables**. Les 35 opérations avancées des modules `editing`, `browser` et `diagnostics` ne sont pas enregistrées comme outils distincts : `tool_catalog` fournit leurs noms, descriptions et schémas à la demande, puis `tool_invoke` exécute l'opération choisie après validation de ses arguments. L'inventaire MCP reste ainsi fixe, sans actualisation de l'application ChatGPT lors de l'ajout ou de la modification d'un module. Le serveur permet de piloter plusieurs projets Windows depuis ChatGPT Web. Il complète actuellement les connecteurs GitHub, Supabase et Cloudflare ; leur remplacement reste conditionné à une parité fonctionnelle vérifiée et à une authentification locale disponible.

- **MCP local :** fichiers, commandes Windows, processus persistants, Git, outils de développement et inspection des captures.
- **GitHub CLI :** opérations GitHub authentifiées qui ne sont pas proposées par le connecteur, dans la limite des permissions du compte.
- **Connecteur GitHub :** consultation et opérations GitHub déjà prises en charge ; il reste utile pour les PR, issues, revues et CI.
- **Connecteur Supabase :** accès au projet distant, requêtes, schéma, migrations appliquées et conseillers.
- **Supabase CLI et Deno :** commandes locales de migration, génération, fonctions Edge, vérification et tests. Le CLI 3.5.0 est installé mais non authentifié et le dépôt n'est pas lié au projet ; le connecteur Supabase reste la voie distante.
- **Wrangler :** développement et diagnostic local/Preview Cloudflare. Wrangler 4.168.0 est installé mais `wrangler whoami` indique qu'il n'est pas authentifié ; le connecteur Cloudflare fournit l'accès distant. La production reste déployée par GitHub Actions depuis `main`. Les seuls changements du poste MCP local (`scripts/namesia-local-mcp.mjs`, `scripts/namesia-mcp-tools/**`, son test et son lanceur PowerShell) sont ignorés par le déclencheur push Cloudflare pour éviter de publier une nouvelle version Worker sans changement du site.

### Gestion multi-projets

Le registre multi-projets est conservé hors du dépôt, dans `%LOCALAPPDATA%\\Namesia\\mcp-workspaces.json` sous Windows (ou `~/.config/Namesia/mcp-workspaces.json` sous Linux). Le premier démarrage enregistre automatiquement le dépôt Namesia comme espace de référence. Les chemins doivent être ajoutés explicitement avant utilisation ; l'ajout ne copie, ne déplace et ne supprime aucun fichier. Les descriptions et erreurs des outils parlent du `workspace actif` plutôt que de supposer que le projet sélectionné est toujours Namesia.

Quatre outils gèrent ce registre :

- `workspace_list` : affiche les projets enregistrés et le projet actif.
- `workspace_add` : ajoute un dossier existant avec un nom court en kebab-case et son chemin absolu.
- `workspace_select` : bascule les outils fichiers, Git, commandes et diagnostics vers le projet choisi.
- `workspace_remove` : retire une entrée sans toucher aux fichiers ; le projet Namesia de référence ne peut pas être retiré.

Exemple de parcours : ajouter une fois `Kodi` avec son chemin Windows, sélectionner `kodi`, travailler normalement, puis sélectionner `namesia` pour revenir au dépôt principal. Les commandes et chemins relatifs sont résolus depuis le projet actif. Les sessions navigateur restent liées au workspace où elles ont été ouvertes ; les uploads et captures sont enregistrés dans ce workspace. Après un changement de workspace, resélectionner celui de la session avant d'utiliser `read_image` sur une capture. Les checkpoints enregistrent leur workspace d'origine et refusent une restauration depuis un autre projet.

Le serveur MCP est lancé par le tunnel local. Le premier passage en 0.14.0 nécessite une actualisation et republication de l'application ChatGPT pour remplacer l'ancien instantané par les 40 outils stables. Ensuite, les redémarrages du tunnel et les changements de modules ne nécessitent plus d'actualisation : `tool_catalog` et `tool_invoke` restent les mêmes outils MCP.

## Inventaire des outils MCP

### Fichiers et dépôt

- `server_info` : version, racine et inventaire MCP statique ; les capacités des modules avancés sont décrites par `tool_catalog`.
- `list_files`, `read_file`, `search_files` : exploration et lecture.
- `write_file`, `create_directory`, `move_path`, `delete_file`, `delete_path` : modifications du dépôt.
- `read_image` : affiche les captures et images produites dans les dossiers d'artefacts autorisés.
- `tool_catalog` : liste les modules, retourne les outils disponibles et fournit le schéma JSON d'une opération précise.
- `tool_invoke` : exécute l'opération choisie après validation de ses arguments par le schéma Zod du module.

Les opérations fichiers n'imposent plus de plafond applicatif arbitraire de taille, de nombre de résultats ou de profondeur ; `list_files` parcourt toute l'arborescence par défaut. Les outils de lecture ciblée permettent toutefois d'éviter de renvoyer inutilement des fichiers volumineux. Les dossiers de dépendances, de build, `.git` et les chemins de secrets restent exclus des outils fichiers spécialisés. Cette protection n'est pas une sandbox : PowerShell et les commandes locales ont les permissions réelles du compte Windows.

### Mesure des définitions MCP

Mesure produite par `tests/namesia-mcp-inventory.test.mjs` dans GitHub Actions, à partir de la sérialisation JSON des outils `tools/list` :

| Version | Outils exposés | Caractères JSON | Octets UTF-8 | Tokens estimés |
|---|---:|---:|---:|---:|
| 0.11.0, avant catalogue statique | 74 | 37 493 | 37 689 | 9 374–10 713 |
| 0.12.0, premier catalogue statique | 40 | 16 264 | 16 365 | 4 066–4 647 |
| 0.13.0, catalogue statique + résolution PATH | 40 | 16 313 | 16 416 | 4 079–4 661 |
| 0.14.0, identité Nabouna-MCP + descriptions multi-workspaces | 40 | 16 358 | 16 434 | 4 090–4 674 |

La taille des définitions exposées en 0.14.0 diminue de **56,4 %** par rapport à 0.11.0. Les tokens sont estimés par caractères divisés par 4 et par 3,5 ; ce ne sont pas des mesures de facturation ChatGPT. Cette mesure concerne le MCP Namesia uniquement, pas les contrats des connecteurs GitHub, Supabase ou Cloudflare.

### Modules avancés et catalogue stable

- Les capacités avancées sont organisées en modules JavaScript dans `scripts/namesia-mcp-tools/`. Elles ne sont pas enregistrées individuellement dans `tools/list` : l'application ChatGPT ne voit que les outils stables `tool_catalog` et `tool_invoke`.
- `tool_catalog` sans argument liste les modules. Avec `module: "editing"`, `module: "browser"` ou `module: "diagnostics"`, il retourne les noms et descriptions des opérations. Avec `module` et `tool`, il retourne le schéma JSON exact d'une opération.
- `tool_invoke` reçoit le module, le nom exact de l'opération et ses arguments. Le serveur valide les arguments avec le schéma Zod réel avant d'appeler le gestionnaire du module ; les erreurs restent explicites.
- Le module `editing` expose `read_file_range`, `replace_in_file`, `apply_patch` et les checkpoints `checkpoint_create`, `checkpoint_seal`, `checkpoint_restore`, `checkpoint_redo`, `checkpoint_list`.
- Le module `browser` expose les opérations Playwright interactives, captures, traces, transferts, inspections réseau et audits axe-core. Le module `diagnostics` expose `run_diagnostic` et l'extraction structurée des rapports TypeScript, ESLint, SARIF, JUnit, Playwright ou JSON.
- `tool_create` crée un module personnalisé et le valide dans un serveur isolé ; `tool_update`, `tool_reload` et `tool_remove` gèrent son code. Les opérations personnalisées sont elles aussi découvertes et exécutées via `tool_catalog` et `tool_invoke`.
- Un module exporte `registerTools(server, context)`. Son code s'exécute dans le processus MCP avec les permissions du compte Windows : le serveur de validation contrôle l'enregistrement des outils, ce n'est pas une sandbox de sécurité. N'installer que du code dont la provenance et le contenu sont compris.
- Cette architecture conserve un inventaire MCP fixe. La documentation OpenAI précise que les outils d'une application MCP publiée sont un instantané à actualiser et republier manuellement ; le catalogue/exécuteur évite cette opération pour les modules avancés. Référence : [connexion des serveurs MCP personnalisés](https://help.openai.com/fr-fr/articles/12584461-connecting-custom-mcp-servers-in-chatgpt), consultée le 4 décembre 2026.

### Windows et processus

- `run_powershell` : exécute PowerShell 7 sur la machine. Sans `timeoutMs`, aucune durée maximale applicative n'est imposée ; la sortie n'est pas tronquée par le serveur.
- `run_command` : exécute un programme et ses arguments sans shell intermédiaire.
- `start_process` : démarre un processus persistant, par exemple Next.js, Wrangler ou un watcher.
- `list_processes`, `read_process_output`, `stop_process`, `forget_process` : suit, consulte, arrête et nettoie les sessions démarrées par le MCP.

Les journaux des processus sont conservés dans le répertoire temporaire Windows `namesia-mcp-processes`. Les checkpoints de fichiers sont conservés séparément dans `namesia-mcp-checkpoints` et survivent au redémarrage du serveur MCP. Un checkpoint suit le cycle créer → modifier → sceller → restaurer ou rétablir. Les empreintes SHA-256 empêchent de restaurer un fichier modifié entre-temps par une autre opération. Arrêter ou oublier les processus terminés avant de redémarrer le tunnel : les sessions en mémoire du serveur ne survivent pas à son arrêt.

### Navigateur interactif Playwright

Avant une action navigateur, l'agent appelle `tool_catalog({ module: "browser" })`, récupère le schéma de l'opération ciblée, puis l'exécute avec `tool_invoke`. Les noms ci-dessous sont des opérations du module, pas des entrées séparées de `tools/list`.

- `browser_list_devices` liste les profils d'appareils disponibles pour Chromium et WebKit. `browser_open` ouvre une session persistante dans le moteur demandé (`chromium` ou `webkit`) ; les profils `Pixel 7` et `iPhone 13` sont couverts par les tests d'intégration. `recordVideo=true` active l'enregistrement WebM (1280 × 720) dans `test-results/browser-videos/` et `recordTrace=true` crée une trace Playwright ZIP (captures, snapshots et sources) dans `test-results/browser-traces/`. Les deux options sont désactivées par défaut ; vidéo et trace peuvent contenir des données de page, et les artefacts restent locaux dans un dossier ignoré par Git.
- `browser_close` ferme le contexte puis sauvegarde les vidéos et la trace terminées, et retourne leurs chemins et tailles ; les fichiers restent dans le dépôt local, sous `test-results/`.
- `browser_upload` charge un fichier ordinaire depuis le dépôt dans un champ fichier ; le chemin est résolu dans l'espace du projet et les chemins sensibles restent exclus.
- `browser_downloads` attend les téléchargements déclenchés dans la session et les sauvegarde sous `test-results/browser-downloads/`, avec nom, URL assainie, taille et chemin.
- `browser_accessibility_audit` exécute axe-core avec les critères WCAG 2.0/2.1/2.2 sélectionnés et retourne les violations et éléments concernés. C'est un diagnostic, pas une certification de conformité.
- `browser_performance` relève Navigation Timing, Paint Timing, les transferts de ressources et des indicateurs bruts (candidat LCP, score cumulatif de layout shift, durée maximale d'événement et tâches longues). Ces mesures ne sont pas un calcul certifié des Core Web Vitals ; elles servent au diagnostic et à la comparaison.

- `browser_click`, `browser_fill`, `browser_select`, `browser_press`, `browser_hover`, `browser_wait`, `browser_evaluate` et `browser_set_viewport` permettent d'interagir avec les pages.
- `browser_snapshot` retourne le texte et l'arbre d'accessibilité ; le HTML complet n'est inclus qu'avec `includeHtml=true`. `browser_screenshot` enregistre une capture inspectable avec `read_image`.
- `browser_console` et `browser_network` exposent les événements de la session ; les paramètres d'URL identifiés comme secrets sont masqués dans les événements réseau.
- `browser_reload`, `browser_back`, `browser_forward` et `browser_close` gèrent la navigation et le cycle de vie.
- Les sessions navigateur vivent dans le processus MCP et disparaissent à son redémarrage. Les délais des actions sont désactivés par défaut ; le comportement reste celui de Playwright/Chromium.
- Chaque appel MCP est journalisé sur stderr avec un événement ASCII `START`, `DONE` ou `ERROR`, le nom de l'outil d'entrée (`tool_invoke` pour une opération avancée) et la durée ; les arguments et les messages d'erreur ne sont pas consignés afin d'éviter l'exposition de données sensibles.

### Édition avancée et diagnostics

Les opérations d'édition et de diagnostic sont découvertes via `tool_catalog` avec `module: "editing"` ou `module: "diagnostics"`, puis exécutées via `tool_invoke`. Les schémas ne sont renvoyés que pour l'opération demandée.

### Git et GitHub

- `git_status`, `git_diff`, `git_log`, `git_branch`, `git_remote`, `git_show` : inspections structurées.
- `git_command` : commandes Git natives complètes, notamment branches locales/distantes, références, tags, commits, stash, rebase, cherry-pick, merge, fetch, pull et push.
- `github_command` : GitHub CLI authentifié, y compris `gh api`, selon les droits accordés au compte.

GitHub CLI est installé en version **2.106.0** et authentifié dans le coffre d'identifiants Windows. Le jeton n'est jamais affiché par les procédures de diagnostic. La connexion actuelle annonce les scopes `repo`, `gist`, `read:org` et `admin:public_key` ; ces scopes ne garantissent pas à eux seuls chaque permission fine-grained du dépôt ou de l'organisation. Une opération refusée par GitHub reste refusée.

Exemples d'opérations accessibles via Git/GitHub CLI, selon les permissions : supprimer une branche distante avec `git push origin --delete <branche>`, gérer les tags, consulter ou supprimer une release, relancer des workflows, lire les artefacts et appeler des endpoints REST via `gh api`. Les opérations destructrices doivent viser la ressource exacte et être vérifiées après exécution.

### Outils du projet et plateformes

- `npm_command` : commandes npm et scripts du projet.
- `github_command` : GitHub CLI authentifié ; `gh.exe` est résolu via `PATH`, sans chemin d'installation Windows codé en dur.
- `wrangler_command` : version locale épinglée de Wrangler (**4.168.0**).
- `deno_command` : Deno (**2.9.8**) ; `deno.exe` est résolu via `PATH` pour les Edge Functions.
- `supabase_command` : Supabase CLI fourni par la dépendance de développement épinglée `supabase@3.5.0`.
- `gh.exe` et `deno.exe` doivent être accessibles depuis `PATH`. Le MCP ne suppose plus les emplacements par défaut de Program Files ou WinGet et ne masque pas une installation absente.
- `playwright_run` : Playwright local épinglé (**1.65.1**) et ses tests Chromium.
- `read_image` : affiche dans ChatGPT les captures PNG, JPEG, WebP ou GIF situées dans `test-results/`, `playwright-report/`, `artifacts/` ou `screenshots/`.

Les navigateurs Chromium et WebKit correspondant à Playwright 1.65.1 sont présents sur le poste. La configuration E2E existante exige `PLAYWRIGHT_BASE_URL` : elle peut cibler une Preview Cloudflare ou le serveur local, par exemple `http://127.0.0.1:3000`. Pour lancer Next.js localement, `NEXT_PUBLIC_SITE_URL` reste également obligatoire ; transmettre l'origine canonique documentée dans `.env.example` à l'environnement du processus, sans modifier ni afficher les secrets de `.env.local`. `PLAYWRIGHT_BASE_URL` désigne l'adresse du serveur testé et peut donc être différente de l'origine canonique. Les diagnostics de capture restent activés uniquement avec `PLAYWRIGHT_DIAGNOSTICS=true`.

Docker Desktop n'est pas installé. Le démarrage de la stack Supabase entièrement locale (`supabase start`) nécessitera Docker Desktop et son environnement de virtualisation. Le connecteur Supabase et les opérations distantes restent disponibles sans Docker ; aucune installation Docker n'est présumée.

## Lisibilité du tunnel PowerShell

Le profil `namesia-local` utilise le tunnel-client en format de journal structuré. Pour une console plus lisible, le dépôt fournit `scripts/start-namesia-tunnel.ps1` :

```powershell
pwsh -NoLogo -NoProfile -File .\scripts\start-namesia-tunnel.ps1
```

Le script demande les événements JSON du tunnel puis les reformate en lignes structurées et colorées : heure `HH:mm:ss` en cyan, niveau coloré selon la gravité, composant en magenta, message en gris et contexte en gris atténué. Une seule heure est affichée par ligne, sans date ni millisecondes ; les horodatages déjà présents dans le message sont retirés. L'encodage de la console est forcé en UTF-8. Les champs non sélectionnés ne sont pas affichés ; les journaux HTTP bruts restent désactivés. Les appels d'outils MCP apparaissent séparément avec leur heure de début, leur nom et leur durée. Le script ne modifie pas le profil utilisateur. Arrêter le tunnel courant avec `Ctrl+C`, puis lancer ce script ; l'inventaire reste fixe et ne nécessite pas de republication après redémarrage du tunnel.

## Workflow recommandé

1. Vérifier `git_status`, les PR ouvertes et les derniers runs CI ; consulter les arbitrages humains actifs.
2. Partir de `main` à jour et créer une branche dédiée. Ne jamais travailler ni pousser directement sur `main`.
3. Lire les documents du domaine touché, puis modifier les fichiers avec le MCP local.
4. Lancer les serveurs et watchers avec `start_process`. Lire les journaux avec `read_process_output` et arrêter les processus avec `stop_process`.
5. Exécuter les contrôles ciblés avec `npm_command`, `deno_command`, `supabase_command`, `wrangler_command` et `playwright_run`. Inspecter les captures utiles avec `read_image`.
6. Examiner intégralement `git_diff` et `git_status`, corriger les écarts, puis créer un commit.
7. Pousser uniquement la branche de travail, ouvrir une PR et laisser GitHub Actions valider le SHA exact.
8. Fusionner seulement lorsque les contrôles bloquants sont réussis. Seule la branche `main` déclenche le déploiement de production.

Le test `tests/namesia-mcp-inventory.test.mjs` démarre le serveur via stdio dans la CI, vérifie l'inventaire statique de 40 outils, découvre les modules et invoque une opération d'édition via le catalogue/exécuteur. La suite locale `scripts/test-namesia-mcp.mjs` vérifie les 40 outils MCP stables et couvre les opérations avancées via `tool_invoke`. Le travail local accélère le développement et le diagnostic ; il ne remplace jamais la CI officielle ni les contrôles Preview requis. Au 4 décembre 2026, `npm run typecheck` réussit localement, mais `npm test` échoue sur plusieurs contrats (workflows, CSS, noms de documents et SQL) dans cet environnement Windows. Les causes ne sont pas encore qualifiées ; ne pas assimiler ce résultat à une régression confirmée ni annoncer la suite complète comme verte. La CI Linux sur le SHA de PR reste l'arbitre.

## Sécurité et limites réelles

PowerShell est volontairement un accès complet à la session Windows : il peut lire, modifier ou supprimer des données hors du dépôt, installer des logiciels, lancer des processus et utiliser les identifiants accessibles au compte. Le MCP ne constitue pas un bac à sable et n'ajoute pas de confirmation systématique aux commandes. Cette puissance est réservée à l'environnement local du propriétaire.

- Ne jamais afficher, copier dans les logs, commiter ou transmettre les secrets, fichiers `.env*`, clés privées, jetons ou clés de service.
- Ne pas utiliser `Get-ChildItem Env:`, `printenv` ou des commandes équivalentes pour déverser les variables sensibles.
- Préférer les connecteurs spécialisés pour les opérations de plateforme quand ils couvrent déjà le besoin ; utiliser le CLI local pour compléter leurs lacunes.
- Ne pas contourner les permissions GitHub, les contrôles RLS, les protections de production ou les règles de fusion.
- Ne jamais déployer manuellement la production Cloudflare ou Supabase depuis le poste.
- Un processus de développement peut rester actif pendant la session ; l'arrêter avant le redémarrage du tunnel.

## État de l'installation

- Windows PowerShell 7.7.0 ; Node.js 26.13.1 ; npm 11.20.0 ; Git 2.56.1.
- GitHub CLI 2.106.0, authentifié.
- Deno 2.9.8.
- Wrangler 4.168.0 ; Supabase CLI package 3.5.0.
- Playwright 1.65.1 et Chromium installé.
- Docker Desktop absent ; stack Supabase locale non disponible à ce stade.

Les scripts `npm run mcp` et `npm run test:mcp` démarrent respectivement le serveur MCP en stdio et sa suite d'intégration locale. Les versions sont un relevé du poste au 4 décembre 2026, pas une promesse de mise à jour automatique. Les versions de projet restent épinglées dans `package.json` et `package-lock.json`.
