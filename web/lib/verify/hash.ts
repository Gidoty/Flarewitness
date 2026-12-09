/** SHA-256 helpers shared by the verify page (browser) and its tests (Node). */

export type LogEntry = {
  seq: number;
  sha256: string;
  kind: string;
  site_id: string;
  month: string;
  model_version: string;
  is_test: boolean;
  logged_at: string;
  prev_entry_hash: string;
  entry_hash: string;
};

const hex = (buf: ArrayBuffer): string =>
  Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(data: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  return hex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

/** Postgres to_char(... 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') for a timestamptz returned by PostgREST. */
export function logTimestamp(loggedAt: string): string {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(?:Z|\+00(?::00)?)$/.exec(loggedAt);
  if (!m) throw new Error("unexpected timestamp format");
  return `${m[1]}T${m[2]}.${(m[3] ?? "").padEnd(6, "0")}Z`;
}

/** Mirrors the database trigger that chains the log, so anyone can recompute an entry hash. */
export async function entryHash(e: LogEntry): Promise<string> {
  const text = [
    e.seq,
    e.sha256,
    e.kind,
    e.site_id,
    e.month,
    e.model_version,
    String(e.is_test),
    logTimestamp(e.logged_at),
    e.prev_entry_hash,
  ].join("|");
  return sha256Hex(new TextEncoder().encode(text));
}

export const isSha256 = (s: string): boolean => /^[0-9a-f]{64}$/.test(s);
