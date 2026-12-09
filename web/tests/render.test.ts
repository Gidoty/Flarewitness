import { describe, expect, it } from "vitest";
import type { SiteNightsFile } from "@/lib/data-types";
import { LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE } from "@/lib/generated/licence";
import { linkable, mapSvg, mapView, placements } from "@/lib/render/map";
import { svgToPng } from "@/lib/render/png";
import { timelineHeight, timelineSize, timelineSvg } from "@/lib/render/timeline";

function fixture(over: Partial<SiteNightsFile> = {}): SiteNightsFile {
  const nights = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.UTC(2025, 5, 16 + i)).toISOString().slice(0, 10);
    return { night: d, state: (i % 3 === 0 ? "detected" : i % 3 === 1 ? "not_detected" : "not_observable") as "detected" };
  });
  return {
    schema_version: "2", model_version: "t", generated_at: "2026-12-09T12:00:00Z", is_test_data: true,
    licence_notice: SYNTHETIC_NOTICE, as_of: "2025-06-29", visibility: "server_only", site_id: "fwtest",
    status: "drop", run_nights: 8, run_since: "2025-06-22", window_start: "2025-06-16", nights,
    witness: [{ night: "2025-06-25", reports: 1, unlit: 1, smell: 0, black_smoke: 0, loud: 0 }],
    operator_reported_mcm: null, operator_source_id: null, discrepancy_level: "no_operator_figure", ...over,
  } as SiteNightsFile;
}

describe("timeline picture", () => {
  it("carries the synthetic notice and a TEST DATA mark in test mode, never the licence notice", () => {
    const svg = timelineSvg(fixture());
    expect(svg).toContain(SYNTHETIC_NOTICE);
    expect(svg).toContain("TEST DATA");
    expect(svg).not.toContain(LICENCE_NOTICE_SHORT);
  });
  it("carries the short licence notice and no watermark for real data", () => {
    const svg = timelineSvg(fixture({ is_test_data: false }));
    expect(svg).toContain(LICENCE_NOTICE_SHORT);
    expect(svg).not.toContain("TEST DATA");
    expect(svg).not.toContain(SYNTHETIC_NOTICE);
  });
  it("draws witness marks and the run outline", () => {
    const svg = timelineSvg(fixture());
    expect(svg).toContain('stroke="#5e2a8c"');
    expect(svg).toMatch(/<path d="M[\d. ]+L[\d. ]+L[\d. ]+L[\d. ]+Z" fill="#0a5560"/); // diamond: unlit report
  });
  it("rasterises to a small PNG of the requested width and reserves matching page space", async () => {
    const png = await svgToPng(timelineSvg(fixture()), 720);
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(720);
    expect(png.readUInt32BE(20)).toBe(timelineHeight("2025-06-16", "2025-06-29") * 2);
  });
});

describe("timeline wide layout", () => {
  it("is a different shape of the same picture, with the same notice and marks", async () => {
    const svg = timelineSvg(fixture(), "wide");
    expect(svg).toContain(SYNTHETIC_NOTICE);
    expect(svg).toContain("TEST DATA");
    expect(svg).toContain('fill="#f28c28"'); // detected nights are amber
    const { w, h } = timelineSize("2025-06-16", "2025-06-29", "wide");
    expect(h).toBe(34 + 7 * 44 + 34); // seven weekday rows, whatever the number of weeks
    const png = await svgToPng(svg, w * 2);
    expect(png.readUInt32BE(16)).toBe(w * 2);
    expect(png.readUInt32BE(20)).toBe(h * 2);
  });
});

describe("map picture", () => {
  const sites = [
    { id: "a", lat: 4.8, lon: 6.2, status: "drop" as const },
    { id: "b", lat: 5.2, lon: 6.5, status: "normal" as const },
    { id: "c", lat: 4.8001, lon: 6.2001, status: "corroborated" as const },
  ];
  it("draws markers and the right notice", () => {
    expect(mapSvg(sites, "all", "all", true)).toContain(SYNTHETIC_NOTICE);
    expect(mapSvg(sites, "all", "all", false)).toContain(LICENCE_NOTICE_SHORT);
  });
  it("places sites as shares of the picture and keeps tap targets apart", () => {
    const placed = placements(sites, "all");
    expect(placed).toHaveLength(3);
    expect(placed.every((p) => p.xPct >= 0 && p.xPct <= 100)).toBe(true);
    const links = linkable(placed, "all");
    expect(links.map((l) => l.id)).toEqual(["a", "b"]); // c sits on top of a, so it has no link of its own
  });
  it("zooms to one state", () => {
    expect(mapView("Bayelsa").w).toBeLessThan(mapView("all").w);
  });
  it("rasterises", async () => {
    const v = mapView("all");
    const png = await svgToPng(mapSvg(sites, "all", "drop", true), Math.round(v.w * 2));
    expect(png.subarray(0, 4).toString("hex")).toBe("89504e47");
  });
});
