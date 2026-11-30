# Référentiel d'audit Material 3 — Namesia

- **Statut :** référentiel de conformité actif
- **Version :** 2.5
- **Mis à jour le :** 2026-11-30 20:20:48 (Europe/Paris)
- **Référentiel AndroidX :** Compose Material 3 1.5.0, commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre machine :** [material3-audit.json](material3-audit.json)

## 0. Périmètre de fidélité de la PR #420

La cible de cette PR est **Material 3 standard (M3)** : appliquer fidèlement le système Material 3 standard, ses composants, ses tokens, son anatomie, ses états et ses interactions, en prenant **AndroidX Compose Material 3 1.5.0** comme contrat d'implémentation vérifiable. La fidélité visuelle est recherchée au niveau des sources et rendus de référence, sans créer une variante Namesia appelée « Pixel Fidelity ».

Les références d'interface Pixel peuvent servir de contrôle visuel complémentaire lorsqu'elles sont précisément identifiées et datées. Elles ne remplacent pas le contrat AndroidX et ne justifient pas, à elles seules, un écart au système Material 3 standard. Toute divergence observée doit être sourcée, qualifiée et documentée avant de modifier l'implémentation.

**Material 3 Expressive est hors périmètre de cette PR.** Cette variante pourra être étudiée ultérieurement comme une option distincte, avec son propre arbitrage, son périmètre, ses tokens, ses composants et ses preuves. Aucun composant, token, comportement ou choix Expressive ne doit être introduit par anticipation dans le socle standard.

Cette clarification ne modifie pas rétroactivement les preuves déjà collectées : elles restent valables uniquement pour les comportements et références qu'elles testent réellement.

## 1. Objectif et règle de vérité

Ce référentiel remplace les validations ponctuelles et les impressions visuelles par un suivi vérifiable des fondations et de chaque composant Material 3 utilisé par Namesia.

La procédure d'exécution obligatoire est [la chaîne de fidélité Material 3](MATERIAL-3-FIDELITY-PIPELINE.md) : sources primaires, extraction des contrats, matrice d'états, preuves navigateur, revue des captures et validation du SHA exact. Le présent document reste la source canonique des statuts et du registre ; la procédure ne duplique pas ses données.

Il ne certifie pas une parité Android/Web absolue. Il distingue :
- le contrat officiel Material 3 ;
- son implémentation concrète dans AndroidX Compose Material 3 ;
- le port React/HTML de Namesia ;
- les adaptations rendues nécessaires par le navigateur ;
- les écarts qui restent à corriger.

Une source présente dans le registre n'est pas une preuve suffisante de conformité. Une assertion statique ou une CI verte ne prouve pas qu'un composant est visuellement fidèle. Le statut `conforme` exige les preuves décrites ci-dessous.

Le fichier JSON est le registre structuré unique : il relie les composants et fondations à leurs sources, implémentations, tests, états d'audit et prochaines vérifications. Les détails d'implémentation restent dans [la bibliothèque de composants](COMPONENTS.md) ; ce référentiel suit la preuve de conformité et les écarts sans recopier leur API.

## 2. Périmètre suivi

Le registre couvre les 16 composants présents dans `components/material3/` :
- AlertDialog, Button, Card, Checkbox, Switch, IconButton, IconToggleButton ;
- SearchBar, TextField, FilterChip, InputChip, Snackbar ;
- TopAppBar, NavigationBar, NavigationRail.

Le catalogue amont [MATERIAL-3-COMPONENT-CATALOG.md](MATERIAL-3-COMPONENT-CATALOG.md) inventorie séparément les 157 fonctions composables publiques de rendu à retour `Unit` du module AndroidX `material3` épinglé, y compris les variantes et API non utilisées. Il ne crée aucune obligation d'implémentation : le registre de conformité reste limité aux composants réellement portés dans Namesia. Le catalogue machine est `material3-upstream-catalog.json` et sa couverture est vérifiée en CI contre le snapshot API officiel.

Il suit également les fondations transversales qui peuvent rendre tous ces composants faux même si leur CSS local paraît correct :
- typographie et échelle complète ;
- schémas de couleur clair/sombre ;
- formes ;
- élévation et surfaces ;
- mouvement, couches d'état et ripple ;
- liens textuels et navigation ;
- iconographie et licences ;
- sémantique et accessibilité ;
- adaptation aux fenêtres et tailles d'écran.

