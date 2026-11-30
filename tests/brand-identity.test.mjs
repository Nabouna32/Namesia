import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const logo = await readFile(new URL("../components/brand/NamesiaLogo.tsx", import.meta.url), "utf8");
const markPaths = await readFile(new URL("../components/brand/namesia-mark-paths.ts", import.meta.url), "utf8");
const topAppBar = await readFile(new URL("../components/material3/TopAppBar.tsx", import.meta.url), "utf8");
const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const foundations = await readFile(new URL("../docs/design/FOUNDATIONS.md", import.meta.url), "utf8");
const notFound = await readFile(new URL("../app/not-found.tsx", import.meta.url), "utf8");
const iconAny = await readFile(new URL("../app/icons/icon-any/route.tsx", import.meta.url), "utf8");
const iconMaskable = await readFile(new URL("../app/icons/icon-maskable/route.tsx", import.meta.url), "utf8");

test("le logo partagé expose les variantes full et icon avec les tokens Fidelity", () => {
  assert.match(logo, /variant\?: LogoVariant/);
  assert.match(logo, /"0 0 232 48"/);
  assert.match(logo, /"0 0 48 48"/);
  assert.match(logo, /namesiaMarkPaths\.full/);
  assert.match(logo, /namesiaMarkPaths\.icon/);
  assert.match(logo, /primary-container/);
  assert.match(logo, /on-primary-container/);
  assert.match(logo, /on-surface/);
  assert.match(logo, /fontWeight="500"/);
  assert.doesNotMatch(logo, /var\([^)]*,/);
  assert.match(markPaths, /M13 33V19\.5/);
  assert.match(markPaths, /M15 33V19\.5/);
});

test("les icônes PWA reprennent les compositions SVG de référence et les tokens Fidelity", () => {
  assert.match(iconAny, /viewBox="0 0 512 512"/);
  assert.match(iconAny, /x="32"[\s\S]*?width="448"[\s\S]*?rx="140"/);
  assert.match(iconAny, /M156 356V208C156 175 194 161 216 186L296 328C318 353 356 339 356 306V156/);
  assert.match(iconAny, /strokeWidth="38"/);
  assert.match(iconMaskable, /viewBox="0 0 512 512"/);
  assert.match(iconMaskable, /M180 332V220C180 195 209 184 226 203L286 310C303 329 332 318 332 293V180/);
  assert.match(iconMaskable, /strokeWidth="30"/);
  for (const source of [iconAny, iconMaskable]) {
    assert.match(source, /getMaterialThemeTokens\(false\)/);
    assert.match(source, /--md-sys-color-primary-container/);
    assert.match(source, /--md-sys-color-on-primary-container/);
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}/i);
  }
});

test("la barre supérieure et le pied de page n’utilisent plus l’identité temporaire", () => {
  assert.match(topAppBar, /NamesiaLogo/);
  assert.match(layout, /NamesiaLogo/);
  assert.match(notFound, /NamesiaLogo variant="icon" height=\{56\} className="not-found-logo"/);
  assert.match(styles, /\.not-found-logo\s*\{/);
  assert.match(notFound, /Cette page est/);
  assert.doesNotMatch(topAppBar, /brand-mark|>n\.<|>namesia</);
  assert.doesNotMatch(layout, /brand-mark|>n\.<|>namesia</);
  assert.doesNotMatch(styles, /\.brand-mark\s*\{/);
  assert.match(styles, /\.brand-logo\s*\{/);
});

test("les fondations documentent le N en ruban comme dessin de marque propriétaire", () => {
  assert.match(foundations, /N en ruban/);
  assert.match(foundations, /ne provient pas de Material Symbols/);
  assert.match(foundations, /getMaterialThemeTokens\(false\)/);
});
