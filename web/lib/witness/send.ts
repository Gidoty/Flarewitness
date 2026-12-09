import type { WitnessReport } from "./schema";

export type SendOutcome =
  | { kind: "sent" }
  /** Worth trying again later: no connection, or the server could not store it right now. */
  | { kind: "retry"; error: string }
  /** The server will never accept this report as it is. Retrying would loop forever. */
  | { kind: "rejected"; error: string };

type ApiBody = { ok: boolean; error?: string; uploads?: { photo?: string; voice?: string } };

/** Sends one report, then its media. Safe to call twice for the same report: the server treats a repeat as success. */
export async function sendReport(
  report: WitnessReport,
  media: { photo?: Blob | null; voice?: Blob | null },
  fetchImpl: typeof fetch = fetch,
): Promise<SendOutcome> {
  let res: Response;
  try {
    res = await fetchImpl("/api/witness", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(report),
    });
  } catch {
    return { kind: "retry", error: "network" };
  }
  let json: ApiBody | null = null;
  try {
    json = (await res.json()) as ApiBody;
  } catch {
    return { kind: "retry", error: "store_unavailable" };
  }
  if (!json.ok) {
    const error = json.error ?? "store_failed";
    if (res.status === 400) return { kind: "rejected", error };
    return { kind: "retry", error };
  }
  const puts: Promise<Response>[] = [];
  if (media.photo && json.uploads?.photo) {
    puts.push(fetchImpl(json.uploads.photo, { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: media.photo }));
  }
  if (media.voice && json.uploads?.voice) {
    puts.push(fetchImpl(json.uploads.voice, { method: "PUT", headers: { "Content-Type": media.voice.type || "audio/webm" }, body: media.voice }));
  }
  await Promise.allSettled(puts);
  return { kind: "sent" };
}