Les éléments HTML natifs sans composant AndroidX équivalent (par exemple `select`, `a`, `input`) sont audités comme adaptations de plateforme, pas renommés artificiellement en composants M3.

## 3. Statuts d'audit

| Statut | Signification |
|---|---|
| `non-audité` | L'inventaire existe, mais l'audit complet du périmètre n'a pas été effectué. |
| `partiel` | Des sources, tests ou règles existent ; il manque encore une ou plusieurs preuves requises. |
| `conforme` | Les points applicables sont confrontés aux sources, tests et captures ; aucun écart non justifié ne reste. |
| `adaptation-web-justifiée` | Une différence Android/Web est inévitable ou préférable ; sa cause, son équivalent Web et ses limites sont documentés et vérifiés. |
| `écart-bloquant` | Une divergence non justifiée ou un défaut de comportement empêche la validation. |

Un composant ne peut pas être `conforme` simplement parce que :
- ses dimensions semblent plausibles ;
- il utilise les bons noms de tokens ;
- ses tests statiques passent ;
- la page paraît correcte au repos ;
- une capture ne montre qu'un seul viewport ou qu'un seul thème.

Le statut est conservé dans `material3-audit.json`. Une date d'audit et un SHA de preuve ne sont renseignés qu'après une vraie revue.

## 4. Grille obligatoire de chaque audit

Chaque composant doit être vérifié sur les dimensions pertinentes suivantes. Une dimension non applicable doit être marquée et justifiée, jamais ignorée silencieusement.

1. **Contrat et anatomie** — nom officiel, variantes réellement utilisées, slots, ordre, hiérarchie et responsabilités.
2. **Géométrie** — hauteur/largeur, cible tactile, padding, espacements, alignement, rayon, bordure, clipping, élévation et surface.
3. **Typographie** — rôle exact et ses cinq propriétés : famille, taille, graisse, interligne et tracking.
4. **Couleurs** — rôles de premier plan et de surface, thème clair/sombre, états et opacités.
5. **États** — repos, survol, focus clavier, pression, sélection, désactivation, erreur, chargement et déplacement, selon le composant.
6. **Interactions et mouvement** — pointeur, tactile, clavier, focus, annulation, ripple borné/non borné, origine, rayon, alpha, durée, courbe et réduction des animations.
7. **Sémantique et accessibilité** — élément HTML natif, nom/description, ordre clavier, annonces, contraste, zoom et cible.
8. **Adaptation** — largeur disponible, contenu long, densité, orientation, thème et points de rupture.
9. **Preuves** — tests ciblés, capture de chaque état pertinent, comparaison visuelle de Preview et résultat CI sur le SHA exact.
10. **Écarts Web** — différence par rapport à AndroidX, raison technique, alternative examinée, compromis et validation de l'équivalent.

Chaque composant et chaque fondation disposent désormais d'une fiche dédiée dans `docs/design/material3/`, indexée dans [material3/README.md](material3/README.md) et reliée au champ `auditDocument` du registre JSON. Les fiches sont initialisées avec les sources, implémentations, tests et prochaines vérifications ; elles ne constituent pas une validation. Les audits doivent y consigner la comparaison AndroidX/Web, les écarts, les captures inspectées et le SHA exact avant toute évolution de statut. Le modèle reproductible reste [COMPONENT-AUDIT-TEMPLATE.md](COMPONENT-AUDIT-TEMPLATE.md).

## 5. Sources et épinglage

