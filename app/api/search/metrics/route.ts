import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const MAX_EVENT_BODY_BYTES = 128;
type SearchMetricEvent = "search_performed" | "search_zero_results" | "search_result_clicked" | "search_reformulated";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSearchMetricEvent(value: unknown): value is SearchMetricEvent {
  return value === "search_performed" || value === "search_zero_results" || value === "search_result_clicked" || value === "search_reformulated";
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (siteUrl === undefined) throw new Error("NEXT_PUBLIC_SITE_URL est requis pour mesurer la recherche.");
  const productionOrigin = new URL(siteUrl).origin;
  if (origin === null || origin !== productionOrigin) {
    return NextResponse.json({error:"Origine non autorisée."},{status:403,headers:{"Cache-Control":"no-store"}});
  }
  if (request.headers.get("content-type") !== "application/json") {
    return NextResponse.json({error:"Format de mesure invalide."},{status:415,headers:{"Cache-Control":"no-store"}});
  }
  const reader = request.body?.getReader();
  if (reader === undefined) {
    return NextResponse.json({ error: "Corps de mesure absent." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_EVENT_BODY_BYTES) {
      await reader.cancel();
      return NextResponse.json({ error: "Mesure trop volumineuse." }, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    chunks.push(value);
  }
  const bodyBytes = new Uint8Array(totalBytes);
  let bodyOffset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, bodyOffset);
    bodyOffset += chunk.byteLength;
  }
  const raw = new TextDecoder().decode(bodyBytes);
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({error:"La mesure doit être un JSON valide."},{status:400,headers:{"Cache-Control":"no-store"}});
  }
  if (!isRecord(payload) || Object.keys(payload).length !== 1 || !isSearchMetricEvent(payload.eventType)) {
    return NextResponse.json({error:"Type de mesure inconnu."},{status:400,headers:{"Cache-Control":"no-store"}});
  }
  const { env } = getCloudflareContext();
  const rateLimit = await env.SEARCH_METRICS_RATE_LIMITER.limit({ key: "search-metrics" });
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Trop de mesures de recherche pour le moment." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }

  const config = getSupabasePublicConfig();
  const supabase = createClient<Database>(config.url,config.key,{
    auth:{autoRefreshToken:false,detectSessionInUrl:false,persistSession:false},
    global:{headers:{Origin:origin}}
  });
  const {error} = await supabase.rpc("increment_namesia_search_metric",{p_event_type:payload.eventType});
  if (error) {
    console.error("Impossible d’enregistrer la mesure agrégée de recherche :",error);
    const status = error.code === "42501"
      ? 403
      : error.code === "22023"
        ? 400
        : error.code === "P0001"
          ? 429
          : 503;
    const message = status === 403
      ? "Origine non autorisée."
      : status === 400
        ? "Type de mesure inconnu."
        : status === 429
          ? "Limite globale des mesures de recherche atteinte."
          : "Mesure momentanément indisponible.";
    return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
  }
  return new NextResponse(null,{status:204,headers:{"Cache-Control":"no-store"}});
}