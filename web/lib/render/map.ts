import { OUTLINE } from "@/lib/generated/outline";
import { LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE } from "@/lib/generated/licence";
import type { Status } from "@/lib/status";
import { C, FONT } from "./palette";

/**
 * Map of flare sites, as an SVG string that the server rasterises to PNG. Marker status is drawn into
 * the picture. The page that shows it receives only positions (for links), never any status.
 */
export type MapArea = "all" | "Rivers" | "Bayelsa";
export type MapShow = "all" | "drop" | "unlit";
export type MapSite = { id: string; lat: number; lon: number };
export type MapPlacement = { id: string; x: number; y: number; xPct: number; yPct: number };

const PAD = 24;
const P = OUTLINE.projection;

export const parseArea = (v: string | undefined): MapArea => (v === "Rivers" || v === "Bayelsa" ? v : "all");
export const parseShow = (v: string | undefined): MapShow => (v === "drop" || v === "unlit" ? v : "all");

export function mapView(area: MapArea) {
  const boxes = OUTLINE.states.filter((s) => area === "all" || s.name === area).map((s) => s.bbox);
  const x0 = Math.min(...boxes.map((b) => b[0])) - PAD;
  const y0 = Math.min(...boxes.map((b) => b[1])) - PAD;
  const x1 = Math.max(...boxes.map((b) => b[2])) + PAD;
  const y1 = Math.max(...boxes.map((b) => b[3])) + PAD + 30; // room for the notice line
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

const project = (lat: number, lon: number) => ({
  x: (lon - P.minLon) * P.kx * P.scale,
  y: (P.maxLat - lat) * P.scale,
});

/** Where each site sits in the picture, as a share of its width and height. Used to place links. */
export function placements(sites: MapSite[], area: MapArea): MapPlacement[] {
  const v = mapView(area);
  return sites
    .map((s) => {
      const p = project(s.lat, s.lon);
      return { id: s.id, x: p.x, y: p.y, xPct: ((p.x - v.x) / v.w) * 100, yPct: ((p.y - v.y) / v.h) * 100 };
    })
    .filter((p) => p.xPct >= 0 && p.xPct <= 100 && p.yPct >= 0 && p.yPct <= 100);
}

/**
 * Sites that can carry their own tap target without overlapping another one at a phone width. The rest
 * stay reachable from the site list under the map.
 */
export function linkable(placed: MapPlacement[], area: MapArea, phoneWidthPx = 328, targetPx = 44): MapPlacement[] {
  const v = mapView(area);
  const gap = (targetPx * v.w) / phoneWidthPx;
  const kept: MapPlacement[] = [];
  for (const p of [...placed].sort((a, b) => a.id.localeCompare(b.id))) {
    if (kept.every((k) => Math.hypot(k.x - p.x, k.y - p.y) >= gap)) kept.push(p);
  }
  return kept;
}

const lit = (status: Status, show: MapShow) =>
  show === "all" ? true : show === "drop" ? status === "drop" || status === "corroborated" : status === "corroborated";

function marker(status: Status, x: number, y: number, r: number, opacity: number): string {
  const common = `stroke="${C.ink}" stroke-width="${(r * 0.16).toFixed(2)}" opacity="${opacity}"`;
  switch (status) {
    case "normal":
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.normal}" ${common}/>`;
    case "drop":
      return `<path d="M${x} ${y - r * 1.15}L${x + r * 1.15} ${y}L${x} ${y + r * 1.15}L${x - r * 1.15} ${y}Z" fill="${C.drop}" stroke-linejoin="round" ${common}/>`;
    case "corroborated":
      return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="${r * 0.2}" fill="${C.corroborated}" ${common}/><rect x="${x - r * 0.48}" y="${y - r * 0.48}" width="${r * 0.96}" height="${r * 0.96}" rx="${r * 0.1}" fill="none" stroke="#fff" stroke-width="${(r * 0.16).toFixed(2)}" opacity="${opacity}"/>`;
    default:
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke-dasharray="${(r * 0.5).toFixed(2)} ${(r * 0.5).toFixed(2)}" ${common}/>`;
  }
}

export function mapSvg(
  sites: (MapSite & { status: Status })[],
  area: MapArea,
  show: MapShow,
  isTest: boolean,
): string {
  const v = mapView(area);
  const r = 0.0179 * v.w;
  const fs = 0.026 * v.w;
  const notice = isTest ? SYNTHETIC_NOTICE : LICENCE_NOTICE_SHORT;
  const out: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${v.w.toFixed(1)}" height="${v.h.toFixed(1)}" viewBox="${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}" font-family="${FONT}">`,
    `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="${C.surface}"/>`,
  ];
  for (const s of OUTLINE.states) {
    const inArea = area === "all" || s.name === area;
    out.push(`<path d="${s.d}" fill="${C.sunken}" stroke="${C.ink3}" stroke-width="${inArea ? 1.5 : 1}" stroke-linejoin="round" opacity="${inArea ? 1 : 0.55}"/>`);
  }
  for (const s of OUTLINE.states) {
    if (area === "all" || s.name === area) {
      out.push(`<text x="${s.label.x}" y="${s.label.y + r * 3.2}" font-size="${(fs * 1.25).toFixed(1)}" font-weight="600" fill="${C.ink3}" text-anchor="middle">${s.name}</text>`);
    }
  }
  // Dimmed sites first so highlighted ones sit on top.
  const placed = new Map(placements(sites, area).map((p) => [p.id, p]));
  const ordered = [...sites].sort((a, b) => Number(lit(a.status, show)) - Number(lit(b.status, show)));
  for (const s of ordered) {
    const p = placed.get(s.id);
    if (p) out.push(marker(s.status, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, r, lit(s.status, show) ? 1 : 0.2));
  }
  if (isTest) {
    const cx = v.x + v.w / 2;
    const cy = v.y + (v.h - 30) / 2;
    out.push(`<text x="${cx}" y="${cy}" font-size="${(0.15 * v.w).toFixed(0)}" font-weight="600" fill="${C.ink}" fill-opacity="0.09" text-anchor="middle" transform="rotate(-30 ${cx} ${cy})">TEST DATA</text>`);
  }
  out.push(`<text x="${v.x + PAD / 2}" y="${v.y + v.h - fs * 0.9}" font-size="${fs.toFixed(1)}" fill="${C.ink2}">${notice}</text>`, "</svg>");
  return out.join("");
}