- AndroidX Compose Material 3 1.5.0 est épinglé au commit `919e948eaa351c590e7e6fc89d4014fad7a6e78c`. Les fichiers Kotlin de chaque composant et leurs tokens doivent être cités séparément ; le seul lien vers le dossier Material 3 ne suffit pas.
- Les fondations (type scale, typographie, couleurs, formes et élévation) ont leurs propres fichiers de tokens AndroidX. Elles ne doivent pas être déduites d'un composant qui les consomme.
- Les liens Compose sont contrôlés dans `Text.kt`. Ils ne constituent pas une preuve qu'un lien HTML de navigation autonome doit être transformé en pastille.
- Les Material Symbols sont une famille distincte, épinglée et licenciée dans [la notice d'attribution](../../licenses/NOTICE-MATERIAL-SYMBOLS.md).
- Les pages officielles non versionnées doivent porter une date de vérification dans le registre.
- Une mise à jour AndroidX ne consiste jamais à déplacer le SHA partout : il faut comparer les sources et tokens concernés, identifier les changements, puis réauditer les composants affectés.

Le script `scripts/verify-design-sources.mjs` télécharge les fichiers épinglés et vérifie des marqueurs de contenu. Il prouve que les sources référencées sont disponibles et contiennent les éléments attendus ; il ne remplace ni la lecture du code source ni l'audit visuel.

## 6. Liens : règle explicite

Material 3 Compose ne définit pas une pastille générique pour chaque lien Web. La source `Text.kt` fournit des styles de liens textuels (rôle primaire et soulignement). Les actions de navigation autonomes peuvent utiliser un `TextButton`, les destinations complexes une `Card` navigable et les filtres/sélections des chips. Le HTML conserve une vraie ancre `a` pour une destination.

Le choix doit dépendre de la fonction et de la hiérarchie, pas d'une volonté de rendre tous les liens visuellement identiques à un bouton. Les liens externes, liens inline, actions et destinations sont audités séparément.

## 7. Preuves visuelles attendues

Pour chaque composant, produire des captures de Preview :
- thèmes clair et sombre ;
- fenêtres compact, medium et expanded ;
- largeurs représentatives incluant 320, 390, 600, 840 et 1280 px lorsque pertinentes ;
- état au repos et états interactifs (focus, survol, pression, sélection, disabled, erreur) applicables ;
- contenu court et long, y compris les libellés susceptibles de revenir à la ligne.

Les captures doivent être examinées visuellement, pas seulement archivées. Le compte rendu nomme les captures observées et les écarts relevés. Une CI réussie qui ne contient pas la capture d'un état ne valide pas cet état.

## 8. Cadence de vérification et amélioration

- **À chaque PR UI :** tests de contrat, sources épinglées, type-check/build, Preview et captures des composants/parcours touchés.
- **Chaque mois :** GitHub Actions relance les contrôles de sources, le registre et les tests sur `main`. Un échec est traité comme une régression, pas ignoré.
- **À chaque nouvelle version stable AndroidX Material 3 :** comparer le nouveau tag/commit aux sources épinglées, relever les changements de tokens/API/comportements et décider des composants à réauditer. Ne pas mettre à jour automatiquement.
- **Chaque trimestre :** revue visuelle transversale des composants et fondations, y compris ceux qui n'ont pas changé récemment.
- **Après chaque audit :** mettre à jour le statut, la date, le SHA, les preuves, les écarts et la prochaine action dans le registre.

La cadence mensuelle automatise la répétition des contrôles connus. Elle ne prétend pas détecter à elle seule une nouvelle version AndroidX ni juger la qualité visuelle ; ces deux tâches restent explicites dans la revue périodique.

## 9. État initial du registre

À la création du dispositif, les 14 composants initiaux étaient classés `non-audité` ; le Switch ajouté depuis est classé `partiel` jusqu'à sa revue visuelle complète : leurs sources et tests existants sont référencés, mais aucune revue exhaustive variante × état × thème × viewport n'est encore attestée. Les fondations ont des niveaux `partiel` ou `non-audité`. Le ripple est documenté et ses sources sont vérifiées. Playwright a ensuite révélé que la phase de relâchement du FilterChip restait en expansion. Une première correction n'a pas suffi : CSS Modules renomme les keyframes, donc comparer `event.animationName` aux noms source était incorrect. L'implémentation sépare maintenant le cercle géométrique et sa couche d'opacité, chacun avec son propre événement de fin, sans dépendre des noms transformés. La CI/Preview doivent confirmer ce correctif et les captures.

Cet état initial est volontairement strict : il évite de confondre documentation existante et conformité démontrée.

## 10. Conditions de clôture d'un écart

Un écart est clos uniquement lorsque :
1. sa cause est corrigée dans le composant partagé ou sa fondation ;
2. les tests ciblés protègent le comportement corrigé ;
3. les captures correspondantes sont produites et inspectées ;
4. la CI et la Preview passent sur le même SHA ;
5. le registre et la fiche d'audit sont mis à jour.

Ne pas ajouter de couche CSS locale pour masquer une divergence du composant partagé. Corriger la cause et réauditer les autres usages du composant.
