import { describe, expect, it } from "vitest";
import { sendReport } from "@/lib/witness/send";
import type { WitnessReport } from "@/lib/witness/schema";

const report = { id: "r1" } as WitnessReport;
const reply = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status });

describe("sendReport", () => {
  it("reports sent on success and uploads media", async () => {
    const calls: string[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method} ${url}`);
      return url === "/api/witness"
        ? new Response(JSON.stringify({ ok: true, uploads: { photo: "https://x/p" } }), { status: 201 })
        : new Response("", { status: 200 });
    }) as unknown as typeof fetch;
    const out = await sendReport(report, { photo: new Blob(["a"]) }, f);
    expect(out).toEqual({ kind: "sent" });
    expect(calls).toEqual(["POST /api/witness", "PUT https://x/p"]);
  });
  it("retries on network failure", async () => {
    const f = (async () => { throw new TypeError("offline"); }) as unknown as typeof fetch;
    expect(await sendReport(report, {}, f)).toEqual({ kind: "retry", error: "network" });
  });
  it("retries on a server fault but drops a report the server will never accept", async () => {
    expect(await sendReport(report, {}, reply(502, { ok: false, error: "store_unavailable" }) as unknown as typeof fetch)).toEqual({ kind: "retry", error: "store_unavailable" });
    expect(await sendReport(report, {}, reply(400, { ok: false, error: "invalid_report" }) as unknown as typeof fetch)).toEqual({ kind: "rejected", error: "invalid_report" });
  });
});
