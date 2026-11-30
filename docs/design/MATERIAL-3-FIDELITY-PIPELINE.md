# Chaîne de fidélité Material 3 — Namesia

- **Statut :** procédure de validation permanente
- **Version :** 1.2
- **Mis à jour le :** 2026-11-30 20:20:48 (Europe/Paris)
- **Référence d'implémentation :** AndroidX Compose Material 3 1.5.0
- **Révision AndroidX :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`

## 1. Objectif et limite

La cible est le contrat Material 3 standard tel qu'implémenté par AndroidX Compose. Le Web Namesia est un port React/HTML : il doit reproduire au plus près l'anatomie, les tokens, les états, les interactions et le mouvement, sans prétendre exécuter Compose ni annoncer une parité physique absolue lorsque le navigateur impose une adaptation.

Une ressemblance au repos ne constitue pas une preuve de fidélité. Chaque composant doit être vérifié contre ses sources primaires, puis observé dans le navigateur pendant ses états réels.

## 2. Chaîne obligatoire avant toute implémentation

1. **Identifier le composant AndroidX exact.** Relever son API, ses variantes, ses slots, ses éléments internes et les composants qu'il compose.
2. **Épingler les sources primaires.** Référencer les fichiers Kotlin exacts et leurs fichiers de tokens au commit AndroidX immuable. Une documentation générale ou une capture seule ne suffit pas.
3. **Extraire le contrat.** Relever dimensions, cibles, insets, formes, couleurs, typographie (cinq propriétés), élévation, états, durées, courbes, springs, clipping et sémantique.
4. **Comparer le port existant.** Lire l'implémentation et tous ses usages. Distinguer une divergence réelle d'une adaptation nécessaire au navigateur.
5. **Corriger la cause.** Un composant partagé doit porter le comportement commun ; les paramètres spécifiques à chaque composant restent explicites. Aucun alias, fallback ou valeur improvisée.
6. **Ajouter les preuves avant de conclure.** Contrat statique, interaction navigateur, captures de chaque état pertinent et comparaison de Preview.

## 3. Sources, versions et dérive

- `scripts/verify-design-sources.mjs` télécharge les fichiers AndroidX épinglés et vérifie leur contenu par marqueurs.
- `docs/design/material3-audit.json` est le registre machine unique de conformité : composants et fondations réellement portés, sources, implémentations, tests, fiches et statuts.
- `docs/design/material3-upstream-catalog.json` inventorie les API composables publiques de rendu du module AndroidX `material3`, y compris les symboles non utilisés. Le script de vérification contrôle l'empreinte Git du snapshot API et l'exhaustivité des noms ; ce catalogue ne constitue pas une liste de composants à intégrer.
- Chaque fiche sous `docs/design/material3/` consigne le contrat relevé, le port Web, les écarts, les captures inspectées et le SHA de preuve.
- Une mise à jour AndroidX exige une comparaison des fichiers modifiés et un réaudit des composants dépendants. Déplacer simplement le SHA ou remplacer les marqueurs ne constitue pas une mise à niveau.
- Les sources externes non versionnées portent leur URL canonique et leur date de consultation.

La CI doit échouer si une source référencée n'est plus vérifiable, si un composant réel manque au registre, si un fichier déclaré n'existe pas ou si une fiche manque. Le registre ne doit jamais attribuer automatiquement le statut `conforme`.

## 4. Matrice d'états et interactions

Pour chaque composant, établir une matrice adaptée à son API : repos, hover, focus clavier, pressed, selected/checked, disabled, erreur, chargement, succès, drag, annulation et retour à l'état initial. Un état non applicable est justifié explicitement.

Les tests Playwright doivent interagir avec le vrai DOM de Preview, pas seulement vérifier des classes CSS. Ils contrôlent notamment :

- l'élément HTML natif et son rôle accessible ;
- le nom, la description et l'ordre clavier ;
- la cible tactile et la zone effectivement cliquable ;
- la couleur et la géométrie calculées dans les thèmes clair et sombre ;
- les états avant, pendant et après l'interaction ;
- la restauration après annulation, déplacement et relâchement ;
- le comportement avec `prefers-reduced-motion: reduce`.

Les fixtures de diagnostic sont isolées sous `/test-fixtures/material3/` et ne sont rendues accessibles que dans les builds de Pull Request. Elles ne deviennent pas des routes produit.

## 5. Contrat spécifique au mouvement et au ripple

Le ripple est une interaction temporelle, pas un simple assombrissement CSS. Les preuves doivent vérifier séparément :

- l'origine réelle de la pression et le bornage ;
- le rayon initial et le rayon final ;
- le déplacement du front d'onde et son clipping ;
- l'apparition, l'expansion et la disparition ;
- le relâchement avant la fin de l'expansion ;
- l'annulation, le drag et les pressions clavier ;
- le maintien de l'alpha pressé jusqu'à la fin de l'expansion ;
- les différences entre ripple borné et non borné ;
- le comportement réduit lorsque le système demande moins de mouvement.

Les durées AndroidX épinglées du ripple sont 75 ms (apparition), 225 ms (expansion) et 150 ms (disparition), avec alpha pressé 0,1. Ces valeurs ne doivent pas être recopiées arbitrairement dans chaque composant : le moteur partagé les applique, tandis que chaque composant fournit ses propres paramètres de bornage, cible, rayon et insets.

Les animations de composants utilisant `MotionSchemeKeyTokens` doivent être reliées à `MotionScheme.kt`, `StandardMotionTokens.kt` et aux sources du composant. Les springs `FastSpatial` et `DefaultEffects` ne sont pas interchangeables avec une durée/courbe CSS générique. Toute approximation Web doit documenter le modèle, la continuité lors d'un changement de cible, la vitesse initiale, les limites d'interruption et la preuve navigateur. Une transition CSS qui repart sans conserver la vitesse ne doit pas être présentée comme une reproduction exacte du spring Compose.

La fiche canonique des comportements et des écarts actuels est [Mouvement et ripple](material3/MOTION-RIPPLE.md).

## 6. Preuves visuelles et revue humaine

Les captures de Preview doivent couvrir les composants et parcours réellement touchés, en thèmes clair/sombre et classes de fenêtre compact/medium/expanded. Pour les interactions, capturer au minimum le repos, le milieu de l'animation et l'état final ; pour le ripple, conserver une image du front d'onde avant qu'il ne recouvre toute la surface.

### Procédure d'inspection des artefacts

1. Télécharger l'artefact du run Preview associé au SHA exact audité ; ne jamais réutiliser un artefact d'un autre commit comme preuve du HEAD courant.
2. Extraire l'archive et inventorier les fichiers, dimensions, routes, composants, thèmes, viewports et états. Distinguer le nombre de fichiers extraits du nombre de captures réellement examinées.
3. Produire des planches-contact pour repérer les anomalies transversales et comparer rapidement les thèmes et tailles d'écran.
4. Ouvrir en pleine résolution les captures représentatives et toutes celles qui portent un état interactif ou un défaut potentiel. Une planche-contact sert au tri, pas à valider les détails fins.
5. Consigner l'identifiant d'artefact, le SHA, les chemins exacts inspectés, les dimensions, les observations et les écarts dans la fiche du composant et le registre.
6. Conserver les outils locaux (Python, extraction ZIP, visualisation) comme moyens de diagnostic autorisés par [AGENTS.md](../../AGENTS.md) et l'arbitrage [#423](https://github.com/Nabouna32/Namesia/issues/423). Ils ne remplacent jamais la CI GitHub Actions sur le SHA exact.

Les artefacts Playwright sont inspectés en pleine résolution. Une capture générée mais non inspectée n'est pas une preuve visuelle. Une CI verte prouve uniquement que les assertions exécutées sont passées ; elle ne juge pas la hiérarchie, la qualité du contraste ni la fidélité perceptible.

Le registre conserve les captures examinées et le SHA exact de Preview. Sans revue humaine, le statut reste `partiel` ou `non-audité`.

## 7. Audit du site entier

L'audit ne se limite pas aux composants isolés. Il couvre les routes et compositions du site :

- accueil et recherche ;
- catalogue, filtres, résultats et pagination ;
- fiche prénom, sommaire, actions, contenu et suggestions ;
- tendances et popularité ;
- comparateur ;
- favoris ;
- compte, inscription et récupération ;
- administration ;
- shell global, TopAppBar, NavigationBar, NavigationRail et pied de page.

Pour chaque route : hiérarchie des titres et contenus, surfaces et imbrications, densité, responsive, navigation, états vides/erreur/chargement, focus, cibles tactiles, thèmes et animations. Les composants spécifiques à Namesia restent identifiés dans [l'inventaire canonique](COMPONENTS.md) et ne doivent pas se faire passer pour des composants Material 3.

## 8. Critère de conformité

Un composant ou une fondation ne devient `conforme` qu'après :

1. toutes les sources primaires applicables épinglées et vérifiées ;
2. contrat et tokens confrontés au code ;
3. matrice des états couverte par les tests pertinents ;
4. interactions et animations réellement observées dans le navigateur ;
5. captures de Preview inspectées en clair/sombre et sur les tailles pertinentes ;
6. écarts Web explicitement justifiés et acceptés ;
7. CI réussie sur le SHA exact et preuve de Preview liée à ce même SHA.

Une adaptation Web justifiée reste distinguée de la conformité native. Un écart non expliqué bloque le statut. Le référentiel et les statuts sont maintenus dans [MATERIAL-3-AUDIT.md](MATERIAL-3-AUDIT.md) et [material3-audit.json](material3-audit.json) ; cette procédure ne duplique pas leurs données.
