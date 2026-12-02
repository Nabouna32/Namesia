import {
  AuthorizationError,
  CimdFetchError,
  authorizationErrorRedirect,
  type ConsentDescription,
  type OAuthHelpers
} from "@cloudflare/workers-oauth-provider";
import { isAllowedGithubLogin } from "./core";

interface GitHubOAuthTokenResponse {
  access_token?: string;
  error?: string;
}

interface GitHubProfile {
  id: number;
  login: string;
}

interface UpstreamData {
  verifier: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => "&#" + character.charCodeAt(0) + ";");
}

function htmlPage(title: string, content: string, status = 200, headers?: Headers): Response {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "text/html; charset=utf-8");
  responseHeaders.set("Cache-Control", "no-store, private");
  responseHeaders.set("Referrer-Policy", "no-referrer");
  responseHeaders.set("X-Content-Type-Options", "nosniff");
  responseHeaders.set("X-Frame-Options", "DENY");
  responseHeaders.set(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
  );

  const document =
    "<!doctype html>\n" +
    '<html lang="fr"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="referrer" content="no-referrer">' +
    "<title>" + escapeHtml(title) + " · Namesia MCP</title>" +
    "<style>" +
    ":root{color-scheme:light dark;font-family:system-ui,sans-serif}" +
    "body{margin:0;padding:2rem 1rem;background:Canvas;color:CanvasText}" +
    "main{max-width:42rem;margin:0 auto;padding:2rem;border:1px solid color-mix(in srgb,CanvasText 18%,transparent);border-radius:1rem}" +
    "h1{margin-top:0;font-size:1.5rem}p,label{line-height:1.6}.muted{opacity:.75}" +
    ".warning{padding:1rem;border-inline-start:4px solid #d97706;background:color-mix(in srgb,#d97706 12%,transparent)}" +
    ".scopes{display:grid;gap:.75rem;margin:1.5rem 0}.actions{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1.5rem}" +
    "button{min-height:2.75rem;padding:.65rem 1rem;border:1px solid currentColor;border-radius:.6rem;font:inherit;cursor:pointer}" +
    'button[name="decision"][value="approve"]{background:#166534;border-color:#166534;color:white}' +
    "</style></head><body><main>" + content + "</main></body></html>";

  return new Response(document, { status, headers: responseHeaders });
}

function consentPage(details: ConsentDescription, handle: string): string {
  const clientName = escapeHtml(details.clientName);
  const domain = details.clientDomain
    ? "Domaine vérifié : <strong>" + escapeHtml(details.clientDomain) + "</strong>."
    : "<strong>Éditeur non vérifié :</strong> le nom de cette application est déclaré par son client OAuth.";
  const scopes = details.scope
    .map((scope) =>
      '<label><input type="checkbox" name="scope" value="' +
      escapeHtml(scope) +
      '" checked> ' +
      escapeHtml(scope) +
      "</label>"
    )
    .join("\n");

  return (
    "<h1>Autoriser " + clientName + " ?</h1>" +
    "<p>" + domain + "</p>" +
    "<p>Les jetons d'accès seront transmis à <strong>" + escapeHtml(details.redirectHost) + "</strong>.</p>" +
    (details.redirectIsLoopback
      ? '<p class="warning"><strong>Attention :</strong> cette application recevra les jetons sur un service local de cet appareil. Continue uniquement si tu viens de lancer toi-même cette connexion.</p>'
      : "") +
    '<p class="muted">Choisis précisément les capacités accordées à cette application. Tu pourras révoquer son accès depuis le client OAuth.</p>' +
    '<form method="post" action="/authorize">' +
    '<input type="hidden" name="handle" value="' + escapeHtml(handle) + '">' +
    '<div class="scopes">' + scopes + "</div>" +
    '<div class="actions">' +
    '<button type="submit" name="decision" value="deny">Refuser</button>' +
    '<button type="submit" name="decision" value="approve">Autoriser</button>' +
    "</div></form>"
  );
}

function renderAuthorizationError(error: unknown): Response {
  if (error instanceof AuthorizationError && error.redirectTo) {
    return Response.redirect(error.redirectTo, 302);
  }

  const message =
    error instanceof AuthorizationError
      ? error.description
      : error instanceof CimdFetchError
        ? "Impossible de vérifier les informations de cette application cliente."
        : "La demande d'autorisation n'a pas pu être traitée.";

  return htmlPage(
    "Autorisation impossible",
    "<h1>Autorisation impossible</h1><p>" + escapeHtml(message) + "</p>" +
      '<p class="muted">Recommence depuis ton client MCP. Aucun jeton n’a été émis.</p>',
    error instanceof AuthorizationError || error instanceof CimdFetchError ? 400 : 500
  );
}

async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const bytes = new Uint8Array(digest);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

