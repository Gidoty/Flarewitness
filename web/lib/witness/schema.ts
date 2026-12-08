/**
 * What a witness report contains, and the rules a report must pass. The same limits are enforced again
 * by the database (see supabase/migrations). Nothing here identifies a person: there is no name,
 * phone number, account, device identifier or GPS position. Location is the chosen flare site only.
 */
export const LIT = ["lit", "unlit", "unsure"] as const;
export const SMOKE = ["none", "white", "grey", "black", "other"] as const;
export const SMELL = ["none", "slight", "strong"] as const;
export const NOISE = ["none", "usual", "louder_than_usual", "hissing"] as const;
export const LANGS = ["en", "pcm"] as const;

/** Version of the consent text the witness agreed to. Change it whenever the consent or privacy text changes. */
export const CONSENT_VERSION = "2026-12-draft-1";
export const APP_VERSION = "0.1.0";

export type WitnessReport = {
  id: string;
  siteId: string;
  observedAt: string; // ISO 8601
  lit: (typeof LIT)[number];
  smoke: (typeof SMOKE)[number];
  smell: (typeof SMELL)[number];
  noise: (typeof NOISE)[number];
  lang: (typeof LANGS)[number];
  consentVersion: string;
  appVersion: string;
  hasPhoto: boolean;
  hasVoice: boolean;
};

export type ValidationResult = { ok: true; value: WitnessReport } | { ok: false; errors: string[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SITE = /^[a-z0-9-]{3,32}$/;
const DAY = 86_400_000;
const MAX_AGE_DAYS = 60;

function oneOf<T extends readonly string[]>(list: T, v: unknown): v is T[number] {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}

export function validateReport(input: unknown, now: Date = new Date()): ValidationResult {
  const errors: string[] = [];
  if (typeof input !== "object" || input === null) return { ok: false, errors: ["body"] };
  const r = input as Record<string, unknown>;

  if (typeof r.id !== "string" || !UUID.test(r.id)) errors.push("id");
  if (typeof r.siteId !== "string" || !SITE.test(r.siteId)) errors.push("siteId");
  const at = typeof r.observedAt === "string" ? Date.parse(r.observedAt) : NaN;
  if (Number.isNaN(at)) errors.push("observedAt");
  else if (at > now.getTime() + DAY) errors.push("observedAt_future");
  else if (at < now.getTime() - MAX_AGE_DAYS * DAY) errors.push("observedAt_old");
  if (!oneOf(LIT, r.lit)) errors.push("lit");
  if (!oneOf(SMOKE, r.smoke)) errors.push("smoke");
  if (!oneOf(SMELL, r.smell)) errors.push("smell");
  if (!oneOf(NOISE, r.noise)) errors.push("noise");
  if (!oneOf(LANGS, r.lang)) errors.push("lang");
  if (typeof r.consentVersion !== "string" || r.consentVersion.length === 0 || r.consentVersion.length > 40) errors.push("consentVersion");
  if (typeof r.appVersion !== "string" || r.appVersion.length === 0 || r.appVersion.length > 20) errors.push("appVersion");
  if (typeof r.hasPhoto !== "boolean") errors.push("hasPhoto");
  if (typeof r.hasVoice !== "boolean") errors.push("hasVoice");
  // Unknown fields are rejected, so nothing identifying can be sent by accident.
  const allowed = new Set(["id", "siteId", "observedAt", "lit", "smoke", "smell", "noise", "lang", "consentVersion", "appVersion", "hasPhoto", "hasVoice"]);
  for (const key of Object.keys(r)) if (!allowed.has(key)) errors.push(`unknown_field:${key}`);

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: r as unknown as WitnessReport };
}
