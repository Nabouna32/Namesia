# Audit Material 3 — ListItem

- **Statut :** partiel
- **Version :** 1.2
- **Mis à jour le :** 2026-11-30 15:19:42 (Europe/Paris)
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

`components/material3/ListItem.tsx` expose les slots headline, overline, supporting, leading et trailing. Le port conserve les rôles de couleur et les tokens typographiques. Le réglage d'inscription de l'administration utilise le gabarit deux lignes statique avec Switch trailing. Le comparateur utilise le même ListItem en `as="label"` avec Checkbox trailing : l'élément natif label rend toute la ligne activable sans rôle ARIA simulé.

En état désactivé, le texte et le contenu leading utilisent OnSurface à 38 %, conformément aux tokens AndroidX ; le contenu trailing interactif conserve les états propres de son composant (par exemple Switch disabled).

Le port propose une adaptation Web ciblée pour les lignes de cases à cocher : `as="label"` avec `interactive` active un ripple borné et les couches hover/focus AndroidX ; le Checkbox reste l'unique contrôle natif. Le ListItem par défaut reste statique et n'ajoute aucune interaction ou rôle ARIA. Le composant reste partiel pour la mesure Compose des contenus multilignes complexes, les états sélectionnés autonomes et les formes expressives.

## Contrôles

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs`

**Preuve visuelle :** aucune capture inspectée pour cette fiche. Ne pas déclarer conforme sur la seule base de la CI.

## Suite de l'audit

Comparer le rendu réel aux captures AndroidX en clair/sombre, vérifier le ripple borné et les couches d'état du ListItem label dans le comparateur, les slots Switch/Checkbox, les contenus multilignes, les états disabled, la largeur disponible et les adaptations compact/medium/expanded. Étendre l'API uniquement si une composition réelle le nécessite.
