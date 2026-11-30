import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = async (path) => readFile(new URL(path, import.meta.url), "utf8");
const genderLabel = await read("../components/features/names/GenderLabel.tsx");
const genderStyles = await read("../components/features/names/GenderLabel.module.css");
const catalogue = await read("../components/features/catalog/NameSearch.tsx");
const featured = await read("../components/features/catalog/FeaturedNames.tsx");
const related = await read("../components/features/catalog/RelatedNames.tsx");
const favorites = await read("../components/features/favorites/FavoritesList.tsx");
const discovery = await read("../components/features/discovery/RandomDiscovery.tsx");
const comparator = await read("../components/features/comparison/NameComparator.tsx");
const profile = await read("../app/prenoms/[slug]/page.tsx");

test("les quatre catégories de genre restent des libellés explicites dans toutes les vues", () => {
  assert.match(genderLabel, /gender: NameGender/);
  assert.match(genderLabel, /\{gender\}/);
  assert.match(genderStyles, /label-medium-(?:font|size|weight|line-height|tracking)/);
  for (const source of [catalogue, featured, related, favorites, discovery, comparator, profile]) {
    assert.match(source, /GenderLabel/);
    assert.doesNotMatch(source, /GenderIcon/);
  }
  assert.doesNotMatch(genderLabel, /<svg|role="img"|aria-label/);
});

test("les filtres de genre affichent leur libellé complet dans les FilterChip", () => {
  for (const source of [catalogue, favorites]) {
    assert.match(source, /<FilterChip[\s\S]*?label=\{genre\}/);
    assert.doesNotMatch(source, /iconOnly|leadingIcon/);
  }
});

test("les cartes de découverte ne portent pas d'actions de favori ou de comparaison", () => {
  for (const source of [catalogue, featured, related, favorites, discovery, comparator]) {
    assert.doesNotMatch(source, /<FavoriteButton/);
    assert.doesNotMatch(source, /<ComparisonToggle/);
    assert.doesNotMatch(source, /<ComparisonBar/);
  }
});
