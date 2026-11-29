import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const rootOg = await readFile(new URL("../app/opengraph-image.tsx", import.meta.url), "utf8");
const icon = await readFile(new URL("../app/icon.tsx", import.meta.url), "utf8");
const appleIcon = await readFile(new URL("../app/apple-icon.tsx", import.meta.url), "utf8");
const iconAny = await readFile(new URL("../app/icons/icon-any/route.tsx", import.meta.url), "utf8");
const iconMaskable = await readFile(new URL("../app/icons/icon-maskable/route.tsx", import.meta.url), "utf8");
const manifest = await readFile(new URL("../app/manifest.ts", import.meta.url), "utf8");

test("les rendus de marque raster utilisent les rôles générés Material 3 Fidelity", () => {
  for (const source of [rootOg, icon, appleIcon, iconAny, iconMaskable, manifest]) {
    assert.match(source, /getMaterialThemeTokens\(false\)/);
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b/i);
    assert.doesNotMatch(source, /linear-gradient\s*\(/i);
  }

  for (const source of [icon, appleIcon, iconAny, iconMaskable]) {
    assert.match(source, /primary-container/);
    assert.match(source, /on-primary-container/);
  }

  assert.match(rootOg, /--md-sys-color-background/);
  assert.match(rootOg, /--md-sys-color-primary/);
  assert.match(rootOg, /--md-sys-color-primary-container/);
  assert.match(rootOg, /--md-sys-color-surface-container-lowest/);
  assert.match(manifest, /--md-sys-color-background/);
  assert.match(manifest, /--md-sys-color-primary/);
});

test("la police Open Graph est incluse dans le système de fichiers virtuel du Worker", async () => {
  const wrangler = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  assert.equal(wrangler.find_additional_modules, true);
  assert.equal(wrangler.base_dir, ".");
  assert.equal(wrangler.preserve_file_names, true);
  assert.ok(wrangler.rules.some((rule) =>
    rule.type === "Text" && rule.globs.includes("assets/fonts/Roboto-Regular.ttf.base64") && rule.fallthrough === true
  ));
  await readFile(new URL("../assets/fonts/Roboto-Regular.ttf.base64", import.meta.url), "utf8");
});

test("les fiches héritent de l’image Open Graph statique commune", async () => {
  const profilePage = await readFile(new URL("../app/prenoms/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(profilePage, /new URL\("\/opengraph-image", siteUrl\)/);
  assert.match(profilePage, /images: \[\{ url: imageUrl, width: 1200, height: 630/);
  await assert.rejects(readFile(new URL("../app/prenoms/[slug]/opengraph-image.tsx", import.meta.url)));
});
