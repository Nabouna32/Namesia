import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const component = await readFile(new URL("../components/features/account/AccountContributions.tsx", import.meta.url), "utf8");
const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
const pagination = await readFile(new URL("../lib/personal-data-export.ts", import.meta.url), "utf8");

test("le compte présente les notes, commentaires et signalements du membre connecté", () => {
  assert.match(component, /rpc\("get_my_name_ratings"\)/);
  assert.match(component, /rpc\("get_my_name_comments"\)/);
  assert.match(component, /rpc\("get_my_name_comment_reports"\)/);
  assert.match(component, /readAllPersonalDataPages/);
  assert.match(component, /\.range\(start, end\)/);
  assert.match(component, /from\("names"\)[\s\S]*?readAllPersonalDataPages/);
  assert.match(component, /from\("names"\)\.select\("id, slug, display_name"\)/);
  assert.match(component, /commentStatusLabels/);
  assert.match(component, /reportStatusLabels/);
  assert.match(component, /href=\{\`\/prenoms\/\$\{rating\.name\.slug\}\`\}/);
  assert.match(component, /href=\{\`\/prenoms\/\$\{comment\.name\.slug\}\`\}/);
  assert.doesNotMatch(component, /from\("(name_ratings|name_comments|name_comment_reports)"\)/);
  assert.doesNotMatch(component, /user_id\s*:/);
  assert.match(accountClient, /<AccountContributions userId=\{session\.user\.id\} \/>/);
});

test("les erreurs de chargement des contributions sont visibles sans résultat de secours", () => {
  assert.match(component, /if \(ratingsResult\.error\) throw ratingsResult\.error/);
  assert.match(component, /if \(commentsResult\.error\) throw commentsResult\.error/);
  assert.match(component, /if \(reportsResult\.error\) throw reportsResult\.error/);
  assert.match(component, /setErrorMessage\("Vos contributions n'ont pas pu être chargées/);
});

test("les contributions personnelles sont chargées sans limite de lignes implicite", () => {
  assert.match(pagination, /count === undefined \|\| count === null/);
  assert.match(pagination, /offset \+ pageSize - 1/);
  assert.match(pagination, /offset >= total/);
  assert.match(accountClient, /readAllPersonalDataPages/);
  assert.match(accountClient, /\.range\(start, end\)/);
  assert.match(accountClient, /rpc\("get_my_name_ratings"/);
  assert.match(accountClient, /rpc\("get_my_name_comments"/);
  assert.match(accountClient, /rpc\("get_my_name_comment_reports"/);
});
