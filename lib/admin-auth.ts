import type { SupabaseClient, User } from "@supabase/supabase-js";
import "server-only";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseSessionClient } from "@/lib/supabase/session";

type AdminAccess =
  | { supabase: SupabaseClient<Database>; user: User; error: null }
  | { supabase: null; user: null; error: { message: string; status: number } };

export async function requireAdmin(request: Request): Promise<AdminAccess> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    const origin = request.headers.get("origin");
    if (!origin || origin !== new URL(request.url).origin) {
      return { supabase: null, user: null, error: { message: "Origine de requête non autorisée.", status: 403 } };
    }
  }

  let supabase: SupabaseClient<Database>;
  try {
    supabase = await createSupabaseSessionClient(request.method === "GET" || request.method === "HEAD" ? null : request.headers.get("origin"));
  } catch {
    console.error("Configuration Supabase invalide pour une route administrateur.");
    return { supabase: null, user: null, error: { message: "Service momentanément indisponible.", status: 503 } };
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { supabase: null, user: null, error: { message: "Authentification requise ou session expirée.", status: 401 } };
  }

  const { data: authorized, error: authorizationError } = await supabase.rpc("is_namesia_admin");
  if (authorizationError) {
    console.error("Échec de la vérification du rôle administrateur :", authorizationError);
    return { supabase: null, user: null, error: { message: "Vérification des droits impossible.", status: 503 } };
  }

  if (authorized !== true) {
    return { supabase: null, user: null, error: { message: "Ce compte n'est pas autorisé à administrer Namesia.", status: 403 } };
  }

  if (request.method !== "GET" && request.method !== "HEAD" && process.env.NAMESIA_DEPLOYMENT_ENVIRONMENT === "preview") {
    return { supabase: null, user: null, error: { message: "Cette action est indisponible en mode lecture seule.", status: 409 } };
  }

  return { supabase, user, error: null };
}
