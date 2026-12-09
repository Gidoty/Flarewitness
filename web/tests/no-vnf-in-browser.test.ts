import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "..");
const FORBIDDEN_KEYS = new Set([
  "nights", "night_states", "run_nights", "run_since", "detected", "nights_detected", "nights_observable_est",
  "rate", "rate_lo", "rate_hi", "satellite_flag", "corroborated_flag", "status", "months",
  "first_detected_month", "last_detected_month", "as_of", "as_of_month", "heat_estimate_mcm",
]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
function keysOf(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { out.push(k); keysOf(x, out); }
  return out;
}

describe("nothing VNF-derived reaches a browser as data (EOG reply, 9 December 2026)", () => {
  it("public JSON files carry no VNF-derived key", () => {
    const files = walk(path.join(ROOT, "public")).filter((f) => f.endsWith(".json"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const bad = keysOf(JSON.parse(readFileSync(f, "utf8"))).filter((k) => FORBIDDEN_KEYS.has(k));
      expect(bad, path.relative(ROOT, f)).toEqual([]);
    }
  });
  it("the private tree is not under public/ and has no per-month files in public", () => {
    expect(existsSync(path.join(ROOT, "public", "server-data"))).toBe(false);
    expect(existsSync(path.join(ROOT, "public", "data", "sites"))).toBe(false);
  });
  it("public packets are zips only, and no raw or nightly file is public", () => {
    const files = walk(path.join(ROOT, "public")).map((f) => path.relative(ROOT, f));
    for (const f of files) expect(f).not.toMatch(/\.(csv|csv\.gz|geojson)$/);
  });
  it("no client component imports the server data module or the render modules", () => {
    const sources = ["app", "components", "lib"].flatMap((d) => walk(path.join(ROOT, d))).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const f of sources) {
      const text = readFileSync(f, "utf8");
      if (!/^\s*["']use client["']/.test(text)) continue;
      expect(text, path.relative(ROOT, f)).not.toMatch(/@\/lib\/data["']|@\/lib\/render\/|node:fs/);
    }
  });
  it("no route returns the nightly files as JSON", () => {
    const routes = walk(path.join(ROOT, "app")).filter((f) => /route\.ts$/.test(f));
    for (const f of routes) {
      const text = readFileSync(f, "utf8");
      if (/loadSiteNights|loadStatuses/.test(text)) {
        expect(text, path.relative(ROOT, f)).toMatch(/image\/png/);
        expect(text, path.relative(ROOT, f)).not.toMatch(/Response\.json|NextResponse\.json|application\/json/);
      }
    }
  });
});
