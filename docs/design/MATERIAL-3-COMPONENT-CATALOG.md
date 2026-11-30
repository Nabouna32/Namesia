# Catalogue amont des API Material 3 — Namesia

- **Statut :** inventaire de référence, sans obligation d’implémentation
- **Version :** 1.0
- **Mis à jour le :** 2026-11-30 20:20:37 (Europe/Paris)
- **Référence :** AndroidX Compose Material 3 1.5.0
- **Révision :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre machine :** [material3-upstream-catalog.json](material3-upstream-catalog.json)

## Pourquoi deux inventaires ?

Namesia doit connaître l’étendue réelle de Material 3 sans transformer chaque API disponible en dette d’implémentation.

Trois registres ont des responsabilités différentes :

1. **Catalogue amont** — les 157 fonctions composables publiques de rendu à retour `Unit` exposées par l’artefact AndroidX `material3` à la révision épinglée. Il comprend les composants utilisés, les variantes, les helpers et les composants non utilisés.
2. **Registre de conformité** — les 16 familles de composants réellement présentes dans `components/material3/`, avec leurs sources, tests, statuts et preuves : [material3-audit.json](material3-audit.json).
3. **Inventaire des exceptions Namesia** — les éléments de marque, compositions métier et adaptations HTML qui ne sont pas des composants M3 : [COMPONENTS.md](COMPONENTS.md).

Ces registres ne doivent pas être fusionnés : le catalogue amont décrit ce qu’AndroidX expose ; le registre de conformité décrit ce que Namesia porte réellement ; l’inventaire des exceptions explique ce qui reste spécifique au produit ou au Web.

## Périmètre et preuve d’exhaustivité

Le catalogue machine est extrait du fichier officiel `compose/material3/material3/api/current.txt` au commit AndroidX ci-dessus. Son blob Git est épinglé à `863fc32db157bdc803d2834899b8bbd00bd7de2b`.

La CI :
- télécharge le snapshot API depuis cette révision immuable ;
- vérifie son empreinte Git SHA-1 ;
- extrait les fonctions composables publiques de rendu à retour `Unit` ;
- compare exactement les noms extraits aux 157 entrées du catalogue ;
- échoue si une API apparaît, disparaît ou change sans mise à jour explicite de l’inventaire.

Le périmètre n’est volontairement pas présenté comme « toute l’API AndroidX » : les propriétés, types, fonctions composables qui retournent un état ou un objet, ainsi que les artefacts distincts `material3-adaptive`, `material3-adaptive-navigation-suite` et `material3-ripple`, ne sont pas dans cette première extraction. Ils devront être ajoutés à leur propre inventaire source si leur audit devient nécessaire.

## Catégorisation

Les 157 entrées sont regroupées par famille de source : navigation, barres d’application, boutons et FAB, cartes, chips, menus, champs et recherche, sélection, dates et heures, onglets, surfaces, feedback, progression, gestes, carrousels, etc.

Dans cette première extraction : **17 symboles** sont reliés précisément à une implémentation Namesia, **40** sont rattachés à une famille de source utilisée sans preuve d’usage du symbole exact, et **100** ne sont reliés à aucune famille implémentée. Les annotations de signature recensent 115 entrées stables, 11 expérimentales, 4 explicitement Expressive, 24 avec un mélange de surcharges dépréciées et 3 entièrement dépréciées. Ces comptes décrivent le snapshot, pas une recommandation d’adoption.

Chaque entrée précise :
- le symbole AndroidX exact et son ou ses fichiers Kotlin ;
- sa catégorie et le nombre de surcharges publiques ;
- les annotations de maturité relevées dans les signatures (`stable`, `experimental`, `experimental-expressive`, `deprecated` ou mixte) ;
- son lien éventuel avec une famille de composants Namesia ;
- son statut d’usage (`utilisé`, `famille-utilisée`, `non-utilisé`).

**Attention :** `famille-utilisée` signifie que la famille de source AndroidX est reliée à un port Namesia ; cela ne prouve pas que chaque symbole de cette famille est utilisé. Les statuts d’API sont extraits des annotations de signature ; les annotations portées uniquement par une classe doivent être vérifiées dans les sources Kotlin. Une API non marquée expérimentale n’est pas automatiquement une API M3 standard : sa compatibilité avec le périmètre M3 standard doit être qualifiée, notamment pour Expressive.

## Règle de décision : inventorier n’est pas intégrer

L’inventaire exhaustif est souhaitable ; l’intégration exhaustive ne l’est pas.

**Nous n’implémentons pas un composant simplement parce qu’AndroidX le propose.** Chaque ajout doit répondre à un besoin réel de Namesia et suivre cette séquence :

1. Identifier le parcours ou le besoin produit concret.
2. Choisir le composant AndroidX exact, sa variante et son statut d’API.
3. Vérifier ses sources Kotlin, ses tokens, ses états, sa sémantique et son mouvement.
4. Examiner d’abord les composants et compositions déjà disponibles pour éviter une seconde bibliothèque ou un doublon.
5. Implémenter un port Web uniquement si l’équivalent natif HTML ne répond pas au besoin et si le navigateur permet une adaptation documentable.
6. Ajouter le composant au registre de conformité, à sa fiche, à sa matrice d’états et aux preuves Playwright/Preview.
7. Si le besoin n’existe pas, conserver l’API dans le catalogue avec le statut `non-utilisé`, sans code mort ni fixture produit.

Les API Expressive, expérimentales ou dépréciées ne sont pas adoptées par défaut. Material 3 Expressive reste hors du socle standard Namesia ; une API expérimentale exige une justification spécifique avant toute utilisation.

## Mise à jour AndroidX

Lorsqu’une nouvelle version stable est étudiée, ne jamais déplacer simplement le SHA :
- comparer les snapshots API et les sources Kotlin ;
- identifier les ajouts, suppressions, renommages, dépréciations et changements d’annotations ;
- requalifier le périmètre standard/Expressive ;
- réauditer les composants Namesia dépendants ;
- ne modifier les ports et les tokens qu’après comparaison des contrats ;
- conserver la preuve CI et Preview liée au nouveau SHA.

Le catalogue ne décide jamais seul d’une migration ni d’une adoption. La décision d’implémentation reste liée au besoin produit et au contrat de fidélité défini dans [MATERIAL-3-FIDELITY-PIPELINE.md](MATERIAL-3-FIDELITY-PIPELINE.md).
