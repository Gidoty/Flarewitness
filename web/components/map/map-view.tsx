import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { noticeText, type DataMode } from "@/components/ui/source-notice";
import { localePath } from "@/lib/locale-path";
import { linkable, mapView, placements, type MapArea, type MapShow } from "@/lib/render/map";
import { cn } from "@/lib/cn";

export type MapListSite = { id: string; title: string; code: string; state: string; lat: number; lon: number };

const pill =
  "inline-flex min-h-11 items-center rounded-md border border-line-strong bg-surface px-4 text-sm hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action";
const pillOn = "border-action bg-action-soft font-semibold";

/**
 * The flare-site map. The picture is drawn on the server (marker status is in the pixels). This
 * component receives site positions only, never a status, so no status reaches the browser as data.
 */
export async function MapView({
  locale, sites, area, show, mode,
}: { locale: string; sites: MapListSite[]; area: MapArea; show: MapShow; mode: DataMode }) {
  const m = await getTranslations({ locale, namespace: "map" });
  const s = await getTranslations({ locale, namespace: "site" });
  const view = mapView(area);
  const placed = placements(sites, area);
  const byId = new Map(sites.map((x) => [x.id, x]));
  const href = (nextShow: MapShow, nextArea: MapArea) => {
    const q = new URLSearchParams();
    if (nextShow !== "all") q.set("show", nextShow);
    if (nextArea !== "all") q.set("area", nextArea);
    const qs = q.toString();
    return `${localePath(locale, "/")}${qs ? `?${qs}` : ""}`;
  };
  const shows: [MapShow, string][] = [["all", m("filterAll")], ["drop", m("filterDrop")], ["unlit", m("filterCorroborated")]];
  const areas: [MapArea, string][] = [["all", m("areaAll")], ["Rivers", m("state.Rivers")], ["Bayelsa", m("state.Bayelsa")]];

  return (
    <div>
      <nav aria-label={m("filterLabel")} className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold">{m("filterLabel")}</span>
        {shows.map(([v, label]) => (
          <Link key={v} href={href(v, area)} scroll={false} aria-current={show === v ? "true" : undefined} className={cn(pill, show === v && pillOn)}>{label}</Link>
        ))}
      </nav>
      <nav aria-label={m("areaLabel")} className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold">{m("areaLabel")}</span>
        {areas.map(([v, label]) => (
          <Link key={v} href={href(show, v)} scroll={false} aria-current={area === v ? "true" : undefined} className={cn(pill, area === v && pillOn)}>{label}</Link>
        ))}
      </nav>
      <figure className="mt-4">
        <div className="relative mx-auto w-full overflow-hidden rounded-md border border-line-strong" style={{ maxWidth: Math.round(view.w) }}>
          <Image
            src={`/api/img/map?area=${area}&show=${show}`}
            width={Math.round(view.w)}
            height={Math.round(view.h)}
            unoptimized
            priority
            alt={m("mapAlt")}
            className="h-auto w-full"
          />
          {linkable(placed, area).map((p) => {
            const site = byId.get(p.id)!;
            return (
              <Link
                key={p.id}
                href={localePath(locale, `/sites/${p.id}`)}
                aria-label={m("linkLabel", { name: site.title })}
                style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
                className="absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline focus-visible:outline-3 focus-visible:outline-action"
              />
            );
          })}
        </div>
        <figcaption className="mt-2 text-xs text-ink-3">
          <span className="block">{m("mapNote")}</span>
          <span className="block">{noticeText(mode)}</span>
        </figcaption>
      </figure>

      <h3 className="mt-8 text-xl">{m("listLabel")}</h3>
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
        {sites.map((x) => (
          <li key={x.id}>
            <Link href={localePath(locale, `/sites/${x.id}`)} className="flex min-h-14 items-center px-4 py-3 hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-action">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{x.title}</span>
                <span className="block text-xs text-ink-3">{s("siteCode", { id: x.code })}</span>
                <span className="block text-sm text-ink-2">{x.state}</span>
              </span>
              <span className="text-sm text-action underline underline-offset-2">{m("open")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
