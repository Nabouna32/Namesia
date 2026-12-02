/// <reference lib="deno.ns" />

import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const allowedOrigin = "https://namesia.nabouna.workers.dev";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Vary": "Origin"
};

function jsonResponse(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  if (origin !== allowedOrigin) {
    return new Response(JSON.stringify({ error: "Origine non autorisée." }), {
      status: 403,
      headers: { "Content-Type": "application/json", "Vary": "Origin" }
    });
  }

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "GET" && request.method !== "POST") {
    return jsonResponse(405, "Méthode non autorisée.");
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse(401, "Session authentifiée requise.");
  }

  const accessToken = authorization.slice("Bearer ".length).trim();
  if (!accessToken) {
    return jsonResponse(401, "Session authentifiée requise.");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !publishableKey || !serviceRoleKey) {
    console.error("Configuration Supabase manquante pour la suppression de compte.");
    return jsonResponse(503, "Le service de suppression est momentanément indisponible.");
  }

  try {
    const authClient = createClient(supabaseUrl, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
      }
    });

    const { data: { user }, error: userError } = await authClient.auth.getUser(accessToken);
    if (userError || !user) {
      return jsonResponse(401, "Votre session a expiré. Reconnectez-vous.");
    }

    if (request.method === "GET") {
      return new Response(JSON.stringify({ ready: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse(400, "Corps de requête invalide.");
    }

    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
      return jsonResponse(400, "Confirmation de suppression invalide.");
    }

    const body = payload as Record<string, unknown>;
    if (
      Object.keys(body).length !== 2 ||
      body.confirmation !== "SUPPRIMER" ||
      typeof body.password !== "string" ||
      body.password.length < 8 ||
      body.password.length > 256
    ) {
      return jsonResponse(400, "Saisissez votre mot de passe et la confirmation demandée.");
    }

    if (!user.email) {
      return jsonResponse(400, "Ce compte ne permet pas la vérification par mot de passe.");
    }

    const { data: reauthenticated, error: passwordError } = await authClient.auth.signInWithPassword({
      email: user.email,
      password: body.password
    });

    if (passwordError || reauthenticated.user?.id !== user.id) {
      return jsonResponse(401, "Le mot de passe actuel est incorrect.");
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false
      }
    });

    const { error: deletionError } = await adminClient.auth.admin.deleteUser(user.id);
    if (deletionError) {
      console.error("La suppression Auth a échoué.", {
        code: deletionError.code,
        status: deletionError.status
      });
      return jsonResponse(
        409,
        "La suppression n'a pas pu être effectuée. Si ce compte est le dernier administrateur, désignez d'abord un autre administrateur."
      );
    }

    return new Response(null, { status: 204, headers: corsHeaders });
  } catch (error) {
    console.error("Erreur interne de suppression de compte.", error instanceof Error ? error.name : "Erreur inconnue");
    return jsonResponse(500, "Le service de suppression est momentanément indisponible.");
  }
});
