# Système de design — Namesia

- **Version :** 1.6
- **Mis à jour le :** 2026-11-30 21:06:01 (Europe/Paris)

## Rôle

Ce document est le point d'entrée de la conception visuelle et interactionnelle. Il expose les principes directeurs et oriente vers les références détaillées. Il ne duplique pas les règles d'implémentation.

## Références canoniques

- [Fondations visuelles](design/FOUNDATIONS.md) : direction, couleurs, formes, typographie et élévation.
- [Composants et interactions](design/COMPONENTS-AND-INTERACTIONS.md) : bibliothèque, états et contrats d'interaction.
- [Bibliothèque de composants](design/COMPONENTS.md) : inventaire, API, recettes et conventions d'implémentation.
- [Navigation et responsive](design/NAVIGATION-AND-RESPONSIVE.md) : navigation adaptative, petits et grands écrans, accessibilité et navigateur.
- [Vérification Material 3](MATERIAL-3-VERIFICATION.md) : sources, vérification et limites de fidélité.
- [Audit de conformité Material 3](design/MATERIAL-3-AUDIT.md) : registre par composant et fondation, critères de preuve, statuts et cadence de révision.
- [Chaîne de fidélité Material 3](design/MATERIAL-3-FIDELITY-PIPELINE.md) : protocole obligatoire, sources épinglées, interactions, animations et preuves visuelles.
- [ADR-0037 — Architecture des composants Material 3](decisions/ADR-0037-MATERIAL-3-COMPONENT-ARCHITECTURE.md) : décision structurante.

## Contrat permanent

La fidélité Material 3 AndroidX s’applique à chaque page et évolution, sans exception silencieuse. Les composants de marque, éléments HTML natifs et compositions métier qui ne sont pas des composants M3 doivent rester explicitement inventoriés dans la bibliothèque. Le chantier permanent et son suivi sont consignés dans [l’issue #428](https://github.com/Nabouna32/Namesia/issues/428).

## Extensions Web du système de tokens

Les extensions `--namesia-*` sont réservées aux adaptations Web explicitement justifiées par une source AndroidX et doivent être déclarées ici et dans le registre d'audit concerné. Elles ne constituent ni une palette parallèle ni une variante de marque. L'adaptation du dimensionnement de précision d'AlertDialog expose ainsi les valeurs AndroidX 20 sp / 26 sp dans `styles/material3/tokens.css` sous `--namesia-comp-alert-dialog-precision-title-size` et `--namesia-comp-alert-dialog-precision-title-line-height` ; la règle `pointer: fine` ne contient aucune valeur typographique arbitraire.

## Règle de lecture

Avant de créer ou refondre une page, lire les fondations, les composants et les règles de navigation/responsive applicables. La bibliothèque et les sources Material 3 sont les références d'implémentation ; ce document n'est qu'un index de conception.
