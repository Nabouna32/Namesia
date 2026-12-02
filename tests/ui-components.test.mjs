import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const alertDialog = await readFile(new URL("../components/material3/AlertDialog.tsx", import.meta.url), "utf8");
const alertDialogStyles = await readFile(new URL("../components/material3/AlertDialog.module.css", import.meta.url), "utf8");
const button = await readFile(new URL("../components/material3/Button.tsx", import.meta.url), "utf8");
const buttonStyles = await readFile(new URL("../components/material3/Button.module.css", import.meta.url), "utf8");
const iconButton = await readFile(new URL("../components/material3/IconButton.tsx", import.meta.url), "utf8");
const iconToggleButton = await readFile(new URL("../components/material3/IconToggleButton.tsx", import.meta.url), "utf8");
const materialSwitch = await readFile(new URL("../components/material3/Switch.tsx", import.meta.url), "utf8");
const materialSwitchStyles = await readFile(new URL("../components/material3/Switch.module.css", import.meta.url), "utf8");
const iconButtonStyles = await readFile(new URL("../components/material3/IconButton.module.css", import.meta.url), "utf8");
const filterChipStyles = await readFile(new URL("../components/material3/FilterChip.module.css", import.meta.url), "utf8");
const inputChipStyles = await readFile(new URL("../components/material3/InputChip.module.css", import.meta.url), "utf8");
const textFieldStyles = await readFile(new URL("../components/material3/TextField.module.css", import.meta.url), "utf8");
const textFieldComponent = await readFile(new URL("../components/material3/TextField.tsx", import.meta.url), "utf8");
const listItem = await readFile(new URL("../components/material3/ListItem.tsx", import.meta.url), "utf8");
const listItemStyles = await readFile(new URL("../components/material3/ListItem.module.css", import.meta.url), "utf8");
const comparator = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
const comparatorStyles = await readFile(new URL("../components/features/comparison/NameComparator.module.css", import.meta.url), "utf8");
const favoriteButton = await readFile(new URL("../components/features/favorites/FavoriteButton.tsx", import.meta.url), "utf8");
const discovery = await readFile(new URL("../components/features/discovery/RandomDiscovery.tsx", import.meta.url), "utf8");
const featured = await readFile(new URL("../components/features/catalog/FeaturedNames.tsx", import.meta.url), "utf8");
const relatedNames = await readFile(new URL("../components/features/catalog/RelatedNames.tsx", import.meta.url), "utf8");
const nameSearch = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
const favoritesList = await readFile(new URL("../components/features/favorites/FavoritesList.tsx", import.meta.url), "utf8");
const notFound = await readFile(new URL("../app/not-found.tsx", import.meta.url), "utf8");
const errorBoundary = await readFile(new URL("../app/error.tsx", import.meta.url), "utf8");
const globalStyles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const featuredStyles = await readFile(new URL("../components/features/catalog/FeaturedNames.module.css", import.meta.url), "utf8");
const nameSearchStyles = await readFile(new URL("../components/features/catalog/NameSearch.module.css", import.meta.url), "utf8");
const materialTokens = await readFile(new URL("../styles/material3/tokens.css", import.meta.url), "utf8");
const styles = buttonStyles;
const icones = await readFile(new URL("../components/material3/Icon.tsx", import.meta.url), "utf8");
const iconNotice = await readFile(new URL("../licenses/NOTICE-MATERIAL-SYMBOLS.md", import.meta.url), "utf8");
const favoritesStyles = await readFile(new URL("../components/features/favorites/FavoritesList.module.css", import.meta.url), "utf8");
const checkbox = await readFile(new URL("../components/material3/Checkbox.tsx", import.meta.url), "utf8");
const checkboxStyles = await readFile(new URL("../components/material3/Checkbox.module.css", import.meta.url), "utf8");
test("Button suit l’anatomie AndroidX et conserve les éléments HTML natifs", () => {
  assert.match(button, /export function Button\(/);
  assert.match(button, /<button/);
  assert.match(button, /<Link/);
  assert.match(button, /if \(props\.href !== undefined\)/);
  assert.match(button, /type LinkProps = SharedProps/);
  assert.match(button, /disabled\?: never/);
  assert.match(button, /onClick\?: never/);
  assert.doesNotMatch(button, /aria-disabled/);
  assert.doesNotMatch(buttonStyles, /aria-disabled/);
  assert.ok(["filled", "tonal", "outlined", "text"].every((variant) => buttonStyles.includes("." + variant + " {")));
  assert.match(buttonStyles, /min-height: 48px/);
  assert.match(buttonStyles, /min-width: 58px/);
  assert.match(buttonStyles, /inset: 4px 0/);
  assert.match(buttonStyles, /corner-small/);
  assert.match(buttonStyles, /outline-variant/);
  assert.match(buttonStyles, /on-surface-variant/);
  assert.match(buttonStyles, /--md-sys-state-hover-state-layer-opacity/);
  assert.match(buttonStyles, /--md-sys-state-focus-state-layer-opacity/);
  assert.doesNotMatch(buttonStyles, /pressed-state-layer-opacity/);
  assert.doesNotMatch(buttonStyles, /\.button:disabled\s*\{[^}]*opacity:/s);
  assert.match(buttonStyles, /\.filled:disabled::before\s*\{[^}]*on-surface\) 10%, transparent/s);
  assert.match(buttonStyles, /\.tonal:disabled::before\s*\{[^}]*on-surface\) 12%, transparent/s);
  assert.match(buttonStyles, /\.outlined:disabled::before\s*\{[^}]*outline-variant\) 10%, transparent/s);
  assert.match(buttonStyles, /\.filled:disabled,\s*\.outlined:disabled,\s*\.text:disabled\s*\{[^}]*on-surface-variant\) 38%, transparent/s);
  assert.match(buttonStyles, /\.tonal:disabled\s*\{[^}]*on-surface\) 38%, transparent/s);
  assert.doesNotMatch(buttonStyles, /\.icon\b/);
  assert.doesNotMatch(buttonStyles, /\.button:disabled\s*\{/);
  assert.match(buttonStyles, /box-shadow: 0 1px 2px 0 color-mix/);
});
test("IconButton conserve la sémantique d'une action M3, pas d'un contrôle toggle", () => {
  assert.match(iconButton, /label: string/);
  assert.match(iconButton, /<button/);
  assert.match(iconButton, /aria-label=\{label\}/);
  assert.doesNotMatch(iconButton, /pressed|aria-pressed/);
  assert.match(iconButton, /IconButton\.module\.css/);
  assert.doesNotMatch(iconButton, /from "\.\/Button\.module\.css"/);
  assert.match(iconButtonStyles, /min-width: 48px/);
  assert.match(iconButtonStyles, /min-height: 48px/);
  assert.match(iconButtonStyles, /inset: 4px/);
  assert.match(iconButtonStyles, /corner-full/);
  assert.match(iconButtonStyles, /color: inherit/);
  assert.match(iconButtonStyles, /color: inherit/);
  assert.ok(iconButtonStyles.includes("opacity: var(--md-comp-icon-button-disabled-content-opacity)"));
  assert.ok(materialTokens.includes("--md-comp-icon-button-disabled-content-opacity: 0.38"));
  assert.match(iconButtonStyles, /hover-state-layer-opacity/);
  assert.match(iconButtonStyles, /focus-state-layer-opacity/);
  assert.doesNotMatch(iconButtonStyles, /pressed-state-layer-opacity/);
  assert.match(iconButtonStyles, /prefers-reduced-motion: reduce/);
});
test("les composants Material 3 gardent leur focus natif sans contour navigateur générique", () => {
  assert.match(buttonStyles, /\.button:focus-visible\s*\{\s*outline:\s*none;/);
  assert.match(iconButtonStyles, /\.button:focus-visible\s*\{\s*outline:\s*none;/);
  assert.match(filterChipStyles, /\.chip:focus-visible\s*\{\s*outline:\s*none;/);
  assert.match(inputChipStyles, /\.chip:focus-visible\s*\{\s*outline:\s*none;/);
  assert.match(textFieldStyles, /\.container \.control:focus-visible\s*\{\s*outline:\s*none;/);
  assert.match(globalStyles, /a\.navigation-item:focus-visible\s*\{\s*outline:\s*none;/);
});
test("les fonctions métier composent les composants Material 3 sans réimplémenter les boutons", () => {
  assert.ok(favoriteButton.includes('import { IconButton } from "@/components/material3/IconButton"'));
  assert.ok(favoriteButton.includes("<IconButton"));
  assert.ok(favoriteButton.includes("<IconToggleButton"));
  assert.ok(favoriteButton.includes("label={label}"));
  assert.ok(favoriteButton.includes("<Snackbar"));
  assert.doesNotMatch(favoriteButton, /Se connecter pour enregistrer/);
  assert.match(discovery, /<Button/);
  assert.doesNotMatch(featured, /<FavoriteButton/);
  assert.match(featured, /<GenderLabel/);
  assert.match(featured, /<strong>\{name\.name\}<\/strong>[\s\S]*?<GenderLabel/);
  assert.doesNotMatch(featured, /Découvrir/);
  assert.match(featured, /Icon name="chevron-right" size=\{24\}/);
  assert.doesNotMatch(icones, /arrow-forward/);
  assert.match(notFound, /<Button href=/);
  assert.doesNotMatch(discovery, /<button/);
});
test("la page d'erreur ne prétend pas transmettre une erreur journalisée localement", () => {
  assert.match(errorBoundary, /console\.error/);
  assert.match(errorBoundary, /Vous pouvez réessayer ou revenir à l’accueil/);
  assert.doesNotMatch(errorBoundary, /problème a été signalé/);
});
test("la vitrine n'attribue aucune couleur selon l'index du prénom", () => {
  assert.match(featured, /names\.map\(\(name\)/);
  assert.doesNotMatch(featured, /featured-\$\{index/);
  assert.doesNotMatch(featured, /featured-\d/);
  assert.doesNotMatch(globalStyles, /\.featured-[123]\b/);
  assert.match(featured, /styles\.grid/);
  assert.match(featured, /styles\.card/);
  assert.match(featured, /styles\.letter/);
  assert.match(featuredStyles, /\.card\s*\{[^}]*min-height:\s*160px/s);
  assert.match(featuredStyles, /\.letter\s*\{[^}]*pointer-events:\s*none/s);
  assert.match(featuredStyles, /@media \(max-width: 599px\)/);
  assert.doesNotMatch(globalStyles, /\.featured-(?:grid|card|letter|bottom|name|action)\b/);
});
const searchBar = await readFile(new URL("../components/material3/SearchBar.tsx", import.meta.url), "utf8");
const searchBarStyles = await readFile(new URL("../components/material3/SearchBar.module.css", import.meta.url), "utf8");
const catalogue = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
const favorites = await readFile(new URL("../components/features/favorites/FavoritesList.tsx", import.meta.url), "utf8");
test("SearchBar applique le champ replié AndroidX et reste accessible dans les trois parcours", () => {
  assert.match(searchBar, /export function SearchBar\(/);
  assert.match(searchBar, /<label[^>]+htmlFor=\{id\}/);
  assert.match(searchBar, /type="search"/);
  assert.match(searchBar, /autoCapitalize="none"/);
  assert.match(searchBar, /autoCorrect="off"/);
  assert.match(searchBar, /spellCheck=\{false\}/);
  assert.match(searchBar, /enterKeyHint="search"/);
  assert.match(searchBar, /<IconButton/);
  assert.match(searchBar, /label=\{\`Effacer/);
  assert.match(searchBar, /const input = inputRef\.current/);
  assert.match(searchBar, /if \(input === null\) throw new Error\(/);
  assert.match(searchBar, /input\.focus\(\)/);
  assert.doesNotMatch(searchBar, /inputRef\.current\?\./);
  assert.match(searchBarStyles, /height: 56px/);
  assert.match(searchBarStyles, /corner-full/);
  assert.match(searchBarStyles, /surface-container-high/);
  assert.match(searchBarStyles, /body-large-(?:font|size|weight|line-height|tracking)/);
  assert.match(searchBarStyles, /leadingIcon/);
  assert.match(searchBarStyles, /\.container \.clearButton/);
  assert.doesNotMatch(searchBarStyles, /:has\(input:focus-visible\)/);
  assert.doesNotMatch(searchBarStyles, /md-sys-color-secondary/);
  assert.match(searchBarStyles, /\.container input\s*\{[^}]*outline: 0/s);
  assert.match(globalStyles, /input:not\(\[type="search"\]\):focus-visible/);
  assert.match(catalogue, /<SearchBar/);
  assert.match(comparator, /<SearchBar/);
  assert.match(favorites, /<SearchBar/);
  assert.doesNotMatch(globalStyles, /\.search-field\s*\{/);
  assert.doesNotMatch(comparatorStyles, /\.compareSearch input\s*\{/);
});
const comparisonSelection = await readFile(new URL("../components/features/comparison/ComparisonSelection.tsx", import.meta.url), "utf8");
const comparisonSelectionStyles = await readFile(new URL("../components/features/comparison/ComparisonSelection.module.css", import.meta.url), "utf8");
const comparatorSelection = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
test("la sélection du comparateur utilise InputChip et les composants Material 3", () => {
  assert.match(comparisonSelection, /export function ComparisonSelection\(/);
  assert.match(comparisonSelection, /<InputChip/);
  assert.match(comparisonSelection, /onRemove=/);
  assert.match(comparisonSelectionStyles, /list-style: none/);
  assert.match(comparatorSelection, /<ComparisonSelection/);
});
const inputChip = await readFile(new URL("../components/material3/InputChip.tsx", import.meta.url), "utf8");
const filterChip = await readFile(new URL("../components/material3/FilterChip.tsx", import.meta.url), "utf8");
const searchFilters = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
test("InputChip fournit le retrait individuel de la sélection avec la géométrie AndroidX", () => {
  assert.match(inputChip, /export function InputChip\(/);
  assert.match(inputChip, /aria-label=/);
  assert.match(inputChip, /data-selected=\{selected\}/);
  assert.match(inputChipStyles, /min-height: 48px/);
  assert.match(inputChipStyles, /inset: 8px 0/);
  assert.match(inputChipStyles, /outline-variant/);
  assert.match(inputChipStyles, /secondary-container/);
  assert.doesNotMatch(inputChipStyles, /pressed-state-layer-opacity/);
});
test("FilterChip suit la géométrie et les états AndroidX", () => {
  assert.match(filterChip, /export function FilterChip\(/);
  assert.match(filterChip, /aria-pressed=\{selected\}/);
  assert.match(filterChip, /selected && <Icon name="check"/);
  assert.match(filterChipStyles, /secondary-container/);
  assert.match(filterChipStyles, /:focus-visible/);
  assert.match(filterChipStyles, /border-color var\(--md-sys-motion-duration-short3\)/);
  assert.doesNotMatch(filterChipStyles, /pressed-state-layer-opacity/);
  assert.doesNotMatch(filterChipStyles, /\.chip:active/);
  const hoverMedia = filterChipStyles.indexOf("@media (hover: hover) and (pointer: fine)");
  const hoverRule = filterChipStyles.indexOf(".chip:hover");
  assert.ok(hoverMedia >= 0 && hoverRule > hoverMedia);
  assert.match(searchFilters, /<FilterChip/);
  assert.doesNotMatch(globalStyles, /filter-chip|filter-letter|Expressive/);
});
test("les filtres de genre des favoris affichent les libellés complets et le tri reste natif", () => {
  assert.match(favorites, /<FilterChip[\s\S]*?label=\{genre\}/);
  assert.doesNotMatch(favorites, /GenderIcon|iconOnly|leadingIcon/);
  assert.match(favorites, /<FilterChip label="Tous"/);
  assert.match(favorites, /<label htmlFor="tri-favoris">/);
  assert.match(favorites, /<select id="tri-favoris"/);
  assert.match(favoritesStyles, /\.selectField select\s*\{[^}]*surface-container-low/s);
  assert.doesNotMatch(favoritesStyles, /\.selectField select:focus-visible/);
  assert.match(globalStyles, /select:focus-visible/);
});
const adminActions = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const favoriteActions = await readFile(new URL("../components/features/favorites/FavoritesList.tsx", import.meta.url), "utf8");
const comparatorActions = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
const adminStyles = await readFile(new URL("../app/admin/admin.module.css", import.meta.url), "utf8");
test("l’administration et les parcours visiteurs utilisent Button et Snackbar", () => {
  assert.match(adminActions, /import \{ Button \} from "@\/components\/material3\/Button"/);
  assert.match(adminActions, /<Button/);
  assert.match(adminActions, /<Snackbar severity=/);
  assert.match(favoriteActions, /<Button/);
  assert.match(favoriteActions, /<Snackbar severity=/);
  assert.match(comparatorActions, /<Button/);
  assert.doesNotMatch(adminActions, /button-dark|styles\.secondary/);
  assert.doesNotMatch(favoriteActions, /button-dark/);
  assert.doesNotMatch(comparatorActions, /button-dark/);
  assert.doesNotMatch(globalStyles, /\.button\s*\{|\.button-dark/);
  assert.doesNotMatch(adminStyles, /\.secondary\s*\{/);
});
const navigationBar = await readFile(new URL("../components/material3/NavigationBar.tsx", import.meta.url), "utf8");
const navigationRail = await readFile(new URL("../components/material3/NavigationRail.tsx", import.meta.url), "utf8");
const navigation = await readFile(new URL("../components/material3/NavigationDestinations.tsx", import.meta.url), "utf8");
const materialTheme = await readFile(new URL("../lib/material-theme.ts", import.meta.url), "utf8");
test("la navigation reprend les modèles Material 3 compacts et rail sans tiroir propriétaire", () => {
  assert.match(navigationBar, /className="navigation-bar"/);
  assert.match(navigationRail, /className="navigation-rail"/);
  assert.match(navigation, /aria-current=\{active \? "page" : undefined\}/);
  assert.doesNotMatch(navigation, /navigation-rail-toggle|is-expanded|useState/);
  assert.match(globalStyles, /width: 80px;/);
  assert.match(globalStyles, /@media \(max-width: 599px\)/);
  assert.match(globalStyles, /@media \(min-width: 600px\)/);
  assert.match(globalStyles, /safe-area-inset-bottom/);
  assert.doesNotMatch(globalStyles, /navigation-rail\.is-expanded|navigation-rail-toggle/);
});
test("Fidelity et Rainbow sont calculés depuis la source Google Blue retenue", () => {
  assert.match(materialTheme, /argbFromHex\("#0B57D0"\)/);
  assert.match(materialTheme, /Variant\.FIDELITY/);
  assert.match(materialTheme, /Variant\.RAINBOW/);
  assert.match(materialTheme, /specVersion: "2021"/);
  assert.match(materialTheme, /--md-sys-color-/);
  assert.match(materialTokens, /--md-sys-motion-easing-emphasized-decelerate/);
  assert.match(globalStyles, /prefers-reduced-motion: reduce/);
});
test("Rainbow ne colore plus les titres ou les surfaces générales", () => {
  const profil = globalStyles.slice(globalStyles.lastIndexOf(".profile-hero h1 span {"));
  const surfaceSymbolique = globalStyles.slice(globalStyles.lastIndexOf(".symbolic-card {"));
  assert.doesNotMatch(globalStyles, /\.hero::after\s*\{/);
  assert.doesNotMatch(globalStyles, /var\(--rainbow\)|color-rainbow-text/);
  assert.match(globalStyles, /h1 em,\s*h2 em\s*\{[^}]*color:\s*inherit/s);
  assert.match(globalStyles, /h1 em,\s*h2 em\s*\{[^}]*font-style:\s*normal/s);
  assert.match(globalStyles, /h1 em,\s*h2 em\s*\{[^}]*font-weight:\s*inherit/s);
  assert.doesNotMatch(globalStyles, /h1 em,\s*h2 em\s*\{[^}]*color:\s*var\(--md-sys-color-primary\)/s);
  assert.doesNotMatch(profil.slice(0, profil.indexOf("\n}")), /color-rainbow/);
  assert.match(surfaceSymbolique, /var\(--namesia-color-category-container/);
  assert.match(surfaceSymbolique, /surface-container-low/);
});
test("les cartes évitent les effets décoratifs et les boutons utilisent les couches d’état Material", async () => {
  assert.match(styles, /\.button::after/);
  assert.match(styles, /--md-sys-state-hover-state-layer-opacity/);
  assert.match(styles, /--md-sys-state-focus-state-layer-opacity/);
  assert.doesNotMatch(styles, /pressed-state-layer-opacity/);
  const rippleStyles = await readFile(new URL("../components/material3/Ripple.module.css", import.meta.url), "utf8");
  assert.match(rippleStyles, /var\(--md-sys-state-pressed-state-layer-opacity\)/);
  assert.doesNotMatch(styles, /filter:\s*brightness/);
  assert.doesNotMatch(globalStyles, /\.name-card:hover|\.featured-card:hover/);
  assert.doesNotMatch(globalStyles, /button:active[^}]*scale\(/);
});
const adminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
const adminFormStyles = await readFile(new URL("../app/admin/admin.module.css", import.meta.url), "utf8");
const partage = await readFile(new URL("../components/features/sharing/ShareLink.tsx", import.meta.url), "utf8");
test("les quatre destinations de navigation utilisent les SVG Material Symbols adaptés", () => {
  assert.match(icones, /viewBox="0 -960 960 960"/);
  assert.match(icones, /fill="currentColor"/);
  assert.doesNotMatch(icones, /search-filled|compare-arrows-filled/);
  assert.match(navigation, /icon: "home", activeIcon: "home-filled"/);
  assert.match(navigation, /icon: "search", activePaths: \["\/tendances"\] \}/);
  assert.match(navigation, /icon: "compare-arrows" \}/);
  assert.match(navigation, /icon: "favorite", activeIcon: "favorite-filled"/);
  assert.match(navigation, /const icon = active && "activeIcon" in destination/);
  assert.match(navigation, /name=\{icon\}/);
});
test("la flèche de découverte utilise le glyphe Material Symbols Rounded officiel", () => {
  assert.match(featured, /Icon name="chevron-right" size=\{24\}/);
  assert.match(featured, /<span className=\{styles\.action\} aria-hidden="true">/);
  assert.doesNotMatch(featured, /<IconButton/);
  for (const cardSource of [relatedNames, nameSearch, favoritesList]) {
    assert.match(cardSource, /className="card-arrow" aria-hidden="true"><Icon name="chevron-right" size=\{24\} \/>/);
    assert.doesNotMatch(cardSource, /className="card-arrow"[^>]*><Icon name="arrow-up-right"/);
  }
  assert.match(globalStyles, /\.card-arrow \{[\s\S]*?width: 24px;[\s\S]*?height: 24px;[\s\S]*?color: var\(--md-sys-color-on-surface-variant\);/);
  assert.doesNotMatch(globalStyles.slice(globalStyles.indexOf(".card-arrow {"), globalStyles.indexOf(".card-arrow .material-icon {")), /background:|border-radius:/);
  assert.match(icones, /"chevron-right": "M504-480 348-636/);
  assert.match(icones, /viewBox="0 -960 960 960"/);
  assert.doesNotMatch(icones, /viewBox=\{name === "chevron-right"/);
  assert.match(iconNotice, /google\/material-design-icons\/blob\/10ecc14790612ca8fd164e3f4ffe9c16fc50d5b7\/symbols\/web\/chevron_right\/materialsymbolsrounded\/chevron_right_24px\.svg/);
  assert.match(iconNotice, /Apache License 2\.0/);
});
test("les formulaires administratifs délèguent leurs surfaces à Card et conservent les contrôles Fidelity", () => {
  assert.match(adminFormStyles, /\.accessCard\s*\{[^}]*padding: var\(--admin-panel-padding\);/s);
  assert.match(adminFormStyles, /\.publish\s*\{[^}]*padding: 20px;/s);
  assert.match(adminFormStyles, /\.preview\s*\{[^}]*padding: 20px;/s);
  assert.doesNotMatch(adminFormStyles, /\.(?:accessCard|publish|preview)\s*\{[^}]*border:|\.(?:accessCard|publish|preview)\s*\{[^}]*background:|\.(?:accessCard|publish|preview)\s*\{[^}]*border-radius:/s);
  assert.doesNotMatch(adminFormStyles, /\.notice\s*\{[^}]*background:|\.notice\s*\{[^}]*border-radius:/s);
  assert.match(adminFormStyles, /outline-variant/);
  assert.match(adminFormStyles, /min-height: 56px/);
  assert.match(adminFormStyles, /:focus-visible/);
  assert.match(adminFormStyles, /::file-selector-button/);
  assert.doesNotMatch(adminFormStyles, /var\(--color-(?:border|surface|text|accent)/);
  assert.match(adminClient, /htmlFor="fiche-fichier"/);
  assert.match(adminClient, /id="fiche-fichier"/);
});
test("le partage réutilise le bouton commun et ne garde pas un style concurrent", () => {
  assert.match(partage, /import \{ Button \} from "@\/components\/material3\/Button"/);
  assert.match(partage, /<Button variant="tonal"/);
  assert.doesNotMatch(partage, /share-button/);
  assert.doesNotMatch(globalStyles, /\.share-button\s*\{/);
});
test("la navigation applique les couches d’état et les springs AndroidX", () => {
  const navigationStyles = globalStyles.slice(
    globalStyles.indexOf(".navigation-item {"),
    globalStyles.indexOf(".navigation-rail .navigation-items")
  );
  assert.match(navigationStyles, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(navigationStyles, /navigation-item:hover \.navigation-item-indicator::after\s*\{[^}]*on-surface\) var\(--md-sys-state-hover-state-layer-opacity\), transparent/s);
  assert.match(navigationStyles, /navigation-item:focus-visible \.navigation-item-indicator::after\s*\{[^}]*on-surface\) var\(--md-sys-state-focus-state-layer-opacity\), transparent/s);
  assert.match(navigationStyles, /navigation-item-indicator > \.m3-ripple-layer\s*\{[^}]*color: var\(--md-sys-color-on-surface\)/s);
  assert.doesNotMatch(navigationStyles, /navigation-item\.is-active:(?:hover|focus-visible)/);
  assert.doesNotMatch(navigationStyles, /pressed-state-layer-opacity/);
  assert.match(navigation, /useRipple/);
  assert.doesNotMatch(navigationStyles, /\.navigation-item:hover[^}]*surface-container-high/);
  assert.match(navigationStyles, /\.navigation-item-indicator::before/);
  assert.match(navigationStyles, /\.navigation-item-indicator::after/);
  assert.match(navigation, /useMotionSpring\(active \? 1 : 0, motionSpecs\.fastSpatial\)/);
  assert.match(navigation, /useMotionSpring\(active \? 1 : 0, motionSpecs\.defaultEffects\)/);
  assert.match(navigation, /--navigation-indicator-progress/);
  assert.match(navigationStyles, /--navigation-color-progress: 0%/);
  assert.match(navigationStyles, /scaleX\(var\(--navigation-indicator-progress\)\)/);
  assert.match(navigationStyles, /color-mix\(in srgb, var\(--md-sys-color-on-surface-variant\) calc\(100% - var\(--navigation-color-progress\)\)/);
  assert.doesNotMatch(navigationStyles, /137ms linear|166ms linear/);
  assert.doesNotMatch(navigationStyles, /transition:\s*(?:color|width|opacity)/);
  assert.match(navigationStyles, /width: var\(--navigation-indicator-active-width\)/);
  assert.match(navigationStyles, /corner-full/);
  assert.match(navigationStyles, /z-index: 2/);
  assert.match(navigationStyles, /z-index: 3/);
  assert.doesNotMatch(navigationStyles, /transition:[^;]*(?:180|250)ms/);
});
test("la typographie suit une échelle Material 3 unique sans surcharges responsives concurrentes", () => {
  const typeScale = [
    ["display-large", 57, 64, 400, -0.25],
    ["display-medium", 45, 52, 400, 0],
    ["display-small", 36, 44, 400, 0],
    ["headline-large", 32, 40, 400, 0],
    ["headline-medium", 28, 36, 400, 0],
    ["headline-small", 24, 32, 400, 0],
    ["title-large", 22, 28, 400, 0],
    ["title-medium", 16, 24, 500, 0.15],
    ["title-small", 14, 20, 500, 0.1],
    ["body-large", 16, 24, 400, 0.5],
    ["body-medium", 14, 20, 400, 0.25],
    ["body-small", 12, 16, 400, 0.4],
    ["label-large", 14, 20, 500, 0.1],
    ["label-medium", 12, 16, 500, 0.5],
    ["label-small", 11, 16, 500, 0.5]
  ];
  for (const [role, size, lineHeight, weight, tracking] of typeScale) {
    const prefix = `--md-sys-typescale-${role}`;
    assert.match(materialTokens, new RegExp(`${prefix}-font: var\\(--font-roboto\\);`), role + " doit utiliser Roboto.");
    assert.match(materialTokens, new RegExp(`${prefix}-size: ${size}px;`), role + " : taille AndroidX incorrecte.");
    assert.match(materialTokens, new RegExp(`${prefix}-line-height: ${lineHeight}px;`), role + " : interligne AndroidX incorrect.");
    assert.match(materialTokens, new RegExp(`${prefix}-weight: ${weight};`), role + " : graisse AndroidX incorrecte.");
    const trackingValue = `${tracking}px`;
    assert.match(materialTokens, new RegExp(`${prefix}-tracking: ${trackingValue};`), role + " : tracking AndroidX incorrect.");
  }
  assert.match(globalStyles, /\.hero h1 \{[^}]*var\(--md-sys-typescale-display-small-size\)/s);
  assert.match(globalStyles, /\.profile-hero h1 \{[^}]*var\(--md-sys-typescale-headline-large-size\)/s);
  assert.match(globalStyles, /\.section-heading h2 \{[^}]*var\(--md-sys-typescale-headline-medium-size\)/s);
  assert.match(globalStyles, /\.profile-lead \{[^}]*var\(--md-sys-typescale-body-large-size\)/s);
  assert.doesNotMatch(globalStyles, /\.profile-lead \{[^}]*1\.125rem/);
  assert.equal((globalStyles.match(/\.hero h1\s*\{/g) ?? []).length, 1);
  assert.equal((globalStyles.match(/\.profile-hero h1\s*\{/g) ?? []).length, 1);
  assert.equal((globalStyles.match(/\.section-heading h2\s*\{/g) ?? []).length, 1);
  assert.doesNotMatch(globalStyles, /--font-serif|var\(--serif\)/);
  assert.match(materialTokens, /--md-sys-typescale-body-large-font: var\(--font-roboto\);/);
  assert.match(materialTokens, /--md-sys-typescale-headline-large-font: var\(--font-roboto\);/);
  assert.doesNotMatch(globalStyles, /Google Sans|--font-(?:sans|display):[^;]*(?:Arial|system-ui|sans-serif)/);
});
test("les cartes Rainbow utilisent la couleur de premier plan de leur propre catégorie", () => {
  const symbolicCard = globalStyles.slice(globalStyles.indexOf(".symbolic-card {"));
  assert.equal((globalStyles.match(/\.symbolic-card\s*\{/g) ?? []).length, 1);
  assert.match(symbolicCard, /var\(--namesia-color-category\)/);
  assert.match(symbolicCard, /var\(--namesia-color-category-container/);
  assert.match(globalStyles, /\.symbolic-card > span \{[^}]*font-size:\s*var\(--md-sys-typescale-label-small-size\)/s);
  assert.match(comparatorStyles, /\.compareAssociation span \{[^}]*font-size:\s*var\(--md-sys-typescale-label-small-size\)/s);
  assert.match(comparatorStyles, /var\(--namesia-color-category-on-container/);
  assert.doesNotMatch(globalStyles, /\.symbolic-card > span \{[^}]*on-tertiary-container/);
  assert.doesNotMatch(symbolicCard, /linear-gradient/);
});
test("les surfaces principales Material sont définies à leur emplacement canonique", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(globalStyles, /\.hero \{[^}]*surface-container-low/s);
  assert.doesNotMatch(globalStyles, /\.featured-card\s*\{[^}]*background:/s);
  assert.match(profilePage, /<header className="profile-hero">/);
  assert.doesNotMatch(profilePage, /<Card as="header"[^>]*profile-hero/);
  const elevatedCardStyles = await readFile(new URL("../components/material3/Card.module.css", import.meta.url), "utf8");
  assert.match(elevatedCardStyles, /\.elevated\s*\{[^}]*surface-container-low/s);
  assert.doesNotMatch(globalStyles, /\.profile-hero\s*\{[^}]*border:|\.profile-hero\s*\{[^}]*background:|\.profile-hero\s*\{[^}]*border-radius:/s);
  assert.match(globalStyles, /\.site-footer \{[^}]*surface-container/s);
  assert.doesNotMatch(globalStyles, /Couche Material 3 Fidelity/);
  assert.doesNotMatch(globalStyles, /radial-gradient\(ellipse at 88% 15%/);
  assert.doesNotMatch(globalStyles, /linear-gradient\(118deg/);
});
const rechercheActions = await readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8");
test("les actions de catalogue, favoris et comparaison utilisent le bouton commun", () => {
  for (const source of [rechercheActions, favorites, comparator]) {
    assert.doesNotMatch(source, /<button\b/);
    assert.match(source, /<Button\s+variant="text"/);
    assert.match(source, /className="filter-action"/);
  }
  assert.match(favorites, /<Button\s+variant="tonal"/);
  assert.doesNotMatch(globalStyles, /\.filter-reset|\.compare-/);
  assert.doesNotMatch(globalStyles, /\.copyButton\s*\{/);
  assert.match(globalStyles, /\.filter-action\s*\{[^}]*width: max-content/s);
});
test("les options de comparaison utilisent ListItem et les interactions AndroidX", () => {
  assert.match(comparator, /<ListItem[\s\S]*?as="label"[\s\S]*?interactive=\{!disabled\}[\s\S]*?disabled=\{disabled\}/);
  assert.match(comparator, /ripple=\{false\}/);
  assert.match(listItem, /useRipple/);
  assert.match(listItemStyles, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(listItemStyles, /\.interactive:hover/);
  assert.match(listItemStyles, /\.interactive:focus-within/);
  assert.doesNotMatch(comparatorStyles, /\.compareOption(?:Initial|Name)?\s*\{/);
  assert.match(checkbox, /ripple\?: boolean/);
});
test("les surfaces du catalogue et du comparateur ne dépendent plus de la couche Fidelity finale", () => {
  assert.match(nameSearch, /<Card as="div" variant="outlined" interactive=\{false\} className=\{styles\.filters\}>/);
  assert.match(nameSearchStyles, /\.filters \{[^}]*display: grid;[^}]*padding: 20px;/s);
  assert.doesNotMatch(globalStyles, /\.catalogue-filters/);
  assert.match(comparator, /<Card as="section" variant="outlined" interactive=\{false\} className=\{styles\.compareSelector\}/);
  assert.doesNotMatch(globalStyles, /\.compare-/);
  assert.match(nameSearch, /<Card as="div" variant="filled" interactive=\{false\} className="empty-results">/);
  assert.match(globalStyles, /\.empty-results\s*\{[^}]*padding: 24px;/s);
  assert.doesNotMatch(globalStyles, /\.empty-results\s*\{[^}]*border:|\.empty-results\s*\{[^}]*background:|\.empty-results\s*\{[^}]*border-radius:/s);
  assert.doesNotMatch(globalStyles, /\.name-card\s*\{[^}]*background:/s);
  assert.doesNotMatch(comparatorStyles, /\.compareOption(?:Initial|Name)?\s*\{/);
  assert.match(comparator, /<Card\s+as="div"\s+variant="outlined"\s+interactive=\{false\}\s+className=\{styles\.compareTableScroll\}/s);
  assert.match(comparator, /<Card as="div" variant="filled" interactive=\{false\} className=\{styles\.compareShare\}/);
  assert.doesNotMatch(globalStyles, /\.compare-/);
  assert.doesNotMatch(globalStyles, /\.profile-note\s*\{[^}]*surface-container/s);
  assert.doesNotMatch(globalStyles, /Couche Material 3 Fidelity/);
  assert.doesNotMatch(globalStyles, /linear-gradient\(135deg, var\(--color-surface/);
});
test("les cartes de contenu choisissent la variante M3 selon leur emphase", async () => {
  const trendPage = await readFile(new URL("../app/tendances/page.tsx", import.meta.url), "utf8");
  const popularityCard = await readFile(new URL("../components/features/popularity/NamePopularityCard.tsx", import.meta.url), "utf8");
  assert.match(trendPage, /variant="filled" interactive className=\{styles\.entry\}/);
  assert.match(trendPage, /variant="filled" interactive=\{false\} className=\{styles\.entry\}/);
  assert.match(popularityCard, /<Card as="section" variant="filled"/);
  assert.equal((favorites.match(/<Card as="section" variant="filled" interactive=\{false\} className=\{styles\.empty\}>/g) ?? []).length, 3);
  assert.equal((nameSearch.match(/<Card as="div" variant="filled" interactive=\{false\} className="empty-results">/g) ?? []).length, 2);
});
test("la fiche prénom applique Material 3 dans ses règles canoniques", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  const buttonStyles = await readFile(new URL("../components/material3/Button.module.css", import.meta.url), "utf8");
  assert.match(profilePage, /<Button href="#origine" variant="outlined">Origine<\/Button>/);
  assert.match(buttonStyles, /\.button\s*\{[^}]*display: inline-flex;[^}]*min-height: 48px/s);
  assert.doesNotMatch(globalStyles, /\.profile-toc a\s*\{/);
  assert.match(globalStyles, /a:focus-visible, button:focus-visible, input:not\(\[type="search"\]\):focus-visible, select:focus-visible, textarea:focus-visible, \[tabindex="0"\]:focus-visible\s*\{[^}]*outline: 3px solid var\(--md-sys-color-primary\)/s);
  assert.match(globalStyles, /\.profile-section\s*\{[^}]*scroll-margin-top: 88px/s);
  assert.match(globalStyles, /\.profile-copy\s*\{[^}]*color: var\(--md-sys-color-on-surface\)/s);
  assert.match(globalStyles, /\.profile-section \+ \.profile-section\s*\{[^}]*outline-variant/s);
  assert.doesNotMatch(globalStyles, /Couche Material 3 Fidelity/);
  assert.doesNotMatch(globalStyles, /linear-gradient\(125deg, var\(--md-sys-color-surface-container/);
});
test("Checkbox porte le contrat AndroidX dans le comparateur sans contrôle concurrent", () => {
  assert.match(checkbox, /export function Checkbox/);
  assert.match(checkbox, /type="checkbox"/);
  assert.match(checkbox, /checked: boolean/);
  assert.match(checkbox, /disabled: boolean/);
  assert.match(checkbox, /onChange: \(checked: boolean\) => void/);
  assert.match(checkbox, /ripple\?: boolean/);
  assert.match(checkboxStyles, /width: 48px/);
  assert.match(checkboxStyles, /height: 48px/);
  assert.match(checkboxStyles, /width: 18px/);
  assert.match(checkboxStyles, /height: 18px/);
  assert.match(checkboxStyles, /border-radius: 2px/);
  assert.match(checkboxStyles, /md-sys-color-primary/);
  assert.match(checkboxStyles, /md-sys-color-on-primary/);
  assert.match(checkboxStyles, /md-sys-color-on-surface-variant/);
  assert.match(checkboxStyles, /\.root::before/);
  assert.doesNotMatch(checkboxStyles, /\.root::after/);
  assert.match(checkboxStyles, /\.root:has\(\.input:focus-visible\)::before\s*\{[^}]*focus-state-layer-opacity/s);
  assert.doesNotMatch(checkboxStyles, /\.root::after/);
  assert.doesNotMatch(checkboxStyles, /\.root:has\(\.input:focus-visible\)::after/);
  assert.match(checkboxStyles, /\.root:has\(\.input:focus-visible\)::before/);
  assert.doesNotMatch(checkboxStyles, /pressed-state-layer-opacity/);
  assert.match(checkboxStyles, /transition: color var\(--md-sys-motion-duration-short3\)/);
  assert.match(checkboxStyles, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(checkboxStyles, /box-shadow/);
  assert.match(checkboxStyles, /focus-visible/);
  assert.match(comparatorActions, /<Checkbox/);
  assert.match(comparatorActions, /ripple=\{false\}/);
  assert.match(comparatorActions, /<ListItem/);
  assert.match(comparatorActions, /as="label"/);
  assert.match(comparatorActions, /ripple=\{false\}/);
  assert.doesNotMatch(comparatorActions, /useRipple/);
  assert.doesNotMatch(comparatorActions, /type="checkbox"/);
  assert.doesNotMatch(comparatorStyles, /\.compareOption(?:Initial|Name)?\s*\{/);
  assert.match(listItemStyles, /\.root\[data-disabled="true"\]/);
  assert.match(listItemStyles, /opacity: 0\.38/);
});
const card = await readFile(new URL("../components/material3/Card.tsx", import.meta.url), "utf8");
const cardStyles = await readFile(new URL("../components/material3/Card.module.css", import.meta.url), "utf8");
const textField = await readFile(new URL("../components/material3/TextField.tsx", import.meta.url), "utf8");
test("Card centralise les surfaces AndroidX et préserve l’élément HTML choisi", async () => {
  assert.match(card, /type StaticCardProps = CardBaseProps/);
  assert.match(card, /as: "div" \| "section" \| "header"/);
  assert.match(card, /href: string/);
  assert.match(card, /interactive: true/);
  assert.match(card, /as: Component/);
  assert.doesNotMatch(card, /as\?:|\?\?\s*["']div["']|interactive = false/);
  assert.match(cardStyles, /\.elevated\s*\{[^}]*surface-container-low/s);
  assert.match(cardStyles, /\.filled\s*\{[^}]*surface-container-highest/s);
  assert.match(cardStyles, /\.outlined\s*\{[^}]*outline-variant/s);
  assert.match(cardStyles, /\.interactive\.elevated:hover\s*\{[^}]*on-surface[^}]*hover-state-layer-opacity/s);
  for (const file of [
    "../components/features/catalog/RelatedNames.tsx",
    "../components/features/catalog/FeaturedNames.tsx",
    "../components/features/catalog/NameSearch.tsx",
    "../components/features/favorites/FavoritesList.tsx",
    "../app/tendances/page.tsx"
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /<Card\b[^>]*\bhref=/);
    assert.doesNotMatch(source, /Card as=\{Link\}/);
  }
  assert.match(card, /useRipple\(\["Enter"\], "div"\)/);
  assert.match(buttonStyles, /\.button > :global\(\.m3-ripple-layer\)[\s\S]*?inset: 4px 0/);
  assert.match(iconButtonStyles, /\.button > :global\(\.m3-ripple-layer\)[\s\S]*?inset: 4px/);
  assert.match(filterChipStyles, /\.chip > :global\(\.m3-ripple-layer\)[\s\S]*?inset: 8px 0/);
  assert.match(inputChipStyles, /\.chip > :global\(\.m3-ripple-layer\)[\s\S]*?inset: 8px 0/);
  assert.match(comparator, /function CompareOption/);
  assert.match(comparator, /<ListItem[\s\S]*?as="label"/);
  assert.match(listItem, /useRipple/);
  assert.match(comparator, /ripple=\{false\}/);
  assert.match(cardStyles, /\.interactive > :global\(\.m3-ripple-layer\)/);
  assert.doesNotMatch(cardStyles, /\.interactive\.(?:elevated|filled|outlined):active/);
  assert.doesNotMatch(cardStyles, /\.interactive\.(?:elevated|filled|outlined):active\s*\{[^}]*md-sys-color-primary/s);
  assert.doesNotMatch(cardStyles, /pressed-state-layer-opacity/);
  assert.doesNotMatch(checkboxStyles, /\.root:has\(\.input:active/);
  assert.match(checkboxStyles, /\.input:not\(:disabled\):hover \+ \.indicator\s*\{[^}]*border-color: var\(--md-sys-color-on-surface\)/s);
  assert.match(checkboxStyles, /\.input:not\(:disabled\):active \+ \.indicator/);
  assert.match(checkboxStyles, /\.root > :global\(\.m3-ripple-layer\)[\s\S]*?inset: 0[\s\S]*?overflow: visible/);
  assert.match(checkboxStyles, /\.root::before[\s\S]*?inset: 4px/);
  assert.match(checkboxStyles, /\.root:has\(\.input:hover:not\(:disabled\)\)::before\s*\{[^}]*hover-state-layer-opacity/s);
  assert.match(checkboxStyles, /\.input:focus-visible \+ \.indicator\s*\{[^}]*md-sys-color-on-surface/s);
});
test("ListItem couvre les lignes statiques et interactives AndroidX", () => {
  assert.match(listItem, /export function ListItem/);
  assert.match(listItem, /as\?: "div" \| "label"/);
  assert.match(listItem, /interactive\?: boolean/);
  assert.match(listItem, /if \(interactive && as !== "label"\)/);
  assert.match(listItem, /useRipple\(\["Space"\], "span", 0, 0, true, 20\)/);
  assert.match(listItemStyles, /\.interactive\s*\{/);
  assert.match(listItemStyles, /\.interactive:focus-within/);
  assert.match(comparator, /<ListItem[\s\S]*?as="label"[\s\S]*?interactive=\{!disabled\}[\s\S]*?trailingContent=/);
  assert.match(comparator, /<Card\s+as="div"\s+variant="outlined"\s+interactive=\{false\}\s+className=\{styles\.compareTableScroll\}/s);
  assert.match(comparator, /<Card as="div" variant="filled" interactive=\{false\} className=\{styles\.compareShare\} data-testid="compare-share-card">/);
  assert.match(comparator, /<ul className=\{styles\.compareAssociations\}>/);
  assert.doesNotMatch(comparator, /\?\?/);
  assert.doesNotMatch(comparatorStyles, /\.compareOption(?:Initial|Name)?\s*\{/);
  assert.doesNotMatch(comparatorStyles, /\.compareTableScroll\s*\{[^}]*border:|\.compareTableScroll\s*\{[^}]*background:|\.compareTableScroll\s*\{[^}]*border-radius:/s);
  assert.doesNotMatch(comparatorStyles, /\.compareAssociation\s*\{[^}]*background:|\.compareAssociation\s*\{[^}]*border-radius:/s);
  assert.match(listItem, /supportingContent\?: ReactNode/);
  assert.match(listItemStyles, /min-height: 72px/);
  assert.match(listItemStyles, /padding: 10px 16px/);
  assert.match(listItemStyles, /padding-block: 12px/);
  assert.match(listItemStyles, /md-sys-typescale-body-large-size/);
  assert.match(listItemStyles, /md-sys-typescale-body-medium-size/);
  assert.match(listItemStyles, /data-disabled="true"[\s\S]*?color: var\(--md-sys-color-on-surface\)[\s\S]*?opacity: 0\.38/);
  assert.match(adminClient, /@\/components\/material3\/ListItem/);
  assert.match(adminClient, /<ListItem[\s\S]*?trailingContent=\{<Switch/);
  assert.doesNotMatch(adminStyles, /\.settingRow\s*\{/);
  assert.equal((adminClient.match(/<Card as="section" variant="outlined" interactive=\{false\} className=\{styles\.accessCard\} data-testid="admin-panel">/g) ?? []).length, 2);
  assert.match(adminClient, /<Card as="div" variant="outlined" interactive=\{false\} className=\{styles\.publish\}>/);
  assert.match(adminClient, /<Card as="div" variant="filled" interactive=\{false\} className=\{styles\.preview\}>/);
  assert.doesNotMatch(adminStyles, /\.(?:accessCard|publish|preview)\s*\{[^}]*border:|(?:accessCard|publish|preview)\s*\{[^}]*background:|(?:accessCard|publish|preview)\s*\{[^}]*border-radius:/s);
});
test("TextField reprend l’anatomie et les états AndroidX sans style local concurrent", () => {
  assert.match(textField, /export function TextField/);
  assert.match(textField, /variant: TextFieldVariant/);
  assert.match(textField, /aria-describedby/);
  assert.match(textField, /aria-invalid/);
  assert.match(textFieldStyles, /min-height: 56px/);
  assert.match(textFieldStyles, /font-size: var\(--md-sys-typescale-body-small-size\)/);
  assert.match(textFieldStyles, /letter-spacing: var\(--md-sys-typescale-body-small-tracking\)/);
  assert.doesNotMatch(textFieldStyles, /md-sys-typescale-label-small-size/);
  assert.ok(textFieldStyles.includes('.field[data-variant="outlined"] {\n  padding-top: 8px;'));
  assert.ok(textFieldComponent.includes("data-variant={variant}"));
  assert.match(textFieldStyles, /placeholder-shown/);
  assert.match(textFieldStyles, /:focus-within/);
  assert.ok(textFieldStyles.includes(".outlined .control:focus + .label"));
  assert.ok(textFieldStyles.includes("left: 12px"));
  assert.ok(textFieldStyles.includes("padding: 0 4px"));
  assert.ok(textFieldStyles.includes("background: var(--md-sys-color-surface)"));
  assert.ok(textFieldStyles.includes('data-label-container-surface="surface-container-low"'));
  assert.ok(adminClient.includes('labelContainerSurface="surface-container-low"'));
  assert.ok(textFieldStyles.includes("background: transparent"));
  assert.ok(textFieldStyles.includes("border: var(--text-field-indicator-width) solid color-mix("));
  assert.ok(textFieldStyles.includes("border-bottom: var(--text-field-indicator-width) solid color-mix("));
  assert.ok(textFieldStyles.includes("--text-field-effects-progress"));
  assert.ok(textFieldStyles.includes("font-size: calc("));
  assert.ok(textFieldStyles.includes(".filled .control {"));
  assert.ok(textFieldStyles.includes("var(--md-sys-typescale-body-large-line-height) * (1 - var(--text-field-label-progress))"));
  assert.ok(textFieldStyles.includes("var(--md-sys-typescale-body-small-line-height) * var(--text-field-label-progress)"));
  assert.ok(textFieldStyles.includes("padding-bottom: calc(var(--text-field-label-top-padding) * var(--text-field-label-progress));"));
  assert.ok(textFieldStyles.includes("top: calc(50% * (1 - var(--text-field-label-progress)))"));
  assert.doesNotMatch(textFieldStyles, /transition:/);
  assert.ok(textFieldStyles.includes("transform: translateY(-50%)"));
  assert.match(textFieldComponent, /useMotionSpring\(labelMinimized \? 1 : 0, motionSpecs\.fastSpatial\)/);
  assert.match(textFieldComponent, /useMotionSpring\(activeFocus \? 1 : 0, motionSpecs\.fastSpatial\)/);
  assert.match(textFieldComponent, /useMotionSpring\(activeFocus \? 1 : 0, motionSpecs\.fastEffects\)/);
  assert.match(textFieldComponent, /onFocus: \(\) => setFocused\(true\)/);
  assert.match(textFieldComponent, /onBlur: \(\) => setFocused\(false\)/);
  assert.match(textFieldStyles, /md-sys-color-error/);
  assert.match(adminClient, /@\/components\/material3\/TextField/);
  assert.match(adminClient, /@\/components\/material3\/Snackbar/);
  assert.doesNotMatch(adminClient, /components\/ui\//);
});
const alertAdminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
test("AlertDialog reprend le contrat AndroidX et sécurise la publication publique", () => {
  assert.match(alertDialog, /dialog\.showModal\(\)/);
  assert.match(alertDialog, /dialog\.close\(\)/);
  assert.match(alertDialog, /onCancel=/);
  assert.match(alertDialog, /event\.target === event\.currentTarget/);
  assert.match(alertDialog, /aria-labelledby=\{title \?/);
  assert.match(alertDialog, /useId/);
  assert.doesNotMatch(alertDialog, /if \(!open\) return null/);
  assert.match(alertDialogStyles, /surface-container-high/);
  assert.match(alertDialogStyles, /corner-extra-large/);
  assert.match(alertDialogStyles, /--md-sys-color-scrim/);
  assert.match(alertAdminClient, /<AlertDialog/);
  assert.match(alertAdminClient, /setPublicationDialogOpen\(true\)/);
  assert.match(alertAdminClient, /Publier cette fiche \?/);
  assert.doesNotMatch(alertAdminClient, /onClick=\{publier\}/);
});
test("les flèches expriment la hiérarchie de navigation ou la sortie externe", async () => {
  const homePage = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const cataloguePage = await readFile(new URL("../app/prenoms/page.tsx", import.meta.url), "utf8");
  const trendsPage = await readFile(new URL("../app/tendances/page.tsx", import.meta.url), "utf8");
  assert.match(homePage, /href="\/tendances"[\s\S]*?<Icon name="chevron-right"/);
  assert.match(homePage, /href="\/prenoms"[\s\S]*?<Icon name="chevron-right"/);
  assert.match(cataloguePage, /href="\/tendances"[\s\S]*?<Icon name="chevron-right"/);
  assert.match(nameSearch, /Voir tous les résultats dans le catalogue <Icon name="chevron-right"/);
  assert.match(trendsPage, /target="_blank"[\s\S]*?<Icon name="arrow-outward"/);
  assert.doesNotMatch([homePage, cataloguePage, nameSearch, trendsPage, icones].join("\\n"), /arrow-up-right/);
  assert.match(icones, /"arrow-outward": "M640-624 284-268/);
  assert.match(iconNotice, /symbols\/web\/arrow_outward\/materialsymbolsrounded\/arrow_outward_24px\.svg/);
});
test("la fiche préserve sa largeur de lecture sur les fenêtres medium", () => {
  assert.match(globalStyles, /@media \(min-width: 600px\) and \(max-width: 839px\) \{[\s\S]*?\.profile-layout \{\s*grid-template-columns: minmax\(0, 1fr\);[\s\S]*?\.profile-aside \{\s*max-width: 460px;/);
});
test("les cartes symboliques occupent la largeur disponible sans colonne vide forcée", () => {
  assert.match(globalStyles, /\.symbolic-grid \{\s*display: grid;\s*grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 320px\), 1fr\)\);/);
});
test("les liens de la fiche utilisent les chevrons partagés pour avancer et revenir", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(profilePage, /Explorer tout le catalogue <Icon name="chevron-right"/);
  assert.match(profilePage, /<Button href=\{urlRetour\} variant="text">[\s\S]*?<Icon name="chevron-left" size=\{18\} \/>\s*\{texteRetour\}[\s\S]*?<\/Button>/);
  assert.doesNotMatch(profilePage, /[↗←]/);
  assert.match(icones, /"chevron-left": "m432-480 156 156/);
  assert.match(iconNotice, /symbols\/web\/chevron_left\/materialsymbolsrounded\/chevron_left_24px\.svg/);
});
test("les états vides des favoris composent FilledCard sans surface CSS parallèle", async () => {
  const favoritesPage = await readFile(new URL("../app/favoris/page.tsx", import.meta.url), "utf8");
  assert.equal((favorites.match(/<Card as="section" variant="filled" interactive=\{false\} className=\{styles\.empty\}>/g) ?? []).length, 3);
  assert.match(favoritesStyles, /\.empty \{[^}]*display: grid;[^}]*gap: 16px;[^}]*padding: 24px;/s);
  const emptyTitleStyles = favoritesStyles.match(/\.emptyTitle\s*\{([^}]*)\}/s)?.[1] ?? "";
  for (const property of [
    "font-family: var(--md-sys-typescale-title-large-font)",
    "font-size: var(--md-sys-typescale-title-large-size)",
    "font-weight: var(--md-sys-typescale-title-large-weight)",
    "letter-spacing: var(--md-sys-typescale-title-large-tracking)",
    "line-height: var(--md-sys-typescale-title-large-line-height)"
  ]) {
    assert.ok(emptyTitleStyles.includes(property), `Title Large M3 manquant : ${property}`);
  }
  assert.match(favoritesStyles, /max-width: 560px;[\s\S]*?margin-inline: auto;/);
  assert.match(favorites, /error \? "Vos favoris sont indisponibles" : unavailableCount > 0 \? "Aucun favori disponible"/);
  assert.doesNotMatch(favoritesStyles, /\.empty \{[^}]*border:|\.empty \{[^}]*background:|\.empty \{[^}]*border-radius:/s);
  assert.match(favoritesPage, /Retrouvez ici les prénoms que vous avez enregistrés\./);
  assert.match(favorites, /<Button type="button" variant="outlined" onClick=\{ouvrirImport\}>Importer une sauvegarde<\/Button>/);
  assert.match(favorites, /ref=\{inputImportRef\} className=\{styles\.fileInput\} type="file"/);
  assert.match(favorites, /if \(!input\) throw new Error\("Le sélecteur de sauvegarde est indisponible\."\)/);
  assert.doesNotMatch(favoritesStyles, /\.importButton/);
  assert.doesNotMatch(favoritesPage, /Votre sélection reste privée et vous suit sur vos appareils/);
});
test("les surfaces de fiche utilisent Card outlined et le glyphe info officiel", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(profilePage, /<Card as="div" variant="outlined" interactive=\{false\} className="profile-note">/);
  assert.match(profilePage, /<section className="profile-discovery" aria-labelledby="profile-discovery-title">/);
  assert.doesNotMatch(profilePage, /<Card[^>]*className="profile-discovery"/);
  assert.match(profilePage, /<Card as="div" variant="outlined" interactive=\{false\} className="symbolic-card"/);
  assert.doesNotMatch(profilePage, /className="profile-tag"/);
  assert.match(profilePage, /<Icon name="info" size=\{24\} \/>/);
  assert.doesNotMatch(profilePage, /✳/);
  assert.match(globalStyles, /\.profile-note-heading \{[^}]*display: flex;[^}]*align-items: center;[^}]*gap: 12px;/s);
  assert.doesNotMatch(globalStyles, /\.profile-note \{[^}]*border:|\.profile-note \{[^}]*background:|\.profile-note \{[^}]*border-radius:/s);
  assert.doesNotMatch(globalStyles, /\.profile-discovery \{[^}]*border:|\.profile-discovery \{[^}]*background:|\.profile-discovery \{[^}]*border-radius:/s);
});
test("les parcours Compte composent Card outlined et TextField outlined selon la recette Namesia", async () => {
  const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  const accountStyles = await readFile(new URL("../app/compte/account.module.css", import.meta.url), "utf8");
  assert.ok(accountClient.includes('import { Card } from "@/components/material3/Card"'));
  assert.ok(accountClient.includes('import { Snackbar } from "@/components/material3/Snackbar"'));
  assert.ok(accountClient.includes("<Snackbar severity={feedback.type}>"));
  assert.doesNotMatch(accountClient, /styles\.feedback/);
  assert.doesNotMatch(accountStyles, /\.feedback\s*\{/);
  assert.ok(accountClient.includes('<h1 className={styles.pageTitle}>Votre compte</h1>'));
  assert.ok(accountClient.includes('<Card as="section" variant="outlined" interactive={false}'));
  assert.ok(accountClient.includes("<h2>{pageTitle}</h2>"));
  assert.ok(accountClient.includes('variant="outlined"'));
  assert.ok(!accountClient.includes('variant="filled"'));
  assert.ok(accountClient.includes('className={styles.forgotAction}'));
  assert.ok(accountClient.includes('disabled>Créer un compte'));
  assert.ok(accountPage.includes("notFound()"));
  assert.ok(accountStyles.includes("width: min(100%, 400px)"));
  assert.ok(accountStyles.includes(".form button {\n  width: 100%;"));
  assert.ok(accountStyles.includes("@media (max-width: 560px)"));
  assert.ok(accountStyles.includes("width: 100%"));
  assert.doesNotMatch(accountStyles, /\.panel \{[^}]*border:|\.panel \{[^}]*background:|\.panel \{[^}]*border-radius:/s);
});
test("le comparateur hiérarchise la sélection avant les précautions éditoriales", async () => {
  const page = await readFile(new URL("../app/comparer/page.tsx", import.meta.url), "utf8");
  const comparator = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
  assert.match(page, /Comparez jusqu’à trois prénoms à partir des informations publiées dans leurs fiches\./);
  assert.doesNotMatch(page, /Les contenus sont générés par IA/);
  assert.match(comparator, /<Card as="section" variant="outlined" interactive=\{false\} className=\{styles\.compareSelector\}/);
  assert.match(comparator, /Les fiches sont générées par IA et peuvent comporter des erreurs/);
  assert.ok(comparator.indexOf("styles.compareSelector") < comparator.indexOf("Les fiches sont générées par IA"));
  assert.doesNotMatch(comparatorStyles, /\.compareSelector\s*\{[^}]*border:/s);
  assert.doesNotMatch(comparatorStyles, /\.compareSelector\s*\{[^}]*background:/s);
});
test("l’en-tête de fiche privilégie le prénom sans monogramme décoratif", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(profilePage, /profile-monogram|name\.initial/);
  assert.match(profilePage, /<header className="profile-hero">/);
  assert.doesNotMatch(comparator, /Lettre \{name\.initial\}/);
});
test("les composants interactifs partagent le ripple AndroidX épinglé", async () => {
  const [rippleHook, rippleStyles, card, button, iconButton, filterChip, inputChip, checkbox, navigation, listItemRipple] = await Promise.all([
    readFile(new URL("../components/material3/useRipple.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/Ripple.module.css", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/Card.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/Button.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/IconButton.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/FilterChip.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/InputChip.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/Checkbox.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/NavigationDestinations.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/material3/ListItem.tsx", import.meta.url), "utf8")
  ]);
  assert.match(rippleHook, /const width = bounds\.width - insetX \* 2/);
  assert.match(rippleHook, /const height = bounds\.height - insetY \* 2/);
  assert.match(rippleHook, /Math\.max\(width, height\) \* 0\.3/);
  assert.match(rippleHook, /Math\.hypot\(width, height\) \/ 2 \+ \(bounded \? 10 : 0\)/);
  assert.match(rippleHook, /radius === undefined/);
  assert.match(rippleHook, /const originX = bounded \? x : bounds\.width \/ 2/);
  assert.match(rippleHook, /const originY = bounded \? y : bounds\.height \/ 2/);
  assert.match(rippleHook, /data-released=\{ripple\.released \? "true" : "false"\}/);
  assert.match(rippleHook, /const finishExpansion = useCallback/);
  assert.match(rippleHook, /const finishRelease = useCallback/);
  assert.match(rippleHook, /event\.target !== event\.currentTarget/);
  const startRippleBody = rippleHook.slice(rippleHook.indexOf("const startRipple"), rippleHook.indexOf("const releaseRipple"));
  assert.match(startRippleBody, /current\.map/);
  assert.match(startRippleBody, /released: true/);
  assert.match(startRippleBody, /phase: ripple\.phase === "expanded" \? "releasing" : ripple\.phase/);
  assert.doesNotMatch(rippleHook, /!event\.isPrimary/);
  assert.match(rippleHook, /className=\{styles\.circle\}[\s\S]*onAnimationEnd=[\s\S]*className=\{styles\.fill\}[\s\S]*onAnimationEnd=/);
  assert.match(rippleStyles, /ripple-center 225ms linear/);
  assert.match(rippleStyles, /ripple-radius 225ms cubic-bezier\(0\.4, 0, 0\.2, 1\)/);
  assert.match(rippleStyles, /ripple-fade-in 75ms/);
  assert.match(rippleStyles, /ripple-fade 150ms/);
  assert.match(rippleStyles, /opacity: var\(--md-sys-state-pressed-state-layer-opacity\)/);
  assert.match(rippleStyles, /\.wave\[data-phase="expanding"\]\[data-released="true"\] \.fill/);
  assert.match(button, /"span", 0, 4/);
  assert.match(iconButton, /useRipple\(\["Enter", "Space"\], "span", 4, 4\)/);
  assert.match(filterChip, /useRipple\(\["Enter", "Space"\], "span", 0, 8\)/);
  assert.match(inputChip, /useRipple\(\["Enter", "Space"\], "span", 0, 8\)/);
  for (const component of [card, button, iconButton, filterChip, inputChip, checkbox, navigation, listItemRipple]) {
    assert.match(component, /useRipple/);
  }
  assert.match(card, /href: string/);
  assert.match(card, /interactive: true/);
  assert.match(card, /useRipple\(\["Enter"\], "div"\)/);
});
test("les cartes navigables et les liens externes conservent leur sémantique M3", async () => {
  const [trendPage, relatedNames, featuredNames, search, favorites, popularityCard, profilePage] = await Promise.all([
    readFile(new URL("../app/tendances/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/features/catalog/RelatedNames.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/features/catalog/FeaturedNames.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/features/catalog/NameSearch.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/features/favorites/FavoritesList.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/features/popularity/NamePopularityCard.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8")
  ]);
  for (const source of [trendPage, relatedNames, featuredNames, search, favorites]) {
    assert.match(source, /<Card\b[^>]*\bhref=/);
    assert.doesNotMatch(source, /Card as=\{Link\}/);
  }
  const inlineLinkRule = globalStyles.split(".inline-link {")[1].split("}")[0];
  assert.ok(inlineLinkRule.includes("color: var(--md-sys-color-primary);"));
  assert.ok(inlineLinkRule.includes("text-decoration: underline;"));
  assert.match(trendPage, /<a className="inline-link"/);
  assert.match(popularityCard, /<Link className="inline-link"/);
  assert.match(popularityCard, /<a className="inline-link"/);
  assert.match(popularityCard, /Icon name="arrow-outward"/);
  assert.match(profilePage, /<Link className="inline-link"/);
  assert.match(profilePage, /<Button href="#origine" variant="outlined"/);
  assert.doesNotMatch(profilePage, /<a href="#(?:origine|histoire|usages|symbolique)"/);
});
const materialCardSource = await readFile(new URL("../components/material3/Card.tsx", import.meta.url), "utf8");
const materialCardStyles = await readFile(new URL("../components/material3/Card.module.css", import.meta.url), "utf8");
test("Card clippe son contenu et restitue la couche de focus Material 3 sur les trois variantes", () => {
  assert.match(materialCardSource, /<Link/);
  assert.match(materialCardStyles, /\.card\s*\{[^}]*overflow:\s*hidden;/s);
  for (const variant of ["elevated", "filled", "outlined"]) {
    assert.match(materialCardStyles, new RegExp(`\\.interactive\\.${variant}:focus-visible\\s*\\{[^}]*focus-state-layer-opacity`, "s"));
  }
  assert.match(materialCardStyles, /prefers-reduced-motion: reduce/);
});
test("OutlinedCard conserve l’élévation effective nulle d’AndroidX au survol", () => {
  const outlinedHover = materialCardStyles.match(/\.interactive\.outlined:hover\s*\{([^}]*)\}/s)?.[1] ?? "";
  assert.match(outlinedHover, /background:/);
  assert.doesNotMatch(outlinedHover, /box-shadow:/);
});
const nextConfigSource = await readFile(new URL("../next.config.ts", import.meta.url), "utf8");
const checkboxFixturePage = await readFile(new URL("../app/test-fixtures/material3/checkbox/page.tsx", import.meta.url), "utf8");
const controlsFixturePage = await readFile(new URL("../app/test-fixtures/material3/controls/page.tsx", import.meta.url), "utf8");
const cardFixturePage = await readFile(new URL("../app/test-fixtures/material3/card/page.tsx", import.meta.url), "utf8");
const controlsFixtureComponent = await readFile(new URL("../app/test-fixtures/material3/controls/controls-fixture.tsx", import.meta.url), "utf8");
const cloudflareWorkflow = await readFile(new URL("../.github/workflows/cloudflare.yml", import.meta.url), "utf8");
test("les fixtures Checkbox, Card et controls sont publiques uniquement dans les builds de PR", async () => {
  assert.ok(nextConfigSource.includes('MATERIAL3_TEST_FIXTURES: process.env.MATERIAL3_TEST_FIXTURES === "true" ? "true" : "false"'));
  assert.ok(checkboxFixturePage.includes('if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();'));
  assert.ok(controlsFixturePage.includes('if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();'));
  assert.ok(cardFixturePage.includes('if (process.env.MATERIAL3_TEST_FIXTURES !== "true") notFound();'));
  assert.ok(controlsFixtureComponent.includes("<Switch"));
  assert.ok(controlsFixtureComponent.includes('labelledBy="notifications-label"'));
  assert.ok(controlsFixtureComponent.includes('describedBy="notifications-description"'));
  assert.ok(cloudflareWorkflow.includes("MATERIAL3_TEST_FIXTURES: ${{ github.event_name == 'pull_request' && 'true' || 'false' }}"));
  await assert.rejects(
    readFile(new URL("../app/__tests__/material3/checkbox/page.tsx", import.meta.url), "utf8"),
    { code: "ENOENT" }
  );
});
test("IconToggleButton suit l’API toggle AndroidX standard sans variante expressive", () => {
  assert.ok(iconToggleButton.includes("export function IconToggleButton"));
  assert.ok(iconToggleButton.includes("aria-pressed={checked}"));
  assert.ok(iconToggleButton.includes("onCheckedChange(!checked)"));
  assert.ok(iconToggleButton.includes('useRipple(["Enter", "Space"], "span", 4, 4)'));
  assert.ok(iconToggleButton.includes("styles.selected"));
  assert.ok(iconButtonStyles.includes(".selected {"));
  assert.ok(iconButtonStyles.includes("color: var(--md-sys-color-primary)"));
  assert.ok(iconToggleButton.includes("disabled={disabled}"));
});
test("la recherche utilise un libellé court qui tient sur les petits écrans", () => {
  assert.ok(nameSearch.includes('placeholder={compact ? "Rechercher" : "Rechercher un prénom"}'));
});
test("l’ajout de favori sans compte reste une action iconique et passe par une Snackbar", () => {
  assert.ok(favoriteButton.includes("<IconButton"));
  assert.ok(favoriteButton.includes("<IconToggleButton"));
  assert.ok(favoriteButton.includes("<Snackbar"));
  assert.ok(favoriteButton.includes("actionOnNewLine"));
  assert.ok(!favoriteButton.includes("Se connecter pour enregistrer"));
});
test("Switch reprend l'anatomie et les états du composant AndroidX Material 3", () => {
  assert.match(materialSwitch, /type="checkbox"/);
  assert.match(materialSwitch, /role="switch"/);
  assert.match(materialSwitch, /aria-labelledby=\{labelledBy\}/);
  assert.match(materialSwitch, /aria-describedby=\{describedBy\}/);
  assert.match(materialSwitchStyles, /:focus-visible/);
  assert.match(materialSwitch, /useRipple\(\["Space"\], "span", 0, 0, false, 20, thumbRef\)/);
  assert.match(materialSwitch, /motionSpecs\.fastSpatial/);
  assert.match(materialSwitch, /useMotionSpring/);
  assert.match(materialSwitch, /onKeyDown=\{disabled \? undefined : handleKeyDown\}/);
  assert.match(materialSwitch, /onKeyUp=\{disabled \? undefined : handleKeyUp\}/);
  assert.match(materialSwitch, /pressed \? 28/);
  assert.match(materialSwitch, /width: thumbSize, height: thumbSize/);
  assert.match(materialSwitchStyles, /width: 52px/);
  assert.match(materialSwitchStyles, /height: 32px/);
  assert.match(materialSwitchStyles, /\.root\.pressed/);
  assert.doesNotMatch(materialSwitchStyles, /transition:/);
  assert.match(materialSwitchStyles, /--md-sys-color-secondary/);
});
test("AlertDialog expose les slots AndroidX et s’appuie sur la modalité native du navigateur", () => {
  assert.match(alertDialog, /confirmButton: ReactNode/);
  assert.match(alertDialog, /dismissButton\?: ReactNode/);
  assert.match(alertDialog, /icon\?: ReactNode/);
  assert.match(alertDialog, /title\?: ReactNode/);
  assert.match(alertDialog, /text\?: ReactNode/);
  assert.match(alertDialog, /<dialog/);
  assert.match(alertDialog, /dialog\.showModal\(\)/);
  assert.match(alertDialog, /onCancel=/);
  assert.match(alertDialog, /event\.target === event\.currentTarget/);
  assert.match(alertDialog, /aria-labelledby=/);
  assert.match(alertDialog, /aria-describedby=/);
  assert.doesNotMatch(alertDialog, /aria-modal/);
  assert.match(alertDialogStyles, /width: fit-content/);
  assert.match(alertDialogStyles, /min\(280px, calc\(100vw - 32px\)\)/);
  assert.match(alertDialogStyles, /min\(560px, calc\(100vw - 32px\)\)/);
  assert.match(alertDialogStyles, /flex-direction: row-reverse/);
  assert.match(alertDialogStyles, /@media \(pointer: fine\)/);
  assert.ok(alertDialogStyles.includes("font-size: var(--namesia-comp-alert-dialog-precision-title-size)"));
  assert.ok(alertDialogStyles.includes("line-height: var(--namesia-comp-alert-dialog-precision-title-line-height)"));
});