import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";

async function readTypeScriptSources(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const sources = await Promise.all(entries.map(async (entry) => {
    const path = new URL(entry.isDirectory() ? entry.name + "/" : entry.name, directory);
    if (entry.isDirectory()) return readTypeScriptSources(path);
    if (/\.(ts|tsx)$/.test(entry.name)) return readFile(path, "utf8");
    return "";
  }));
  return sources.join("\n");
}

const applicationSource = (
  await Promise.all([
    readTypeScriptSources(new URL("../app/", import.meta.url)),
    readTypeScriptSources(new URL("../components/", import.meta.url)),
    readTypeScriptSources(new URL("../lib/", import.meta.url))
  ])
).join("\n");

test("les comptes Namesia utilisent une authentification e-mail et mot de passe", () => {
  assert.match(applicationSource, /signUp\(/);
  assert.match(applicationSource, /signInWithPassword\(/);
  assert.match(applicationSource, /resetPasswordForEmail\(/);
  assert.match(applicationSource, /updateUser\(/);
  assert.match(applicationSource, /flowType: "pkce"/);
  assert.match(applicationSource, /verifyOtp\(\{[\s\S]*token_hash: recoveryTokens\[0\],[\s\S]*type: "recovery"/);
  assert.match(applicationSource, /recoveryFragment\.getAll\("token_hash"\)/);
  assert.match(applicationSource, /history\.replaceState/);
  assert.match(applicationSource, /recoveryFragment\.has\("token_hash"\)/);
  assert.match(applicationSource, /recoveryUrl\.hash = ""/);
  assert.match(applicationSource, /recoveryTokens\.length !== 1/);
  assert.match(applicationSource, /recoveryTypes\[0\] !== "recovery"/);
  assert.match(applicationSource, /invalide, expiré ou déjà utilisé/);
  assert.doesNotMatch(applicationSource, /signInWithOtp/);
});

test("la récupération inter-appareils valide un jeton à usage unique et permet une nouvelle demande", async () => {
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  assert.match(accountClient, /supabase\.auth\.verifyOtp/);
  assert.match(accountClient, /token_hash: recoveryTokens\[0\]/);
  assert.match(accountClient, /type: "recovery"/);
  assert.match(accountClient, /window\.history\.replaceState/);
  assert.ok(accountClient.indexOf("window.history.replaceState") < accountClient.indexOf("supabase.auth.verifyOtp"));
  assert.match(accountClient, /setMode\("recovery"\)/);
  assert.match(accountClient, /setMode\("forgot"\)/);
  assert.match(accountClient, /Demander un nouveau lien/);
  assert.match(accountClient, /session && mode === "recovery" \? \(/);
  assert.match(accountClient, /account-recovery-password/);
  assert.match(accountClient, /account-recovery-confirm-password/);
  assert.match(accountClient, /Réinitialiser mon mot de passe/);
  const recoveryForm = accountClient.split('session && mode === "recovery" ? (')[1]?.split(') : session && mode !== "recovery"')[0];
  assert.ok(recoveryForm);
  assert.doesNotMatch(recoveryForm, /account-email|Se connecter/);
});

test("le changement d’adresse e-mail exige une réauthentification et une confirmation", async () => {
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  assert.match(accountClient, /async function changeEmail\(/);
  assert.match(accountClient, /normalizedEmail === session\.user\.email\.toLowerCase\(\)/);
  assert.match(accountClient, /signInWithPassword\(\{[\s\S]*email: session\.user\.email,[\s\S]*password: emailCurrentPassword/);
  assert.match(accountClient, /updateUser\([\s\S]*\{ email: normalizedEmail \}[\s\S]*emailRedirectTo:/);
  assert.match(accountClient, /votre adresse actuelle reste active jusque-là/);
  assert.match(accountClient, /account-email-current-password/);
  assert.match(accountClient, /account-new-email/);
  assert.match(accountClient, /disabled=\{busy \|\| exporting\}/);
});

test("l'administration réutilise le compte Namesia sans créer une connexion distincte", async () => {
  const adminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
  const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  const adminAuth = await readFile(new URL("../lib/admin-auth.ts", import.meta.url), "utf8");
  const sessionClient = await readFile(new URL("../lib/supabase/session.ts", import.meta.url), "utf8");
  const proxy = await readFile(new URL("../proxy.ts", import.meta.url), "utf8");
  assert.match(adminClient, /createSupabaseBrowserClient\(\)/);
  assert.match(adminClient, /\/compte\?redirect=%2Fadmin/);
  assert.doesNotMatch(adminClient, /signInWithOtp/);
  assert.doesNotMatch(adminClient, /Authorization/);
  assert.match(adminAuth, /createSupabaseSessionClient\(request\.method/);
  assert.match(adminAuth, /auth\.getUser\(\)/);
  assert.doesNotMatch(adminAuth, /Bearer/);
  assert.match(adminAuth, /Origine de requête non autorisée/);
  assert.match(adminAuth, /request\.headers\.get\("origin"\)/);
  assert.match(adminAuth, /new URL\(request\.url\)\.origin/);
  assert.match(sessionClient, /createServerClient/);
  assert.match(sessionClient, /getAll\(\)/);
  assert.match(sessionClient, /setAll\(cookiesToSet\)/);
  assert.match(sessionClient, /sameSite: "lax"/);
  assert.match(sessionClient, /secure: process\.env\.NODE_ENV === "production"/);
  assert.match(proxy, /NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview"/);
  assert.match(proxy, /supabase\.auth\.getUser\(\)/);
  assert.match(proxy, /Cache-Control/);
  assert.match(proxy, /\/api\/admin\/:path\*/);
  assert.doesNotMatch(accountPage, /NAMESIA_DEPLOYMENT_ENVIRONMENT|Preview/);
  assert.match(accountPage, /function getRedirectTo/);
  assert.match(accountPage, /const allowed = \["retour_vue"/);
  assert.match(accountPage, /new URLSearchParams\(query\)/);
  assert.match(accountPage, /parameters\.getAll\(key\)\.length !== 1/);
  assert.match(accountPage, /value === "\/admin" \|\| value === "\/admin\/community" \|\| value === "\/admin\/analytics" \|\| value === "\/favoris" \|\| value === "\/historique"/);
  assert.match(accountPage, /a-z0-9\]\+\(\?:-/);
  assert.match(accountClient, /router\.replace\(redirectTo\)/);
  assert.doesNotMatch(accountClient, /adresses de test autorisées|inscription publique|availabilityNotice/);
  assert.match(accountClient, /signupEnabled/);
  assert.match(accountClient, /disabled>Créer un compte/);
  assert.ok(accountClient.includes("error.status === 403"));
  assert.match(accountClient, /variant="outlined"/);
  assert.match(accountClient, /Consultez votre boîte e-mail pour confirmer votre compte/);
  assert.match(accountClient, /Si un compte correspond à cette adresse, un lien de récupération sera envoyé/);
  assert.match(accountClient, /Envoyer le lien de récupération/);
});


test("le compte affiche le raccourci d’administration uniquement après vérification du rôle", async () => {
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  const adminGuard = await readFile(new URL("../lib/admin-auth-core.ts", import.meta.url), "utf8");
  assert.match(accountClient, /verifyAdminAccess\(\(\) => supabase\.rpc\("is_namesia_admin"\)\)/);
  assert.match(accountClient, /setAdminAccess\(authorized \? "authorized" : "denied"\)/);
  assert.match(accountClient, /adminAccess === "authorized" && <Button href="\/admin" variant="outlined">Tableau de bord administrateur<\/Button>/);
  assert.match(accountClient, /Impossible de vérifier vos droits administrateur\. Le raccourci reste masqué\./);
  assert.match(adminGuard, /typeof data !== "boolean"/);
});


test("le contrôle des inscriptions est persistant et protégé côté serveur", async () => {
  const migration = await readFile(new URL("../supabase/migrations/20261130071356_public_signup_control.sql", import.meta.url), "utf8");
  const secureMigration = await readFile(new URL("../supabase/migrations/20261130072321_secure_signup_setting_updates.sql", import.meta.url), "utf8");
  const originMigration = await readFile(new URL("../supabase/migrations/20261130072507_restrict_admin_writes_to_production_origin.sql", import.meta.url), "utf8");
  const legacyOriginMigration = await readFile(new URL("../supabase/migrations/20261130073837_preserve_legacy_server_admin_origin.sql", import.meta.url), "utf8");
  const sessionClient = await readFile(new URL("../lib/supabase/session.ts", import.meta.url), "utf8");
  const accountPage = await readFile(new URL("../app/compte/page.tsx", import.meta.url), "utf8");
  const accountClient = await readFile(new URL("../app/compte/account-client.tsx", import.meta.url), "utf8");
  const settingsRoute = await readFile(new URL("../app/api/admin/settings/public-signup/route.ts", import.meta.url), "utf8");
  const adminClient = await readFile(new URL("../app/admin/admin-client.tsx", import.meta.url), "utf8");
  const adminPage = await readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8");
  const adminAuth = await readFile(new URL("../lib/admin-auth.ts", import.meta.url), "utf8");

  assert.match(migration, /public_signup_enabled boolean not null default true/);
  assert.match(migration, /create or replace function private\.before_user_created\(event jsonb\)/);
  assert.match(migration, /security invoker/);
  assert.match(migration, /v_signup_enabled is distinct from true/);
  assert.match(migration, /grant execute on function private\.before_user_created\(jsonb\) to supabase_auth_admin/);
  assert.ok(secureMigration.includes("revoke update on table public.namesia_settings from authenticated"));
  assert.ok(secureMigration.includes("current_setting('request.headers', true)"));
  assert.ok(secureMigration.includes("production_origin"));
  assert.ok(originMigration.includes("private.is_namesia_production_origin"));
  assert.ok(originMigration.includes("alter policy"));
  assert.ok(legacyOriginMigration.includes("request.headers"));
  assert.ok(legacyOriginMigration.includes("is null"));
  assert.ok(sessionClient.includes("Origin: origin"));
  assert.match(accountPage, /notFound\(\)/);
  assert.match(accountPage, /signupEnabled=\{settings\.public_signup_enabled\}/);
  assert.ok(accountPage.includes('export const dynamic = "force-dynamic";'));
  assert.match(accountClient, /disabled>Créer un compte/);
  assert.match(settingsRoute, /export async function PATCH/);
  assert.match(settingsRoute, /requireAdmin\(request\)/);
  assert.ok(settingsRoute.includes('rpc("update_namesia_signup_enabled"'));
  assert.ok(settingsRoute.includes("p_enabled: payload.publicSignupEnabled"));
  assert.match(adminClient, /<Switch checked=\{signupEnabled\}/);
  assert.match(adminClient, /readOnly \|\| signupLoading \|\| signupSaving/);
  assert.match(adminAuth, /NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview"/);
  assert.match(adminPage, /AdminClient readOnly=\{readOnly\}/);
  assert.doesNotMatch(adminPage, /Supabase|Preview|Attention/);
});
