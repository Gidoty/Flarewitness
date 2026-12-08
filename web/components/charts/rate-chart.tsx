"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StatusMark } from "@/components/ui/marks";
import { STATUS_COLOR, type Status } from "@/lib/status";

export type ChartMonth = {
  month: string; // YYYY-MM
  rate: number;
  lo: number;
  hi: number;
  baseLo: number | null;
  baseHi: number | null;
  detected: number;
  observable: number;
  status: Status;
  statusLabel: string;
};

export type ChartLabels = {
  ariaLabel: string; // summary for screen readers
  yAxis: string; // "Share of observable nights"
  baseline: string;
  reading: string; // "Reading for {month}"
  selectHint: string;
  detected: string; // "{d} of {o} observable nights detected"
  interval: string; // "95% interval {lo}% to {hi}%"
  intervalLegend: string;
  scrollHint: string;
  statusKey: { status: Status; label: string }[];
};

const MIN_COL = 44;
const LEFT = 44;
const RIGHT = 12;
const TOP = 14;
const BOTTOM = 40;
const H = 270;

function monthIndex(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return y * 12 + (mo - 1);
}
function monthName(m: string, style: "short" | "long") {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-GB", { month: style, year: style === "long" ? "numeric" : undefined, timeZone: "UTC" });
}
function fill(t: string, v: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
}

/**
 * Monthly detection rate: one dot per month with a 95% interval, over the site's own 12-month range.
 * One axis, 0 to 100%. Months with no published row are left as gaps, never drawn as zero.
 * Each month is a focusable control so the figure works with a keyboard and by touch.
 */
