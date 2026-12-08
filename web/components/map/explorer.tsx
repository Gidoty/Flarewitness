"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusMark } from "@/components/ui/marks";
import { Notice } from "@/components/ui/notice";
import { noticeText, type DataMode } from "@/components/ui/source-notice";
import { TestWatermark } from "@/components/ui/test-watermark";
import type { Status } from "@/lib/status";

const SiteMap = dynamic(() => import("./site-map"), { ssr: false, loading: () => null });

export type ExplorerSite = {
  id: string;
  title: string; // display name: "Near Port Harcourt" or "Flare site fw..."
  code: string | null; // site code, shown small beneath a place name
  lat: number;
  lon: number;
  state: string;
  status: Status;
  statusLabel: string;
  rate: number | null;
  href: string;
};

export type ExplorerLabels = {
  filterLabel: string;
  filterAll: string;
  filterDrop: string;
  filterCorroborated: string;
  count: string; // "{shown} of {total} sites"
  none: string;
  mapLabel: string;
  listLabel: string;
  loadingMap: string;
  mapError: string;
  open: string;
  rate: string; // "Detected on {pct}% of observable nights"
  noRate: string;
  siteCode: string; // "Site code {id}"
  attribution: string;
  zoomIn: string;
  zoomOut: string;
  cluster: string;
};

type Filter = "all" | "drop" | "corroborated";

function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

export function Explorer({ sites, labels, mode }: { sites: ExplorerSite[]; labels: ExplorerLabels; mode: DataMode }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [mapShown, setMapShown] = useState(false);

  const visible = useMemo(
    () =>
      sites.filter((s) =>
        filter === "all" ? true : filter === "drop" ? s.status === "drop" || s.status === "corroborated" : s.status === "corroborated",
      ),
    [sites, filter],
  );
  const visibleIds = useMemo(() => new Set(visible.map((s) => s.id)), [visible]);
  const mapSites = useMemo(
    () =>
      sites.map((s) => ({
        id: s.id,
        lat: s.lat,
        lon: s.lon,
        status: s.status,
        label: `${s.title}, ${s.statusLabel}`,
      })),
    [sites],
  );
  const selected = sites.find((s) => s.id === selectedId) ?? null;

  const options: { value: Filter; label: string }[] = [
    { value: "all", label: labels.filterAll },
    { value: "drop", label: labels.filterDrop },
    { value: "corroborated", label: labels.filterCorroborated },
  ];

  return (
    <div>
      <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <legend className="mb-2 text-sm font-semibold text-ink sm:mb-0 sm:mr-3 sm:float-left">{labels.filterLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label
              key={o.value}
              className="flex min-h-11 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-4 text-sm has-[:checked]:border-action has-[:checked]:bg-action-soft has-[:checked]:font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action"
            >
              <input
                type="radio"
                name="site-filter"
                value={o.value}
                checked={filter === o.value}
                onChange={() => setFilter(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 text-sm text-ink-2" role="status">
        {fill(labels.count, { shown: visible.length, total: sites.length })}
      </p>

      {mapFailed ? (
        <Notice variant="info" className="mt-4">{labels.mapError}</Notice>
      ) : (
        <figure className="mt-4">
          <div
            role="group"
            aria-label={labels.mapLabel}
            className="relative h-[360px] overflow-hidden rounded-md border border-line-strong bg-sunken sm:h-[480px]"
          >
            {!mapShown ? (
              <p className="absolute inset-0 grid place-items-center text-sm text-ink-2" aria-live="polite">{labels.loadingMap}</p>
            ) : null}
            {mode === "test" ? <TestWatermark /> : null}
            <SiteMap
              sites={mapSites}
              visibleIds={visibleIds}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onReady={() => setMapShown(true)}
              onFail={() => setMapFailed(true)}
              attribution={labels.attribution}
              zoomIn={labels.zoomIn}
              zoomOut={labels.zoomOut}
              clusterLabel={labels.cluster}
            />
          </div>
          <figcaption className="mt-2 text-xs text-ink-3">{noticeText(mode)}</figcaption>
        </figure>
      )}

      {selected ? (
        <div className="mt-4 flex flex-col gap-3 rounded-md border border-action bg-surface p-4 sm:flex-row sm:items-center sm:justify-between" role="status">
          <div className="flex items-center gap-3">
            <StatusMark status={selected.status} size={24} />
            <p>
              <span className="block font-semibold">{selected.title}</span>
              {selected.code ? <span className="block text-xs text-ink-3">{fill(labels.siteCode, { id: selected.code })}</span> : null}
              <span className="block text-sm text-ink-2">{selected.statusLabel}</span>
            </p>
          </div>
          <Link href={selected.href} className="inline-flex min-h-11 items-center justify-center rounded-md bg-action px-5 text-sm font-semibold text-on-action hover:bg-action-hover">
            {labels.open}
          </Link>
        </div>
      ) : null}

      <h3 className="mt-8 text-xl">{labels.listLabel}</h3>
      {visible.length === 0 ? (
        <p className="mt-3 text-ink-2">{labels.none}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
          {visible.map((s) => (
            <li key={s.id}>
              <Link
                href={s.href}
                className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action"
              >
                <StatusMark status={s.status} size={22} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{s.title}</span>
                  {s.code ? <span className="block text-xs text-ink-3">{fill(labels.siteCode, { id: s.code })}</span> : null}
                  <span className="block text-sm text-ink-2">
                    {s.state} · {s.statusLabel}
                  </span>
                </span>
                <span className="hidden text-right text-sm text-ink-2 sm:block">
                  {s.rate === null ? labels.noRate : fill(labels.rate, { pct: Math.round(s.rate * 100) })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
