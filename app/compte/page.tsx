import type { Metadata } from "next";
import { AccountClient, type AccountMode } from "./account-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon compte",
  description: "Gérez votre compte Namesia.",
  robots: { index: false, follow: false }
};

type ParametreUrl = string | string[] | undefined;
type Props = {
  searchParams: Promise<{
    redirect?: ParametreUrl;
    mode?: ParametreUrl;
    confirmed?: ParametreUrl;
  }>;
};

function firstParam(value: ParametreUrl): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function getRedirectTo(value: string): string {
  if (value === "/admin" || value === "/favoris") return value;
  const separator = value.indexOf("?");
  const pathname = separator === -1 ? value : value.slice(0, separator);
  if (!/^\/prenoms\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(pathname)) return "/";
  if (separator === -1) return pathname;
  const query = value.slice(separator + 1);
  if (!query || query.includes("?") || query.includes("#")) return "/";
  const parameters = new URLSearchParams(query);
  const allowed = ["retour_vue", "retour_q", "retour_genre", "retour_lettre", "retour_tri", "retour_limite", "retour_prenoms"];
  for (const key of parameters.keys()) {
    if (!allowed.includes(key) || parameters.getAll(key).length !== 1) return "/";
  }
  const normalized = new URLSearchParams();
  for (const key of allowed) {
    const parameter = parameters.get(key);
    if (parameter !== null) normalized.set(key, parameter);
  }
  const search = normalized.toString();
  return search ? pathname + "?" + search : pathname;
}

function getInitialMode(value: string): AccountMode {
  if (value === "register" || value === "forgot" || value === "recovery") return value;
  return "login";
}

export default async function AccountPage({ searchParams }: Props) {
  const params = await searchParams;
  const redirectTo = getRedirectTo(firstParam(params.redirect));
  const initialMode = getInitialMode(firstParam(params.mode));

  return (
    <main id="contenu" tabIndex={-1} className="page-main">
      <div className="container">
        <span className="eyebrow">Espace personnel</span>
        <h1>Votre compte</h1>
        <p className="page-intro">Un compte Namesia reste facultatif : le catalogue et toutes les fiches publiques restent accessibles sans inscription.</p>
        {process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview" ? (
          <p className="page-intro">Les comptes créés depuis cette Preview sont enregistrés dans le projet Supabase de production.</p>
        ) : null}
        <AccountClient
          redirectTo={redirectTo}
          initialMode={initialMode}
          emailConfirmed={firstParam(params.confirmed) === "1"}
        />
      </div>
    </main>
  );
}
