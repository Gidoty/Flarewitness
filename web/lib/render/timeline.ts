import { LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE } from "@/lib/generated/licence";
import type { SiteNightsFile } from "@/lib/data-types";
import { C, FONT } from "./palette";

/**
 * Nightly timeline of one site, as an SVG string. The server rasterises it to PNG (see png.ts), so the
 * browser receives a picture and never the nights as data. One square per night, weeks as rows.
 *
 * Each state differs by fill, pattern and mark, not by colour alone:
 * detected = solid dark; not detected on an observable night = white with a cross;
 * not observable = pale hatched. A circle marks nights with witness reports, a diamond where a witness
 * reported an unlit flare. A purple outline joins the nights of the current run.
 */
export const TIMELINE_WIDTH = 360;
const CELL = 40;
const LEFT = 14;
const LABEL = 50;
const TOP = 28;
const FOOT = 34;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86_400_000;

const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Height in pixels of the timeline picture for a site, so the page can reserve the right space. */
export function timelineHeight(windowStart: string, asOf: string): number {
  const start = utc(windowStart);
  const first = start - ((new Date(start).getUTCDay() + 6) % 7) * DAY_MS;
  return TOP + (Math.floor((utc(asOf) - first) / (7 * DAY_MS)) + 1) * CELL + FOOT;
}

export function timelineSvg(f: SiteNightsFile): string {
  const states = new Map(f.nights.map((n) => [n.night, n.state]));
  const witness = new Map(f.witness.map((w) => [w.night, w]));
  const start = utc(f.window_start);
  const end = utc(f.as_of);
  const weekday = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7; // Monday = 0
  const first = start - weekday(start) * DAY_MS;
  const rows = Math.floor((end - first) / (7 * DAY_MS)) + 1;
  const height = TOP + rows * CELL + FOOT;
  const runStart = f.run_since ? utc(f.run_since) : null;
  const notice = f.is_test_data ? SYNTHETIC_NOTICE : LICENCE_NOTICE_SHORT;

  const out: string[] = [];
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TIMELINE_WIDTH}" height="${height}" viewBox="0 0 ${TIMELINE_WIDTH} ${height}" font-family="${FONT}">`,
    `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${C.notObservable}"/><line x1="0" y1="0" x2="0" y2="8" stroke="${C.hatch}" stroke-width="1.6"/></pattern></defs>`,
    `<rect width="${TIMELINE_WIDTH}" height="${height}" fill="${C.surface}"/>`,
  );
  "MTWTFSS".split("").forEach((d, i) => {
    out.push(`<text x="${LEFT + LABEL + i * CELL + CELL / 2}" y="${TOP - 10}" font-size="11" font-weight="600" fill="${C.ink2}" text-anchor="middle">${d}</text>`);
  });

  for (let r = 0; r < rows; r++) {
    const weekStart = first + r * 7 * DAY_MS;
    const wd = new Date(weekStart);
    const cy = TOP + r * CELL;
    out.push(`<text x="${LEFT}" y="${cy + CELL / 2 + 4}" font-size="11" fill="${C.ink2}">${wd.getUTCDate()} ${MONTHS[wd.getUTCMonth()]}</text>`);
    for (let i = 0; i < 7; i++) {
      const day = weekStart + i * DAY_MS;
      const key = iso(day);
      const state = states.get(key);
      if (!state) continue;
      const x = LEFT + LABEL + i * CELL;
      const y = cy;
      const pad = 2;
      const s = CELL - 2 * pad;
      const num = new Date(day).getUTCDate();
      if (state === "detected") {
        out.push(`<rect x="${x + pad}" y="${y + pad}" width="${s}" height="${s}" rx="3" fill="${C.ink}"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" fill="#fff">${num}</text>`);
      } else if (state === "not_detected") {
        out.push(`<rect x="${x + pad + 1}" y="${y + pad + 1}" width="${s - 2}" height="${s - 2}" rx="3" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
        out.push(`<path d="M${x + 16} ${y + 18}L${x + 31} ${y + 33}M${x + 31} ${y + 18}L${x + 16} ${y + 33}" stroke="${C.ink}" stroke-width="2.4" stroke-linecap="round"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" fill="${C.ink}">${num}</text>`);
      } else {
        out.push(`<rect x="${x + pad}" y="${y + pad}" width="${s}" height="${s}" rx="3" fill="url(#hatch)"/>`);
        out.push(`<text x="${x + pad + 4}" y="${y + pad + 12}" font-size="10" fill="${C.ink3}">${num}</text>`);
      }
      if (runStart !== null && day >= runStart && day <= end) {
        out.push(`<rect x="${x + 1.5}" y="${y + 1.5}" width="${CELL - 3}" height="${CELL - 3}" rx="4" fill="none" stroke="${C.run}" stroke-width="3"/>`);
      }
      const w = witness.get(key);
      if (w) {
        const px = x + CELL - 10;
        const py = y + CELL - 10;
        out.push(
          w.unlit > 0
            ? `<path d="M${px} ${py - 7}L${px + 7} ${py}L${px} ${py + 7}L${px - 7} ${py}Z" fill="${C.witness}" stroke="${C.ink}" stroke-width="1.5"/>`
            : `<circle cx="${px}" cy="${py}" r="5.5" fill="${C.witness}" stroke="${C.ink}" stroke-width="1.5"/>`,
        );
      }
    }
  }
  if (f.is_test_data) {
    out.push(
      `<text x="${TIMELINE_WIDTH / 2}" y="${height / 2}" font-size="62" font-weight="600" fill="${C.ink}" fill-opacity="0.09" text-anchor="middle" transform="rotate(-30 ${TIMELINE_WIDTH / 2} ${height / 2})">TEST DATA</text>`,
    );
  }
  out.push(`<text x="${LEFT}" y="${height - 12}" font-size="10" fill="${C.ink2}">${notice}</text>`, "</svg>");
  return out.join("");
}
