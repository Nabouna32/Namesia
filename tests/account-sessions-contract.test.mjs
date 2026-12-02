import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");

test("la déconnexion courante ne révoque pas les autres appareils", () => {
  assert.match(accountClient, /supabase\.auth\.signOut\(\{ scope: "local" \}\)/);
  assert.doesNotMatch(accountClient, /supabase\.auth\.signOut\(\s*\)/);
});

test("la révocation des autres sessions est explicite et conserve la session courante", () => {
  assert.match(accountClient, /supabase\.auth\.signOut\(\{ scope: "others" \}\)/);
  assert.match(accountClient, /Les autres sessions ont été déconnectées\. Cette session reste active\./);
  assert.match(accountClient, /Déconnecter les autres appareils/);
  assert.match(accountClient, /<AlertDialog[\s\S]*?Les jetons d’accès déjà émis peuvent rester valides jusqu’à leur expiration\./);
  assert.match(accountClient, /onDismissRequest=\{\(\) => setSessionsDialogOpen\(false\)\}/);
});
