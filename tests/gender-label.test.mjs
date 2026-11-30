import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const icon = await readFile(new URL("../components/material3/Icon.tsx", import.meta.url), "utf8");
const genderLabel = await readFile(new URL("../components/features/names/GenderLabel.tsx", import.meta.url), "utf8");
const genderStyles = await readFile(new URL("../components/features/names/GenderLabel.module.css", import.meta.url), "utf8");

test("les catégories de genre sont textuelles et ne détournent pas les symboles officiels", () => {
  assert.match(genderLabel, /gender: NameGender/);
  assert.match(genderLabel, /\{gender\}/);
  assert.match(genderStyles, /label-medium-size/);
  assert.doesNotMatch(icon, /gender-(female|male|mixed|unknown)/);
  assert.doesNotMatch(genderLabel, /<svg/);
});
