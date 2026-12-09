import { NextResponse } from "next/server";
import { isSha256 } from "@/lib/verify/hash";

export const dynamic = "force-dynamic";

const COLUMNS = "seq,sha256,kind,site_id,month,model_version,is_test,logged_at,prev_entry_hash,entry_hash";

/** Looks up one hash in the public log. The log is public by design; this route only keeps the key server-side. */
export async function GET(request: Request) {
  const sha = new URL(request.url).searchParams.get("sha256") ?? "";
  if (!isSha256(sha)) return NextResponse.json({ ok: false, error: "invalid_hash" }, { status: 400 });
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  try {
    const res = await fetch(`${base}/rest/v1/hash_log?select=${COLUMNS}&sha256=eq.${sha}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return NextResponse.json({ ok: false, error: "log_unavailable" }, { status: 502 });
    const rows = (await res.json()) as unknown[];
    return NextResponse.json({ ok: true, entry: rows[0] ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "log_unavailable" }, { status: 502 });
  }
}
