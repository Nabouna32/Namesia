import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const rootOg = await readFile(new URL("../app/opengraph-image.tsx", import.meta.url), "utf8");
const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
const fontLoader = await readFile(new URL("../lib/polices-open-graph.ts", import.meta.url), "utf8");
const fontAsset = await readFile(new URL("../assets/fonts/Roboto-Regular.ttf.base64", import.meta.url), "utf8");
const icon = await readFile(new URL("../app/icon.tsx", import.meta.url), "utf8");
const appleIcon = await readFile(new URL("../app/apple-icon.tsx", import.meta.url), "utf8");
const iconAny = await readFile(new URL("../app/icons/icon-any/route.tsx", import.meta.url), "utf8");
const iconMaskable = await readFile(new URL("../app/icons/icon-maskable/route.tsx", import.meta.url), "utf8");
const manifest = await readFile(new URL("../app/manifest.ts", import.meta.url), "utf8");

test("l’aperçu Open Graph commun charge Roboto locale sans police de substitution", () => {
  assert.match(rootOg, /fontFamily: "Roboto"/);
  assert.match(rootOg, /fonts: await chargerPolicesOpenGraph\(\)/);
  assert.doesNotMatch(rootOg, /Georgia|Times New Roman|serif/);
  assert.match(fontLoader, /Roboto-Regular\.ttf\.base64/);
  assert.match(fontLoader, /Buffer\.from\(contenu, "base64"\)/);
  assert.match(fontLoader, /weight: 400/);
  assert.ok(fontAsset.trim().length > 200_000);
  assert.match(fontAsset, /^[A-Za-z0-9+/=\s]+$/);
});

test("le favicon reprend le monogramme Namesia sans dépendance au DOM", () => {
  assert.match(icon, /ImageResponse/);
  assert.match(icon, /namesiaMarkPaths\.icon/);
  assert.match(icon, /getMaterialThemeTokens\(false\)/);
  assert.match(icon, /primary-container/);
  assert.match(icon, /on-primary-container/);
  assert.doesNotMatch(icon, /<text|font-family|linear-gradient|#[0-9a-f]{3,8}\b/i);
});

test("les icônes iOS et PWA utilisent leurs compositions dédiées et les rôles Fidelity", () => {
  assert.match(appleIcon, /namesiaMarkPaths\\.icon/);
  assert.doesNotMatch(iconAny, /namesiaMarkPaths\\.icon/);
  assert.doesNotMatch(iconMaskable, /namesiaMarkPaths\\.icon/);
  for (const source of [appleIcon, iconAny, iconMaskable]) {
    assert.match(source, /getMaterialThemeTokens\\(false\\)/);
    assert.match(source, /primary-container/);
    assert.match(source, /on-primary-container/);
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\\b/i);
  }
  assert.match(appleIcon, /width: 180, height: 180/);
  assert.match(iconAny, /width: 512, height: 512/);
  assert.match(iconMaskable, /width: 512, height: 512/);
});
test("le manifeste référence les ressources PWA standard et maskable générées", () => {
  assert.match(manifest, /MetadataRoute\.Manifest/);
  assert.match(manifest, /getMaterialThemeTokens\(false\)/);
  assert.match(manifest, /src: "\/icons\/icon-any"/);
  assert.match(manifest, /src: "\/icons\/icon-maskable"/);
  assert.match(manifest, /purpose: "any"/);
  assert.match(manifest, /purpose: "maskable"/);
  assert.doesNotMatch(manifest, /#[0-9a-f]{3,8}\b/i);
});

test("les fiches héritent de l’aperçu statique sans surcharge d’image dynamique", () => {
  assert.match(profilePage, /card: "summary_large_image"/);
  assert.match(profilePage, /new URL\("\/opengraph-image", siteUrl\)/);
  assert.match(profilePage, /images: \[\{ url: imageUrl, width: 1200, height: 630/);
  assert.match(profilePage, /images: \[imageUrl\]/);
  assert.doesNotMatch(profilePage, /\/prenoms\/\$\{name\.slug\}\/opengraph-image/);
});
