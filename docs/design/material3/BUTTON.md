# Audit Material 3 — Button

- **Statut :** partiel
- **Version :** 1.5
- **Mis à jour le :** 2026-11-28 23:29:00 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `button`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

### AndroidX

- [`Button.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Button.kt) — API publique, dimensions minimales, couleurs par défaut, disposition du contenu et espacements.
- [`BaselineButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/BaselineButtonTokens.kt) — dimensions et espacements du bouton standard.
- [`ButtonSmallTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonSmallTokens.kt) — géométrie de la famille Small.
- [`FilledButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledButtonTokens.kt) — couleurs et élévation du bouton Filled.
- [`FilledTonalButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledTonalButtonTokens.kt) — couleurs et élévation du bouton Filled Tonal.
- [`OutlinedButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedButtonTokens.kt) — couleurs, contour et états du bouton Outlined.
- [`TextButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/TextButtonTokens.kt) — couleurs et états du TextButton.
- [`ElevatedButtonTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ElevatedButtonTokens.kt), [`ButtonXSmallTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonXSmallTokens.kt), [`ButtonMediumTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonMediumTokens.kt), [`ButtonLargeTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonLargeTokens.kt) et [`ButtonXLargeTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ButtonXLargeTokens.kt) — variantes et tailles disponibles dans le référentiel.
- [`MotionSchemeKeyTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/MotionSchemeKeyTokens.kt) — référence de mouvement.

Les liens AndroidX pointent vers le commit exact du registre. Toute mise à jour de version doit faire l'objet d'une comparaison de sources et d'une mise à jour atomique du registre, des contrôles et de cette fiche.

## 2. Contrat AndroidX relevé

### Anatomie et géométrie

- Le contenu est une ligne centrée horizontalement et verticalement ; l'icône et le libellé sont séparés de **8 dp**.
- Dimensions minimales du composant : **58 dp** de largeur et **40 dp** de hauteur.
- Forme au repos : `CornerFull`. Forme de la surface pendant la pression : `CornerSmall`.
- Typographie du libellé : rôle `labelLarge`.
- `ButtonDefaults.IconSize` vaut **18 dp** dans cette révision, même si les tokens de taille déclarent 20 dp ; le code source conserve un TODO de synchronisation.
- La hauteur de 40 dp est la surface visuelle du bouton. La cible interactive Android est au minimum 48 dp ; le port Web réserve cette cible sans agrandir la surface visible.

### Espacements de contenu

| Variante AndroidX | Début | Fin | Haut / bas |
|---|---:|---:|---:|
| Button, Filled Tonal, Outlined et Elevated | 24 dp | 24 dp | 8 dp |
| Button avec icône | 16 dp | 24 dp | 8 dp |
| TextButton | 12 dp | 12 dp | 8 dp |
| TextButton avec icône | 12 dp | 16 dp | 8 dp |

Ces valeurs sont des contrats distincts : l'espacement avec icône ne doit pas être déduit de la largeur de l'icône ni remplacé par un padding symétrique.

### Couleurs et élévation

- **Filled :** conteneur `primary`, contenu `onPrimary`, élévation 0 dp au repos et au relâchement ; élévation 1 dp au survol.
- **Filled Tonal :** conteneur `secondaryContainer`, contenu `onSecondaryContainer`, élévation 0 dp au repos et au relâchement ; élévation 1 dp au survol.
- **Outlined :** contenu `onSurfaceVariant`, contour `outlineVariant`, sans élévation.
- **Text :** conteneur transparent, sans élévation.
- **Nuance importante :** `TextButtonTokens.LabelColor` indique `onSurfaceVariant`, mais `Button.kt` utilise `primary` dans les couleurs par défaut du TextButton avec un TODO de synchronisation des tokens. Le port `primary` est donc conforme au comportement effectif de cette révision AndroidX ; recopier le token seul produirait un résultat différent.
- Les états désactivés sont propres à chaque variante : Filled utilise un conteneur `onSurface` à 10 % et un contenu `onSurfaceVariant` à 38 % ; Tonal utilise un conteneur `onSurface` à 12 % et un contenu `onSurface` à 38 % ; Outlined utilise un contour `outlineVariant` à 10 % et un contenu `onSurfaceVariant` à 38 % ; Text conserve un conteneur transparent et un contenu `onSurfaceVariant` à 38 %. Il ne faut pas appliquer une opacité globale au bouton.

## 3. Implémentation Namesia

- `components/material3/Button.tsx`
- `components/material3/Button.module.css`
- Le composant rend un vrai lien Next.js lorsqu'une destination `href` est fournie et un élément `button` pour une action. Les boutons d'action conservent leur type explicite et leur état désactivé ; les actions à bascule exposent `aria-pressed`.
- Variantes exposées : `filled`, `tonal`, `outlined` et `text`.
- La cible Web a une hauteur minimale de 48 px. Les pseudo-éléments de surface sont inset de 4 px, ce qui conserve une surface visuelle de 40 px.
- Le contenu est un flux horizontal sans retour à la ligne, centré, avec un espacement de 8 px.
- Les boutons avec icône sélectionnent les espacements AndroidX via le contenu SVG du slot partagé : 16/24 px pour les variantes standard et 12/16 px pour TextButton. Aucun réglage de padding n'est dispersé dans les pages.
- Les couleurs désactivées sont définies par variante : Filled 10 % / `onSurfaceVariant` 38 %, Tonal 12 % / `onSurface` 38 %, Outlined contour `outlineVariant` 10 % / contenu `onSurfaceVariant` 38 %, Text transparent / `onSurfaceVariant` 38 %.
- Le TextButton utilise `primary`, une surface transparente et la forme pleine. Outlined utilise `outlineVariant`. Filled et Tonal utilisent les rôles de couleur et l'élévation de survol correspondants.
- Le ripple partagé est fourni par `useRipple` ; sa fiche de fondation est [MOTION-RIPPLE.md](MOTION-RIPPLE.md).

## 4. Comparaison et écarts

| Point vérifié | Contrat AndroidX | Port Namesia | État |
|---|---|---|---|
| Largeur minimale | 58 dp | 58 px | Conforme |
| Hauteur visuelle | 40 dp | 40 px, dans une cible de 48 px | Adaptation Web documentée |
| Typographie | `labelLarge` | tokens `labelLarge` | Conforme |
| Alignement du contenu | ligne, centrage vertical | flex row, centrage vertical | Conforme |
| Espacement icône/libellé | 8 dp | 8 px | Conforme |
| Taille d'icône par défaut | 18 dp dans `Button.kt` | 18 px dans les usages audités | Conforme pour ces usages |
| Padding standard avec icône | 16/24 dp | 16/24 px via le slot partagé | Conforme |
| Padding TextButton avec icône | 12/16 dp | 12/16 px via le slot partagé | Conforme |
| Contour Outlined | `outlineVariant` | `outlineVariant` | Conforme |
| Couleur TextButton | `primary` dans le code effectif | `primary` | Conforme à la source effective |
| Élévation Filled / Tonal | niveau 0 au repos, niveau 1 au survol | niveau 0 au repos, ombre de survol | Correspondance à maintenir sous revue visuelle |
| Variantes | Filled, Elevated, Filled Tonal, Outlined, Text | Filled, Tonal, Outlined, Text | Elevated non exposé |
| Tailles | plusieurs familles de tokens | taille par défaut uniquement | Partiel |
| États désactivés | opacités et couleurs spécifiques à chaque variante | CSS partagé séparé par variante et testé par contrat | Conforme ; TextButton désactivé capturé en clair et sombre |

### Décision de périmètre

`ElevatedButton` et les familles de tailles supplémentaires ne sont pas exposés par le composant Namesia. Aucun parcours actuel n'en a besoin. Ne pas ajouter des variantes inutilisées uniquement pour reproduire toute l'API AndroidX ; réévaluer si un besoin produit concret apparaît. Le statut reste partiel tant que les variantes et états effectivement exposés n'ont pas tous été comparés.

## 5. Contrôles et preuves

- `tests/ui-components.test.mjs`
- `tests/design-source-pins.test.mjs`
- `tests/e2e/material3-interactions.spec.mjs` — vérifie les espacements calculés du TextButton avec icône (12/16 px) et du bouton standard avec icône (16/24 px), ainsi que le ripple en pression.
- CI : [run #1800](https://github.com/Nabouna32/Namesia/actions/runs/46188093868), réussite des contrôles, tests de contrat, type-check et build sur le SHA `56cd798dbba636b9fe30c34e695b780cf6bfbe21`.
- Sécurité des workflows : [run #192](https://github.com/Nabouna32/Namesia/actions/runs/46188093905), réussite.
- Preview : [run #1052](https://github.com/Nabouna32/Namesia/actions/runs/46188093855), Preview Cloudflare accessible et Playwright réussi sans retry.
- Captures : [artefact Playwright #15281145193](https://github.com/Nabouna32/Namesia/actions/runs/46188093855/artifacts/15281145193), 171 fichiers, sans dossier `error-context`.
  - `fiche-alice-mobile-premier-ecran.png` — hiérarchie, boutons outlined et tonal, initiale décorative.
  - `fiche-alice-mobile-bas-de-page.png` — séparateur et TextButton « Retour au catalogue ».
  - `text-button-retour-catalogue-ripple-pressed.png` — état pressé du TextButton.
  - `comparateur-mobile-light-bas-de-page.png` et `comparateur-mobile-dark-bas-de-page.png` — TextButton désactivé « Effacer la sélection » dans les deux thèmes.
- La revue visuelle de l'artefact [15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543) confirme que l'onde du TextButton est visible pendant la pression et que l'icône et le libellé du retour sont centrés verticalement. La capture confirme l'état pressé, pas à elle seule les timings et la trajectoire AndroidX. Le retrait horizontal du contenu par rapport au séparateur provient du padding propre au TextButton ; ce n'est pas un décalage de baseline.
- Le test de contrat vérifie les quatre variantes désactivées : Filled 10 % / `onSurfaceVariant` 38 %, Tonal 12 % / `onSurface` 38 %, Outlined contour `outlineVariant` 10 % / contenu `onSurfaceVariant` 38 %, Text transparent / `onSurfaceVariant` 38 %. La capture de comparaison confirme visuellement Text ; les trois autres variantes restent à capturer dans un état désactivé réel.

## 6. Vérifications restantes

- Comparer chaque variante exposée en clair et sombre, repos, survol, focus clavier, pression et désactivé.
- Vérifier les ombres et transitions à partir des tokens exacts, pas seulement à l'œil.
- Vérifier les tailles tactiles sur les usages les plus étroits et les libellés longs.
- Compléter la comparaison visuelle des variantes Filled, Tonal et Outlined sur plusieurs viewports.
- Réévaluer ElevatedButton et les tailles supplémentaires uniquement si un usage produit apparaît.

Le statut reste `partiel` : la géométrie, les espacements avec icône et plusieurs états sont désormais sourcés et contrôlés, mais la matrice complète variantes × états × thèmes × viewports n'est pas encore prouvée.


### Revue visuelle du 28 novembre 2026

La capture `text-button-retour-catalogue-ripple-pressed.png` de l'artefact [15282889543](https://github.com/Nabouna32/Namesia/actions/runs/46194941593/artifacts/15282889543) a été inspectée en pleine résolution : la surface pressée et l'indication sont visibles ; le libellé et le chevron restent alignés. Les timings, la courbe et le clipping exacts restent à confronter à la source AndroidX.



### Focus clavier — suppression du contour générique

La règle globale de focus du site ajoutait un contour Chromium de 3 px en plus de la couche de focus Material 3 du bouton. Le composant conserve maintenant uniquement sa couche d'opacité tokenisée via `::after` et supprime le contour générique dans `Button.module.css`. Le contour global reste actif pour les éléments sans indication M3 propre.

Le scénario Playwright vérifie l'absence de contour et l'opacité de focus du TextButton de retour ; la validation CI/Preview du nouveau SHA est attendue.
