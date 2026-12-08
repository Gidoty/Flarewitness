import { NextResponse } from "next/server";
import { loadDataMode } from "@/lib/data";
import { submitReport } from "@/lib/witness/server";

export const dynamic = "force-dynamic";
const MAX_BODY = 4_000;

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return NextResponse.json({ ok: false, error: "too_large" }, { status: 400 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const result = await submitReport(body, ip, {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    throttleSalt: process.env.WITNESS_THROTTLE_SALT,
    testMode: (await loadDataMode()) === "test",
  });
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
