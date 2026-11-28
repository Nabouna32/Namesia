import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../components/features/comparison/NameComparator.module.css", import.meta.url), "utf8");
const buttonStyles = await readFile(new URL("../components/material3/Button.module.css", import.meta.url), "utf8");

test("chaque carte comparée donne accès à la fiche complète du prénom correspondant", () => {
  assert.match(source, /import \{ Button \} from "@\/components\/material3\/Button"/);
  assert.match(source, /import \{ creerUrlFicheDepuisComparateur \} from "@\/lib\/navigation-prenoms"/);
  assert.match(source, /href=\{creerUrlFicheDepuisComparateur\(name\.slug, selection\)\}/);
  assert.match(source, /variant="text"/);
  assert.ok(source.includes("aria-label={\`Lire la fiche complète de \${name.name}\`}"));
  assert.match(source, /Voir la fiche complète/);
});

test("le lien vers la fiche utilise le Button text avec sa cible tactile M3", () => {
  assert.ok(styles.includes(".compareProfileLink {"));
  assert.ok(styles.includes("margin-top: 12px"));
  assert.match(buttonStyles, /min-height:\\s*48px/);
  assert.match(source, /className=\{styles\.compareProfileLink\}[\s\S]*?variant="text"/);
});
