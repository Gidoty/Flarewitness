"use client";

import { useEffect, useRef, useState } from "react";
import type { Marker, Map as MlMap } from "maplibre-gl";
import { StatusMark } from "@/components/ui/marks";
import { renderToStaticMarkup } from "react-dom/server";
import type { Status } from "@/lib/status";

export type MapSite = { id: string; lat: number; lon: number; status: Status; label: string };

/**
 * Map of flare sites. No third-party tiles are loaded: the background is the Rivers and Bayelsa boundary
 * drawn from one small file, so the map works on slow connections and sends no data to a map provider.
 * Markers are real buttons (44 px targets) so the map can be used with a keyboard.
 */
export default function SiteMap({
  sites,
  visibleIds,
  selectedId,
  onSelect,
  onFail,
  onReady,
  attribution,
  zoomIn,
  zoomOut,
  clusterLabel,
}: {
  sites: MapSite[];
  visibleIds: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFail: () => void;
  onReady: () => void;
  attribution: string;
  zoomIn: string;
  zoomOut: string;
  clusterLabel: string; // "{n} sites. Zoom in."
}) {
  const container = useRef<HTMLDivElement>(null);
  const markers = useRef<Marker[]>([]);
  const mapRef = useRef<MlMap | null>(null);
  const render = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const onSelectRef = useRef(onSelect);
  const liveVisible = useRef<Set<string>>(visibleIds);
  const liveSelected = useRef<string | null>(selectedId);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let map: MlMap | null = null;
    let cancelled = false;
    (async () => {
      try {
        const [maplibregl] = await Promise.all([
          import("maplibre-gl"),
          import("maplibre-gl/dist/maplibre-gl.css"),
        ]);
        if (cancelled || !container.current) return;
        maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
        const m = new maplibregl.Map({
          container: container.current,
          style: {
            version: 8,
            sources: { states: { type: "geojson", data: "/data/boundaries.json" } },
            layers: [
              { id: "bg", type: "background", paint: { "background-color": "#eef2f3" } },
              { id: "fill", type: "fill", source: "states", paint: { "fill-color": "#fbfaf7" } },
              { id: "line", type: "line", source: "states", paint: { "line-color": "#857f70", "line-width": 1.25 } },
            ],
          },
          bounds: [4.85, 4.0, 7.75, 5.9],
          fitBoundsOptions: { padding: 24 },
          minZoom: 6,
          maxZoom: 13,
          maxBounds: [3.5, 3.2, 9, 6.8],
          attributionControl: false,
          dragRotate: false,
          touchPitch: false,
          cooperativeGestures: false,
        });
        map = m;
        m.touchZoomRotate.disableRotation();
        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
        m.addControl(new maplibregl.AttributionControl({ compact: false, customAttribution: attribution }), "bottom-left");
        container.current.querySelectorAll<HTMLButtonElement>(".maplibregl-ctrl-zoom-in").forEach((b) => b.setAttribute("aria-label", zoomIn));
        container.current.querySelectorAll<HTMLButtonElement>(".maplibregl-ctrl-zoom-out").forEach((b) => b.setAttribute("aria-label", zoomOut));
        m.on("error", (e) => {
          if (!cancelled && (e.error as Error | undefined)?.message?.includes("boundaries")) onFail();
        });
        const MIN_GAP = 44; // pixels between marker centres, so 44 px targets never overlap
        mapRef.current = m;
        render.current = () => {
          markers.current.forEach((mk) => mk.remove());
          markers.current = [];
          const groups: { anchor: { x: number; y: number }; members: MapSite[] }[] = [];
          const shown = [...sites].filter((x) => liveVisible.current.has(x.id)).sort((p, q) => (p.id === liveSelected.current ? -1 : q.id === liveSelected.current ? 1 : 0));
          for (const site of shown) {
            const pt = m.project([site.lon, site.lat]);
            const g = groups.find((gr) => Math.hypot(gr.anchor.x - pt.x, gr.anchor.y - pt.y) < MIN_GAP);
            if (g) g.members.push(site);
            else groups.push({ anchor: { x: pt.x, y: pt.y }, members: [site] });
          }
          for (const g of groups) {
            const el = document.createElement("button");
            el.type = "button";
            const first = g.members[0];
            if (g.members.length === 1) {
              el.className = "fw-marker";
              el.setAttribute("aria-label", first.label);
              el.dataset.selected = first.id === liveSelected.current ? "true" : "false";
              el.innerHTML = renderToStaticMarkup(<StatusMark status={first.status} size={26} />);
              el.addEventListener("click", () => onSelectRef.current(first.id));
              markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([first.lon, first.lat]).addTo(m));
            } else {
              el.className = "fw-cluster";
              el.setAttribute("aria-label", clusterLabel.replace("{n}", String(g.members.length)));
              el.textContent = String(g.members.length);
              el.addEventListener("click", () => {
                const b = new maplibregl.LngLatBounds();
                g.members.forEach((x) => b.extend([x.lon, x.lat]));
                m.fitBounds(b, { padding: 60, maxZoom: 13, duration: 400 });
              });
              markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([first.lon, first.lat]).addTo(m));
            }
          }
        };
        m.on("zoomend", () => render.current());
        m.on("moveend", () => render.current());
        render.current();
        setReady(true);
        onReady();
      } catch {
        if (!cancelled) onFail();
      }
    })();
    return () => {
      cancelled = true;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      map?.remove();
    };
    // The map is created once. Sites are fixed for the lifetime of the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    liveVisible.current = visibleIds;
    liveSelected.current = selectedId;
    if (ready) render.current();
  }, [ready, visibleIds, selectedId]);

  return <div ref={container} className="h-full w-full" />;
}
