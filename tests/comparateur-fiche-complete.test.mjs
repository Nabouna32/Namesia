import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../components/features/comparison/NameComparator.module.css", import.meta.url), "utf8");

test("chaque carte comparée donne accès à la fiche complète du prénom correspondant", () => {
  assert.match(source, /import \{ Button \} from "@\/components\/material3\/Button"/);
  assert.match(source, /import \{ creerUrlFicheDepuisComparateur \} from "@\/lib\/navigation-prenoms"/);
  assert.match(source, /href=\{creerUrlFicheDepuisComparateur\(name\.slug, selection\)\}/);\n  assert.match(source, /variant="text"/);
  assert.ok(source.includes("aria-label={\`Lire la fiche complète de \${name.name}\`}"));
  assert.match(source, /Voir la fiche complète/);
});

test("le lien vers la fiche conserve une cible tactile et les tokens Fidelity", () => {
  assert.ok(styles.includes(".compareProfileLink {"));
  assert.ok(styles.includes("min-height: 48px"));
  assert.ok(styles.includes("color: var(--md-sys-color-primary)"));
  assert.ok(styles.includes("text-decoration: underline"));
});
