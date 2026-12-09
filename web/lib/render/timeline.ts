import { LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE } from "@/lib/generated/licence";
import type { SiteNightsFile } from "@/lib/data-types";
import { C, FONT } from "./palette";

/**
 * Nightly timeline of one site, as an SVG string. The server rasterises it to PNG (see png.ts), so the
 * browser receives a picture and never the nights as data.
 *
 * Two layouts of the same picture: "tall" (weeks as rows, for phones) and "wide" (weeks as columns, for
 * desktop). Each night differs by fill, pattern and mark, not by colour alone:
 * detected = solid amber; not detected on an observable night = white with a cross;
 * not observable = pale grey hatch. A teal circle marks nights with witness reports, a teal diamond
 * where a witness reported an unlit flare. A purple outline joins the nights of the current run.
 */
export type TimelineLayout = "tall" | "wide";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;
const TALL = { cell: 40, left: 14, label: 50, top: 28, foot: 34 };
const WIDE = { cell: 44, left: 14, label: 30, top: 34, foot: 34 };

const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const weekday = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7; // Monday = 0

function weeks(windowStart: string, asOf: string) {
  const start = utc(windowStart);
  const first = start - weekday(start) * DAY_MS;
  return { first, count: Math.floor((utc(asOf) - first) / (7 * DAY_MS)) + 1 };
}

/** Pixel size of the timeline picture, so the page can reserve the right space. */
export function timelineSize(windowStart: string, asOf: string, layout: TimelineLayout = "tall") {
  const n = weeks(windowStart, asOf).count;
  if (layout === "wide") return { w: WIDE.left + WIDE.label + n * WIDE.cell + 14, h: WIDE.top + 7 * WIDE.cell + WIDE.foot };
  return { w: 360, h: TALL.top + n * TALL.cell + TALL.foot };
}
export const timelineHeight = (windowStart: string, asOf: string) => timelineSize(windowStart, asOf, "tall").h;
export const TIMELINE_WIDTH = 360;

export function timelineSvg(f: SiteNightsFile, layout: TimelineLayout = "tall"): string {
  const G = layout === "wide" ? WIDE : TALL;
  const CELL = G.cell;
  const states = new Map(f.nights.map((n) => [n.night, n.state]));
  const witness = new Map(f.witness.map((w) => [w.night, w]));
  const end = utc(f.as_of);
  const { first, count } = weeks(f.window_start, f.as_of);
  const { w: width, h: height } = timelineSize(f.window_start, f.as_of, layout);
  const runStart = f.run_since ? utc(f.run_since) : null;
  const notice = f.is_test_data ? SYNTHETIC_NOTICE : LICENCE_NOTICE_SHORT;

  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">`,
    `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${C.notObservable}"/><line x1="0" y1="0" x2="0" y2="8" stroke="${C.hatch}" stroke-width="1.6"/></pattern></defs>`,
    `<rect width="${width}" height="${height}" fill="${C.surface}"/>`,
  );
  const letters = "MTWTFSS".split("");
  // Position of cell (week r, weekday i).
  const at = (r: number, i: number) =>
    layout === "wide"
      ? { x: G.left + G.label + r * CELL, y: G.top + i * CELL }
      : { x: G.left + G.label + i * CELL, y: G.top + r * CELL };

  if (layout === "wide") {
    letters.forEach((d, i) => out.push(`<text x="${G.left + 8}" y="${G.top + i * CELL + CELL / 2 + 4}" font-size="11" font-weight="600" fill="${C.ink2}" text-anchor="middle">${d}</text>`));
  } else {
    letters.forEach((d, i) => out.push(`<text x="${G.left + G.label + i * CELL + CELL / 2}" y="${G.top - 10}" font-size="11" font-weight="600" fill="${C.ink2}" text-anchor="middle">${d}</text>`));
  }

  for (let r = 0; r < count; r++) {
    const weekStart = first + r * 7 * DAY_MS;
    const wd = new Date(weekStart);
    const label = `${wd.getUTCDate()} ${MONTHS[wd.getUTCMonth()]}`;
    const head = at(r, 0);
    if (layout === "wide") out.push(`<text x="${head.x + CELL / 2}" y="${G.top - 12}" font-size="10.5" fill="${C.ink2}" text-anchor="middle">${label}</text>`);
    else out.push(`<text x="${G.left}" y="${head.y + CELL / 2 + 4}" font-size="11" fill="${C.ink2}">${label}</text>`);
    for (let i = 0; i < 7; i++) {
      const day = weekStart + i * DAY_MS;
      const state = states.get(iso(day));
      if (!state) continue;
      const { x, y } = at(r, i);
      const pad = 2;
      const s = CELL - 2 * pad;
      const num = new Date(day).getUTCDate();
      const a = CELL * 0.38; // cross extents
      const b = CELL * 0.78;
      if (state === "detected") {
        out.push(`<rect x="${x + pad}" y="${y + pad}" width="${s}" height="${s}" rx="3" fill="${C.detected}" stroke="${C.detectedEdge}" stroke-width="1.2"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" font-weight="600" fill="${C.ink}">${num}</text>`);
      } else if (state === "not_detected") {
        out.push(`<rect x="${x + pad + 1}" y="${y + pad + 1}" width="${s - 2}" height="${s - 2}" rx="3" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
        out.push(`<path d="M${x + a} ${y + a * 1.1}L${x + b} ${y + b * 1.05}M${x + b} ${y + a * 1.1}L${x + a} ${y + b * 1.05}" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" fill="${C.ink}">${num}</text>`);
      } else {
        out.push(`<rect x="${x + pad}" y="${y + pad}" width="${s}" height="${s}" rx="3" fill="url(#hatch)"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" fill="${C.ink3}">${num}</text>`);
      }
      if (runStart !== null && day >= runStart && day <= end) {
        out.push(`<rect x="${x + 1.5}" y="${y + 1.5}" width="${CELL - 3}" height="${CELL - 3}" rx="4" fill="none" stroke="${C.run}" stroke-width="3"/>`);
      }
      const w = witness.get(iso(day));
      if (w) {
        const px = x + CELL - 11;
        const py = y + CELL - 11;
        out.push(
          w.unlit > 0
            ? `<path d="M${px} ${py - 8}L${px + 8} ${py}L${px} ${py + 8}L${px - 8} ${py}Z" fill="${C.witness}" stroke="#fff" stroke-width="1.8"/>`
            : `<circle cx="${px}" cy="${py}" r="6" fill="${C.witness}" stroke="#fff" stroke-width="1.8"/>`,
        );
      }
    }
  }
  if (f.is_test_data) {
    const gx = (width + (layout === "wide" ? G.label : 0)) / 2;
    const gy = height / 2;
    out.push(
      `<text x="${gx}" y="${gy}" font-size="${layout === "wide" ? 70 : 62}" font-weight="600" fill="${C.ink}" fill-opacity="0.07" text-anchor="middle" transform="rotate(-24 ${gx} ${gy})">TEST DATA</text>`,
    );
  }
  out.push(`<text x="${G.left}" y="${height - 12}" font-size="10" fill="${C.ink2}">${notice}</text>`, "</svg>");
  return out.join("");
}
