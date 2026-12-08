import { createHash } from "node:crypto";
import { validateReport, type WitnessReport } from "./schema";

export type ServerEnv = {
  supabaseUrl?: string;
  serviceKey?: string;
  throttleSalt?: string;
  /** True while the published data is synthetic: reports are then stored as test reports. */
  testMode: boolean;
};

export type SubmitResult =
  | { status: 201 | 200; body: { ok: true; uploads: { photo?: string; voice?: string } } }
  | { status: 400 | 429 | 502 | 503; body: { ok: false; error: string; fields?: string[] } };

const HOURLY_LIMIT = 10;

/** One bucket per client per day. The raw address is never stored: only a salted hash that changes daily. */
export function throttleBucket(ip: string, salt: string, now: Date): string {
  const day = now.toISOString().slice(0, 10);
  const daily = createHash("sha256").update(`${salt}|${day}`).digest("hex");
  return createHash("sha256").update(`${daily}|${ip}`).digest("hex");
}

export async function submitReport(
  body: unknown,
  ip: string,
  env: ServerEnv,
  fetchImpl: typeof fetch = fetch,
  now: Date = new Date(),
): Promise<SubmitResult> {
  const checked = validateReport(body, now);
  if (!checked.ok) return { status: 400, body: { ok: false, error: "invalid_report", fields: checked.errors } };
  if (!env.supabaseUrl || !env.serviceKey || !env.throttleSalt) {
    return { status: 503, body: { ok: false, error: "not_configured" } };
  }
  const r: WitnessReport = checked.value;
  const headers = { apikey: env.serviceKey, Authorization: `Bearer ${env.serviceKey}`, "Content-Type": "application/json" };
  const rest = `${env.supabaseUrl}/rest/v1`;

  try {
    const hit = await fetchImpl(`${rest}/rpc/throttle_hit`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_bucket: throttleBucket(ip, env.throttleSalt, now), p_limit: HOURLY_LIMIT }),
    });
    if (!hit.ok) return { status: 502, body: { ok: false, error: "store_unavailable" } };
    if ((await hit.json()) !== true) return { status: 429, body: { ok: false, error: "too_many_reports" } };

    const photoPath = r.hasPhoto ? `${r.id}/photo.jpg` : null;
    const voicePath = r.hasVoice ? `${r.id}/voice.webm` : null;
    const insert = await fetchImpl(`${rest}/witness_reports`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        id: r.id,
        site_id: r.siteId,
        observed_at: r.observedAt,
        lit: r.lit,
        smoke: r.smoke,
        smell: r.smell,
        noise: r.noise,
        photo_path: photoPath,
        voice_path: voicePath,
        lang: r.lang,
        is_test: env.testMode,
        consent_version: r.consentVersion,
        app_version: r.appVersion,
      }),
    });
    // 409: the phone retried a report we already hold. That is a success, not a duplicate.
    const duplicate = insert.status === 409;
    if (!insert.ok && !duplicate) return { status: 502, body: { ok: false, error: "store_failed" } };

    const uploads: { photo?: string; voice?: string } = {};
    for (const [kind, path] of [["photo", photoPath], ["voice", voicePath]] as const) {
      if (!path) continue;
      const sign = await fetchImpl(`${env.supabaseUrl}/storage/v1/object/upload/sign/witness-media/${path}`, { method: "POST", headers, body: "{}" });
      if (sign.ok) {
        const { url } = (await sign.json()) as { url: string };
        uploads[kind] = url.startsWith("http") ? url : `${env.supabaseUrl}/storage/v1${url}`;
      }
    }
    return { status: duplicate ? 200 : 201, body: { ok: true, uploads } };
  } catch {
    return { status: 502, body: { ok: false, error: "store_unavailable" } };
  }
}
