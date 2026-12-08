import { describe, expect, it, vi } from "vitest";
import { validateReport } from "@/lib/witness/schema";
import { submitReport, throttleBucket, type ServerEnv } from "@/lib/witness/server";

const NOW = new Date("2026-12-09T10:00:00Z");
const good = {
  id: "5b2f3a9e-6c1d-4c7a-9a55-0d2f4a6b8c10",
  siteId: "fwd4d5ba42",
  observedAt: "2026-12-09T09:30:00Z",
  lit: "unlit",
  smoke: "none",
  smell: "strong",
  noise: "hissing",
  lang: "pcm",
  consentVersion: "2026-12-draft-1",
  appVersion: "0.1.0",
  hasPhoto: false,
  hasVoice: false,
};
const env: ServerEnv = { supabaseUrl: "https://x.supabase.co", serviceKey: "k", throttleSalt: "s", testMode: true };

describe("validateReport", () => {
  it("accepts a complete report", () => expect(validateReport(good, NOW).ok).toBe(true));
  it("rejects bad enums, ids and times", () => {
    const r = validateReport({ ...good, lit: "maybe", id: "x", observedAt: "2027-02-01T00:00:00Z" }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(expect.arrayContaining(["lit", "id", "observedAt_future"]));
  });
  it("rejects reports older than 60 days", () => {
    expect(validateReport({ ...good, observedAt: "2026-09-01T00:00:00Z" }, NOW).ok).toBe(false);
  });
  it("rejects fields that could identify a person", () => {
    const r = validateReport({ ...good, phone: "0800", lat: 4.5, lon: 6.3 }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(expect.arrayContaining(["unknown_field:phone", "unknown_field:lat", "unknown_field:lon"]));
  });
});

describe("throttleBucket", () => {
  it("is not the address, and changes every day", () => {
    const a = throttleBucket("1.2.3.4", "salt", NOW);
    expect(a).not.toContain("1.2.3.4");
    expect(a).not.toBe(throttleBucket("1.2.3.4", "salt", new Date("2026-12-10T10:00:00Z")));
    expect(a).toBe(throttleBucket("1.2.3.4", "salt", new Date("2026-12-09T23:00:00Z")));
  });
});

function fakeFetch(handlers: Record<string, () => Response>) {
  return vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    for (const [k, h] of Object.entries(handlers)) if (u.includes(k)) return h();
    return new Response("{}", { status: 404 });
  }) as unknown as typeof fetch;
}

describe("submitReport", () => {
  it("stores a valid report as a test report while data is synthetic", async () => {
    const f = fakeFetch({ "rpc/throttle_hit": () => Response.json(true), "/witness_reports": () => new Response(null, { status: 201 }) });
    const res = await submitReport(good, "1.2.3.4", env, f, NOW);
    expect(res.status).toBe(201);
    const insertCall = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls.find((c) => c[0].includes("/witness_reports"))!;
    const row = JSON.parse(insertCall[1].body as string);
    expect(row.is_test).toBe(true);
    expect(row).not.toHaveProperty("ip");
  });
  it("treats a retried report as success", async () => {
    const f = fakeFetch({ "rpc/throttle_hit": () => Response.json(true), "/witness_reports": () => new Response("{}", { status: 409 }) });
    expect((await submitReport(good, "ip", env, f, NOW)).status).toBe(200);
  });
  it("returns 429 when the throttle says stop", async () => {
    const f = fakeFetch({ "rpc/throttle_hit": () => Response.json(false) });
    expect((await submitReport(good, "ip", env, f, NOW)).status).toBe(429);
  });
  it("returns 503 when the server is not configured and 400 for a bad report", async () => {
    expect((await submitReport(good, "ip", { testMode: true }, fetch, NOW)).status).toBe(503);
    expect((await submitReport({ ...good, lit: "x" }, "ip", env, fetch, NOW)).status).toBe(400);
  });
  it("returns signed upload addresses for media", async () => {
    const f = fakeFetch({
      "rpc/throttle_hit": () => Response.json(true),
      "/witness_reports": () => new Response(null, { status: 201 }),
      "/object/upload/sign/": () => Response.json({ url: "/object/upload/sign/witness-media/p?token=t" }),
    });
    const res = await submitReport({ ...good, hasPhoto: true }, "ip", env, f, NOW);
    expect(res.status).toBe(201);
    if (res.body.ok) expect(res.body.uploads.photo).toBe("https://x.supabase.co/storage/v1/object/upload/sign/witness-media/p?token=t");
  });
});
