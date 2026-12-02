import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import type { Json } from "@/lib/supabase/database.types";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BACKUP_BYTES = 5_242_880;
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function isJsonValue(value: unknown): value is Json {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(isJsonValue);
  if (isRecord(value)) return Object.values(value).every(isJsonValue);
  return false;
}
function isJsonRecord(value: unknown): value is Record<string, Json> {
  return isRecord(value) && Object.values(value).every(isJsonValue);
}
export async function POST(request: Request) {
  const access = await requireAdmin(request);
  if (access.error) return NextResponse.json({ error: access.error.message }, { status: access.error.status });
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null && Number(declaredLength) > MAX_BACKUP_BYTES)
    return NextResponse.json({ error:"La sauvegarde dépasse la limite de 5 Mo." },{status:413});
  let backup: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw,"utf8") > MAX_BACKUP_BYTES) return NextResponse.json({error:"La sauvegarde dépasse la limite de 5 Mo."},{status:413});
    backup = JSON.parse(raw);
  } catch { return NextResponse.json({error:"Le fichier doit contenir un JSON valide."},{status:400}); }
  if (!isJsonRecord(backup) || backup.formatVersion !== "1.0" || typeof backup.exportedAt !== "string"
    || !Array.isArray(backup.names) || backup.names.length > 10_000)
    return NextResponse.json({error:"Le fichier ne respecte pas le format de sauvegarde Namesia 1.0."},{status:400});
  const {data,error} = await access.supabase.rpc("restore_namesia_admin_catalogue",{p_backup:backup});
  if (error) {
    console.error("Échec de la restauration du catalogue Namesia :",error);
    const status = error.code === "42501" ? 403 : ["22023","22P02","22007","23514"].includes(error.code) ? 400 : error.code === "23505" ? 409 : 503;
    return NextResponse.json({error:status===403?"Cette opération nécessite un administrateur connecté depuis la production."
      :status===400?"La sauvegarde contient une donnée incompatible avec le catalogue Namesia.":"La restauration du catalogue est momentanément indisponible."},
      {status,headers:{"Cache-Control":"private, no-store"}});
  }
  if (!isRecord(data) || !["namesRestored","namesSkipped","profilesRestored","associationsRestored"].every((key)=>typeof data[key]==="number"&&Number.isSafeInteger(data[key])&&data[key]>=0)) {
    console.error("La restauration du catalogue a retourné un résultat invalide.");
    return NextResponse.json({error:"La base a retourné un résultat de restauration invalide."},{status:500});
  }
  return NextResponse.json(data,{status:200,headers:{"Cache-Control":"private, no-store"}});
}