import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const component = await readFile(new URL("../components/material3/TextField.tsx", import.meta.url), "utf8");
const styles = await readFile(new URL("../components/material3/TextField.module.css", import.meta.url), "utf8");
const admin = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");

test("le TextField applique un état structurel dédié aux champs multilignes", () => {
  assert.match(component, /multiline \? styles\.multiline : ""/);
  assert.match(component, /multiline\s*\? <textarea/);
  assert.match(component, /useMotionSpring\\(labelTarget, motionSpecs\\.fastSpatial\\)/);
});

test("le label multiline suit les positions de départ et de fin AndroidX", () => {
  assert.match(styles, /\.multiline \.label\s*\{\s*top:\s*calc\(8px \* \(1 - var\(--label-progress\)\)\);\s*transform:\s*translateY\(calc\(-50% \* var\(--label-progress\)\)\);/);
});

test("les couleurs et l'indicateur utilisent les progressions du schéma de mouvement", () => {
  assert.match(component, /useMotionSpring\(focusTarget, motionSpecs\.fastEffects\)/);
  assert.match(component, /useMotionSpring\(errorTarget, motionSpecs\.fastEffects\)/);
  assert.match(component, /useMotionSpring\(disabledTarget, motionSpecs\.fastEffects\)/);
  assert.match(component, /useMotionSpring\(focusTarget, motionSpecs\.fastSpatial\)/);
  assert.match(styles, /color-mix\(\s*in srgb,\s*var\(--md-sys-color-on-surface-variant\)/);
  assert.doesNotMatch(styles, /md-sys-motion-duration-short3/);
  assert.match(styles, /--disabled-progress/);
  assert.match(styles, /--supporting-color/);
});

test("l’éditeur JSON administrateur utilise la primitive TextField multiligne", () => {
  assert.match(admin, /<TextField[^>]*multiline rows=\{18\}/);
  assert.doesNotMatch(admin, /<textarea/);
});