export function RateChart({ months, labels }: { months: ChartMonth[]; labels: ChartLabels }) {
  const [selected, setSelected] = useState<string>(months[months.length - 1]?.month ?? "");
  const scroller = useRef<HTMLDivElement>(null);

  const { first, slots } = useMemo(() => {
    const first = monthIndex(months[0].month);
    const last = monthIndex(months[months.length - 1].month);
    return { first, slots: last - first + 1 };
  }, [months]);
  const byIndex = useMemo(() => new Map(months.map((m) => [monthIndex(m.month) - first, m])), [months, first]);

  const [boxWidth, setBoxWidth] = useState(0);
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxWidth(el.clientWidth));
    ro.observe(el);
    setBoxWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const minW = LEFT + RIGHT + slots * MIN_COL;
  const W = Math.max(minW, boxWidth);
  const COL = (W - LEFT - RIGHT) / slots;
  const plotH = H - TOP - BOTTOM;
  const y = (v: number) => TOP + (1 - v) * plotH;
  const x = (i: number) => LEFT + i * COL + COL / 2;

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [W]);

  const current = months.find((m) => m.month === selected) ?? null;

  function move(i: number, dir: -1 | 1) {
    for (let j = i + dir; j >= 0 && j < slots; j += dir) {
      const m = byIndex.get(j);
      if (m) {
        setSelected(m.month);
        scroller.current?.querySelector<SVGGElement>(`[data-month="${m.month}"]`)?.focus();
        return;
      }
    }
  }

  return (
    <div>
      <div
        ref={scroller}
        className="overflow-x-auto rounded-md border border-line bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-action"
        tabIndex={0}
        role="group"
        aria-label={labels.ariaLabel}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" role="presentation">
          {/* gridlines and y axis */}
          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={W - RIGHT} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth={v === 0 ? 1.5 : 1} />
              <text x={LEFT - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-2)">{Math.round(v * 100)}%</text>
            </g>
          ))}
          {/* baseline band, one slot per month */}
          {months.map((m) => {
            if (m.baseLo === null || m.baseHi === null) return null;
            const i = monthIndex(m.month) - first;
            return (
              <rect key={`b${m.month}`} x={LEFT + i * COL + 1} y={y(m.baseHi)} width={COL - 2} height={Math.max(2, y(m.baseLo) - y(m.baseHi))} fill="var(--color-action-soft)" stroke="var(--color-action)" strokeOpacity="0.35" strokeWidth="1" rx="2" />
            );
          })}
          {/* x labels */}
          {Array.from({ length: slots }, (_, i) => {
            const idx = first + i;
            const mo = idx % 12;
            const yr = Math.floor(idx / 12);
            const key = `${yr}-${String(mo + 1).padStart(2, "0")}`;
            return (
              <g key={key}>
                <text x={x(i)} y={H - 20} textAnchor="middle" fontSize="12" fill="var(--color-ink-2)">{monthName(key, "short")}</text>
                {mo === 0 || i === 0 ? <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-ink)">{yr}</text> : null}
              </g>
            );
          })}
          {/* months */}
          {Array.from({ length: slots }, (_, i) => {
            const m = byIndex.get(i);
            if (!m) return null;
            const isSel = m.month === selected;
            const aria = `${monthName(m.month, "long")}: ${fill(labels.detected, { d: m.detected, o: m.observable })}. ${fill(labels.interval, { lo: Math.round(m.lo * 100), hi: Math.round(m.hi * 100) })}. ${m.statusLabel}.`;
            return (
              <g
                key={m.month}
                data-month={m.month}
                role="button"
                tabIndex={0}
                aria-label={aria}
                aria-pressed={isSel}
                onClick={() => setSelected(m.month)}
                onFocus={() => setSelected(m.month)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") { e.preventDefault(); move(i, 1); }
                  else if (e.key === "ArrowLeft") { e.preventDefault(); move(i, -1); }
                }}
                className="cursor-pointer outline-none [&:focus-visible_.hit]:stroke-[var(--color-action)] [&:focus-visible_.hit]:stroke-[3]"
              >
                <rect className="hit" x={LEFT + i * COL} y={TOP} width={COL} height={plotH + 4} rx="4" fill={isSel ? "var(--color-action-soft)" : "transparent"} fillOpacity={isSel ? 0.7 : 1} stroke="none" />
                <line x1={x(i)} x2={x(i)} y1={y(m.hi)} y2={y(m.lo)} stroke="var(--color-ink-2)" strokeWidth="2" strokeLinecap="round" />
                <line x1={x(i) - 4} x2={x(i) + 4} y1={y(m.hi)} y2={y(m.hi)} stroke="var(--color-ink-2)" strokeWidth="2" strokeLinecap="round" />
                <line x1={x(i) - 4} x2={x(i) + 4} y1={y(m.lo)} y2={y(m.lo)} stroke="var(--color-ink-2)" strokeWidth="2" strokeLinecap="round" />
                <g transform={`translate(${x(i) - 11},${y(m.rate) - 11})`} style={{ color: STATUS_COLOR[m.status] }}>
                  <circle cx="11" cy="11" r="11.5" fill="var(--color-surface)" />
                  <StatusMarkInline status={m.status} />
                </g>
              </g>
            );
          })}
        </svg>
      </div>
      {minW > boxWidth && boxWidth > 0 ? <p className="mt-1 text-xs text-ink-3 sm:hidden">{labels.scrollHint}</p> : null}

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-2">
        <span className="flex items-center gap-2"><span aria-hidden className="inline-block h-3 w-6 rounded-sm border border-action/40 bg-action-soft" />{labels.baseline}</span>
        {labels.statusKey.map((k) => (
          <span key={k.status} className="flex items-center gap-2"><StatusMark status={k.status} size={18} />{k.label}</span>
        ))}
        <span className="flex items-center gap-2"><svg width="10" height="18" aria-hidden><line x1="5" x2="5" y1="2" y2="16" stroke="var(--color-ink-2)" strokeWidth="2" strokeLinecap="round" /></svg>{labels.intervalLegend}</span>
      </div>

      <div className="mt-4 rounded-md border border-line bg-surface p-4" aria-live="polite">
        {current ? (
          <>
            <p className="flex items-center gap-2 font-semibold">
              <StatusMark status={current.status} size={20} />
              {fill(labels.reading, { month: monthName(current.month, "long") })}
            </p>
            <p className="mt-1 text-ink-2">{current.statusLabel}</p>
            <p className="mt-1 text-sm text-ink-2">
              {fill(labels.detected, { d: current.detected, o: current.observable })}. {fill(labels.interval, { lo: Math.round(current.lo * 100), hi: Math.round(current.hi * 100) })}.
            </p>
          </>
        ) : (
          <p className="text-ink-2">{labels.selectHint}</p>
        )}
      </div>
    </div>
  );
}

/** The status mark drawn inside the chart's SVG (same shapes as the map and legend). */
function StatusMarkInline({ status }: { status: Status }) {
  const stroke = "var(--color-ink)";
  const fill = STATUS_COLOR[status];
  if (status === "drop") return <path d="M11 2.5 19.5 11 11 19.5 2.5 11Z" fill={fill} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />;
  if (status === "corroborated") return <rect x="3.5" y="3.5" width="15" height="15" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />;
  if (status === "none") return <circle cx="11" cy="11" r="7" fill="var(--color-surface)" stroke={stroke} strokeWidth="1.5" strokeDasharray="2.4 2.4" />;
  return <circle cx="11" cy="11" r="7" fill={fill} stroke={stroke} strokeWidth="1.5" />;
}
