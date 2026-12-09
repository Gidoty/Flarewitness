import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EstimateLine } from "@/components/ui/estimate-line";
import { StatusMark } from "@/components/ui/marks";
import { noticeText, type DataMode } from "@/components/ui/source-notice";
import { cn } from "@/lib/cn";
import { localePath } from "@/lib/locale-path";
import { linkable, mapView, placements, type MapArea, type MapShow } from "@/lib/render/map";
import { STATUSES, type Status } from "@/lib/status";

export type MapListSite = { id: string; title: string; state: string; stateKey: "Rivers" | "Bayelsa"; lat: number; lon: number; status: Status };

const pill =
  "inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-sm hover:bg-sunken focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action";
const pillOn = "border-action bg-action text-on-action font-semibold hover:bg-action-hover";
const RANK: Record<Status, number> = { corroborated: 0, drop: 1, normal: 2, none: 3 };
const shown = (status: Status, show: MapShow) =>
  show === "all" ? true : show === "drop" ? status === "drop" || status === "corroborated" : status === "corroborated";

/**
 * The flare-site map with its legend, status counts and site cards. The picture is drawn on the server
 * (marker status is in the pixels). Status appears in the page only as a text label on each card and in
 * the counts: these are our derived flags for the latest night, never nightly values.
 */
export async function MapView({
  locale, sites, area, show, mode,
}: { locale: string; sites: MapListSite[]; area: MapArea; show: MapShow; mode: DataMode }) {
  const m = await getTranslations({ locale, namespace: "map" });
  const h = await getTranslations({ locale, namespace: "home" });
  const st = await getTranslations({ locale, namespace: "status" });
  const view = mapView(area);
  const inArea = sites.filter((x) => area === "all" || x.stateKey === area);
  const placed = placements(inArea, area);
  const byId = new Map(sites.map((x) => [x.id, x]));
  const cards = inArea.filter((x) => shown(x.status, show)).sort((a, b) => RANK[a.status] - RANK[b.status] || a.title.localeCompare(b.title));
  const count = (s: Status) => inArea.filter((x) => x.status === s).length;
  const href = (nextShow: MapShow, nextArea: MapArea) => {
    const q = new URLSearchParams();
    if (nextShow !== "all") q.set("show", nextShow);
    if (nextArea !== "all") q.set("area", nextArea);
    const qs = q.toString();
    return `${localePath(locale, "/")}${qs ? `?${qs}#sites` : "#sites"}`;
  };
  const shows: [MapShow, string][] = [["all", m("filterAll")], ["drop", m("filterDrop")], ["unlit", m("filterCorroborated")]];
  const areas: [MapArea, string][] = [["all", m("areaAll")], ["Rivers", m("state.Rivers")], ["Bayelsa", m("state.Bayelsa")]];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <nav aria-label={m("filterLabel")} className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold">{m("filterLabel")}</span>
          {shows.map(([v, label]) => (
            <Link key={v} href={href(v, area)} scroll={false} aria-current={show === v ? "true" : undefined} className={cn(pill, show === v && pillOn)}>{label}</Link>
          ))}
        </nav>
        <nav aria-label={m("areaLabel")} className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold">{m("areaLabel")}</span>
          {areas.map(([v, label]) => (
            <Link key={v} href={href(show, v)} scroll={false} aria-current={area === v ? "true" : undefined} className={cn(pill, area === v && pillOn)}>{label}</Link>
          ))}
        </nav>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <figure>
          <div className="relative w-full overflow-hidden rounded-lg border border-line-strong bg-surface">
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
          {mode === "real" ? <figcaption className="mt-2 text-xs text-ink-3">{noticeText(mode)}</figcaption> : null}
        </figure>

        <aside aria-labelledby="counts-title" className="space-y-4 self-start rounded-lg border border-line bg-surface p-5 shadow-card">
          <div>
            <h3 id="counts-title" className="text-lg">{h("countsTitle")}</h3>
            <p className="mt-1 text-sm text-ink-2">{h("sitesCount", { n: inArea.length })}</p>
          </div>
          <ul className="space-y-3">
            {STATUSES.map((s) => (
              <li key={s} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0"><StatusMark status={s} size={24} /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{st(`${s}.label`)}</span>
                    <span className="text-lg font-semibold tabular-nums">{count(s)}</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line pt-3 text-xs text-ink-3">{h("countsNote")}</p>
          <EstimateLine />
        </aside>
      </div>

      <h3 className="mt-10 text-xl">{h("cardsTitle")}</h3>
      {cards.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((x) => (
            <li key={x.id}>
              <Link
                href={localePath(locale, `/sites/${x.id}`)}
                className="flex h-full min-h-24 flex-col justify-between gap-3 rounded-lg border border-line bg-surface p-4 text-ink no-underline shadow-card transition-colors hover:border-action hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
              >
                <span>
                  <span className="block font-semibold leading-snug">{x.title}</span>
                  <span className="block text-sm text-ink-3">{x.state}</span>
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <StatusMark status={x.status} size={20} />
                  <span className={cn(x.status === "corroborated" || x.status === "drop" ? "font-semibold" : "text-ink-2")}>{st(`${x.status}.label`)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg border border-line bg-surface p-4 text-ink-2">{h("cardsEmpty")}</p>
      )}
    </div>
  );
}
