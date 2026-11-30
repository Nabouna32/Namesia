# Audit Material 3 — SearchBar

- **Statut :** partiel
- **Version :** 1.1
- **Mis à jour le :** 2026-11-30 21:36:00 (Europe/Paris)
- **Type :** composant
- **Identifiant du registre :** `search-bar`
- **Référentiel AndroidX :** AndroidX Compose Material 3 1.5.0
- **Révision immuable :** `919e948eaa351c590e7e6fc89d4014fad7a6e78c`
- **Registre :** [material3-audit.json](../material3-audit.json)

## 1. Sources de référence

- [`SearchBar.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/SearchBar.kt) — API du SearchBar replié, InputField, couleurs, clavier et état.
- [`SearchBarTokens.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SearchBarTokens.kt) — hauteur, forme, surface, typographie et rôles de couleur.
- [`IconButton.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButton.kt) et [`IconButtonDefaults.kt`](https://github.com/androidx/androidx/blob/919e948eaa351c590e7e6fc89d4014fad7a6e78c/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/IconButtonDefaults.kt) — action d'effacement trailing.

## 2. Implémentation Namesia

- `components/material3/SearchBar.tsx`
- `components/material3/SearchBar.module.css`

API actuelle : `id`, `label`, `value`, `placeholder`, `onChange` et `className`. Le composant est contrôlé par son parent ; la recherche en direct reste dans le flux de la page.

## 3. Contrat AndroidX et port Web

| Élément | Source AndroidX 1.5.0 | Port Web |
|---|---|---|
| Variante | SearchBar replié ; à associer à une variante expanded pour afficher des résultats intégrés | Variante repliée uniquement ; les résultats restent dans le flux de la page |
| Hauteur | `SearchBarTokens.ContainerHeight = 56.dp` | 56 px |
| Forme | `CornerFull` | Token `corner-full` |
| Conteneur | `surface-container-high` | Token `surface-container-high` |
| Élévation par défaut | `TonalElevation = Level0`, `ShadowElevation = Level0` | Aucune ombre ajoutée |
| Texte | `body-large` | Token `body-large` |
| Icône leading | Slot fourni par l'appelant, couleur `on-surface` | Material Symbol `search`, 24 px, décoratif |
| Icône trailing | Slot fourni par l'appelant, couleur `on-surface-variant` | `IconButton` d'effacement, 24 px, cible 48 px, affiché si le champ n'est pas vide |
| Focus | Le registre AndroidX déclare `FocusIndicatorColor = Secondary` ; le source Kotlin épinglé ne consomme pas explicitement ce token dans le composant replié | Anneau clavier `secondary`, 2 px : adaptation Web d'accessibilité, explicitement documentée |
| Clavier | `ImeAction.Search` dans `InputField` | `type=search` et `enterKeyHint=search` ; les résultats sont déjà filtrés à chaque saisie |
| Capitalisation | Paramètres clavier portés par le consommateur | Capitalisation, correction automatique et vérification orthographique désactivées pour préserver les graphies des prénoms |
| Effacement | Slot trailing fourni par le consommateur | Bouton d'effacement accessible ; le focus revient au champ après activation |

Le token `SearchBarTokens.ContainerElevation = Level3` existe dans le fichier de tokens, mais l'API `SearchBarDefaults` fixe par défaut les élévations tonale et d'ombre à `Level0`. Le port suit le comportement de l'API publique, pas une valeur isolée du fichier de tokens.

## 4. Adaptation produit et limites

AndroidX distingue explicitement le SearchBar replié et les variantes expanded full-screen/docked. Namesia conserve actuellement le champ replié et affiche les résultats dans le flux de la page. Aucun faux panneau expanded ou popup n'est dessiné : ce choix évite de simuler une fenêtre Android sans comportement produit défini.

La saisie déclenche un filtrage immédiat. Le port expose `enterKeyHint=search`, mais pas encore de callback `onSearch` distinct comparable à celui de `SearchBarDefaults.InputField`. Cette différence reste à arbitrer selon le comportement attendu au clavier mobile ; elle ne doit pas être masquée par un gestionnaire vide.

L'anneau `secondary` est une adaptation Web ciblée sur `:focus-visible`. Le token AndroidX est déclaré, mais le source Kotlin épinglé ne l'applique pas explicitement au SearchBar replié. La correspondance est donc une décision d'accessibilité Web, pas une prétention d'identité pixel à pixel.

## 5. Sémantique et accessibilité

- `input type="search"` conserve le rôle natif searchbox.
- Le label est associé à l'input et masqué visuellement, sans le remplacer par le placeholder.
- Le bouton d'effacement possède un nom accessible explicite.
- Après effacement, le focus revient au champ.
- Le focus clavier est visible sur le conteneur ; le focus du bouton trailing est porté par le composant `IconButton`.
- Les attributs clavier `enterKeyHint`, `autoCapitalize`, `autoCorrect` et `spellCheck` sont contrôlés.

## 6. Contrôles

- `tests/ui-components.test.mjs` — anatomie, rôle searchbox, attributs clavier, tokens, effacement et focus.
- `tests/e2e/material3-interactions.spec.mjs` — focus clavier, effacement, retour du focus, clair/sombre et largeurs 320/390/600/840/1280 px.
- `app/test-fixtures/material3/search-bar/` — fixture exposée uniquement lorsque `MATERIAL3_TEST_FIXTURES=true`.

## 7. Preuves visuelles et validation

- **SHA Namesia audité :** en attente de CI
- **Run CI :** en attente
- **Run Preview :** en attente
- **Captures inspectées :** aucune pour cette révision

Captures attendues : clair et sombre, 320/390/600/840/1280 px, champ au repos, focus clavier, texte saisi et bouton d'effacement visible. Inspecter le retour du focus et l'absence de débordement horizontal en pleine résolution.

## 8. Conclusion et suivi

Le statut reste `partiel`. La hauteur, la forme, la surface, la typographie, les icônes et le rôle de focus sont sourcés ; les preuves de Preview et la comparaison visuelle restent nécessaires. Le comportement `onSearch` au clavier mobile demeure une limite explicite du port live-search.

**Action suivante :** exécuter Playwright sur la Preview, inspecter les captures clair/sombre et responsive, puis décider si un callback de recherche distinct est utile au parcours Namesia.
