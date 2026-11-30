# Audit Material 3 — ListItem

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-30 09:45:44 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `list-item`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## Sources AndroidX

- [ListItem.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ListItem.kt) — anatomie, slots et mesure.
- [ListItemDefaults.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/ListItemDefaults.kt) — padding adaptatif selon le type de pointeur.
- [ListTokens.kt](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ListTokens.kt) — hauteurs, typographie et rôles de couleur.

## Contrat vérifié

- Une ligne : hauteur minimale 56 dp.
- Deux lignes : hauteur minimale 72 dp.
- Trois lignes : hauteur minimale 88 dp.
- Padding horizontal : 16 dp.
- Padding vertical : 10 dp pour le pointeur tactile ; 12 dp pour un pointeur précis.
- Headline : BodyLarge, couleur OnSurface.
- Supporting : BodyMedium, couleur OnSurfaceVariant.
- Overline : LabelSmall, couleur OnSurfaceVariant.
- Surface : Surface ; forme CornerNone ; élévation niveau 0.
- Les slots leading et trailing accueillent notamment icône, avatar, Switch et Checkbox.

## Port Web

`components/material3/ListItem.tsx` expose les slots headline, overline, supporting, leading et trailing. Le port conserve les rôles de couleur et les tokens typographiques. Le réglage d'inscription de l'administration utilise le gabarit deux lignes avec Switch trailing.

En état désactivé, le texte et le contenu leading utilisent OnSurface à 38 %, conformément aux tokens AndroidX ; le contenu trailing interactif conserve les états propres de son composant (par exemple Switch disabled).

Le composant reste partiel : la mesure Compose des contenus multiline, les variantes interactives/sélectionnées et les formes expressives ne sont pas encore portées. Le port n'ajoute aucun rôle ARIA ou interaction de ligne lorsqu'aucune interaction n'est définie.

## Contrôles

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`

**Preuve visuelle :** aucune capture inspectée pour cette fiche. Ne pas déclarer conforme sur la seule base de la CI.

## Suite de l'audit

Comparer le rendu réel aux captures AndroidX en clair/sombre, vérifier les slots interactifs, les contenus multilignes, les états disabled, la largeur disponible et les adaptations compact/medium/expanded. Étendre l'API uniquement si une composition réelle le nécessite.
