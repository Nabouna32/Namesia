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
