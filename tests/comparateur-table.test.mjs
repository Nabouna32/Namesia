import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const component = await readFile(new URL("../components/features/comparison/NameComparator.tsx", import.meta.url), "utf8");
const globalStyles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const styles = await readFile(new URL("../components/features/comparison/NameComparator.module.css", import.meta.url), "utf8");

test("la comparaison aligne les prénoms en colonnes et les critères en lignes dans un tableau natif", () => {
  assert.match(component, /<table className=\{styles\.compareTable\}>/);
  assert.match(component, /<caption className="sr-only">/);
  assert.match(component, /<th scope="col"/);
  assert.match(component, /<th scope="row">Introduction<\/th>/);
  assert.match(component, /<th scope="row">Origine & signification<\/th>/);
  assert.match(component, /<th scope="row">Associations symboliques<\/th>/);
  assert.doesNotMatch(component, /className="compare-grid"/);
  assert.match(component, /<Card as="section" variant="outlined" interactive=\{false\} className=\{styles\.compareSelector\}/);
  assert.match(component, /<Card[\s\S]*?className=\{styles\.compareTableScroll\}[\s\S]*?data-testid="compare-table-card"[\s\S]*?<table className=\{styles\.compareTable\}>/);
});

test("le tableau reste consultable au clavier et horizontalement sur petit écran", () => {
  assert.match(component, /className=\{styles\.compareTableScroll\}[\s\S]*?tabIndex=\{0\}/);
  assert.match(styles, /\.compareTableScroll\s*\{[^}]*overflow-x:\s*auto/s);
  assert.match(styles, /\.compareTable tbody th\[scope="row"\]\s*\{[^}]*position:\s*sticky;[^}]*left:\s*0;/s);
  assert.match(styles, /\.compareTable\s*\{[^}]*min-width:\s*700px;/s);
  assert.ok(globalStyles.includes('[tabindex="0"]:focus-visible'));
  assert.ok(!styles.includes(".compareTableScroll:focus-visible"));
});