async function exchangeGitHubCode(code: string, verifier: string, env: Env): Promise<string> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "User-Agent": "Namesia-MCP"
    },
    body: JSON.stringify({
      client_id: env.NAMESIA_GITHUB_OAUTH_CLIENT_ID,
      client_secret: env.NAMESIA_GITHUB_OAUTH_CLIENT_SECRET,
      code,
      redirect_uri: env.MCP_OAUTH_CALLBACK_URL,
      code_verifier: verifier
    }),
    signal: AbortSignal.timeout(20_000)
  });

  const result = await response.json() as GitHubOAuthTokenResponse;
  if (!response.ok || typeof result.access_token !== "string") {
    throw new Error("GitHub OAuth code exchange failed");
  }
  return result.access_token;
}

async function fetchGitHubProfile(accessToken: string): Promise<GitHubProfile> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + accessToken,
      "User-Agent": "Namesia-MCP",
      "X-GitHub-Api-Version": "2022-11-28"
    },
    signal: AbortSignal.timeout(20_000)
  });

  if (!response.ok) throw new Error("GitHub profile lookup failed");
  const profile = await response.json() as Partial<GitHubProfile>;
  if (typeof profile.id !== "number" || typeof profile.login !== "string") {
    throw new Error("GitHub returned an invalid user profile");
  }
  return { id: profile.id, login: profile.login };
}

async function handleAuthorize(request: Request, env: Env): Promise<Response> {
  const oauth: OAuthHelpers = env.OAUTH_PROVIDER;

  if (request.method === "GET") {
    const authRequest = await oauth.parseAuthRequest(request);
    const details = await oauth.describeConsent(authRequest);
    const consent = await oauth.beginConsent(authRequest);
    return htmlPage("Autorisation", consentPage(details, consent.handle), 200, consent.headers);
  }

  if (request.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { Allow: "GET, POST", "Cache-Control": "no-store" }
    });
  }

  const form = await request.formData();
  const handle = String(form.get("handle") ?? "");
  if (!handle) {
    return htmlPage("Demande expirée", "<h1>Demande expirée</h1><p>Recommence depuis ton client MCP.</p>", 400);
  }

  if (form.get("decision") !== "approve") {
    const denied = await oauth.denyConsent(request, handle);
    return new Response(null, { status: 302, headers: denied.headers });
  }

  const approved = await oauth.approveConsent(request, handle, {
    scope: form.getAll("scope").map(String)
  });
  const verifier = crypto.randomUUID() + crypto.randomUUID();
  const upstream = await oauth.beginUpstream(approved.request, {
    data: { verifier } satisfies UpstreamData,
    headers: approved.headers
  });

  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", env.NAMESIA_GITHUB_OAUTH_CLIENT_ID);
  authorizeUrl.searchParams.set("redirect_uri", env.MCP_OAUTH_CALLBACK_URL);
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", upstream.state);
  authorizeUrl.searchParams.set("code_challenge", await createCodeChallenge(verifier));
  authorizeUrl.searchParams.set("code_challenge_method", "S256");

  upstream.headers.set("Location", authorizeUrl.toString());
  return new Response(null, { status: 302, headers: upstream.headers });
}

async function handleGitHubCallback(request: Request, env: Env): Promise<Response> {
  const oauth: OAuthHelpers = env.OAUTH_PROVIDER;
  const { request: original, data, headers } =
    await oauth.finishUpstream<UpstreamData>(request);
  const callback = new URL(request.url);

  if (callback.searchParams.has("error")) {
    headers.set("Location", authorizationErrorRedirect(original, "access_denied"));
    return new Response(null, { status: 302, headers });
  }

  const code = callback.searchParams.get("code");
  if (!code) {
    headers.set("Content-Type", "text/plain; charset=utf-8");
    return new Response("GitHub did not return an authorization code", { status: 400, headers });
  }

  try {
    const accessToken = await exchangeGitHubCode(code, data.verifier, env);
    const profile = await fetchGitHubProfile(accessToken);

    if (!isAllowedGithubLogin(profile.login, env.MCP_ALLOWED_GITHUB_LOGIN)) {
      headers.set("Location", authorizationErrorRedirect(original, "access_denied"));
      return new Response(null, { status: 302, headers });
    }

    const authorization = await oauth.completeAuthorization({
      request: original,
      userId: String(profile.id),
      metadata: { label: "Namesia MCP" },
      scope: original.scope,
      props: { githubLogin: profile.login, githubUserId: profile.id }
    });

    headers.set("Location", authorization.redirectTo);
    return new Response(null, { status: 302, headers });
  } catch {
    headers.set("Content-Type", "text/plain; charset=utf-8");
    headers.set("Cache-Control", "no-store, private");
    return new Response("GitHub sign-in could not be completed", { status: 502, headers });
  }
}

export async function handleDefaultRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);

  try {
    if (url.pathname === "/authorize") return await handleAuthorize(request, env);
    if (url.pathname === "/oauth/callback" && request.method === "GET") {
      return await handleGitHubCallback(request, env);
    }
    if (url.pathname === "/") {
      return new Response("Namesia MCP · authenticated developer tools", {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }
    return new Response("Not Found", { status: 404 });
  } catch (error) {
    return renderAuthorizationError(error);
  }
}
