import { MapPin, ScrollText } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OutlineMap } from "@/components/ui/outline-map";
import { Notice } from "@/components/ui/notice";
import { StatusLegend } from "@/components/ui/status-legend";
import Link from "next/link";
import { localePath } from "@/lib/locale-path";
import { Explorer } from "@/components/map/explorer";
import { loadDataMode, loadOverview } from "@/lib/data";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const e = await getTranslations("estimate");
  const m = await getTranslations("map");
  const st = await getTranslations("status");
  const s = await getTranslations("site");
  const overview = await loadOverview().catch(() => null);
  const mode = await loadDataMode();

  return (
    <>
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-page items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 md:grid-cols-[1.35fr_1fr]">
          <div>
            <h1 className="max-w-3xl text-2xl sm:text-4xl">{t("title")}</h1>
            <p className="mt-4 max-w-2xl text-lg text-ink-2">{t("lede")}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href={localePath(locale, "/witness")}>
                  <MapPin aria-hidden />
                  {t("ctaReport")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={localePath(locale, "/about")}>
                  <ScrollText aria-hidden />
                  {t("ctaMethod")}
                </Link>
              </Button>
            </div>
          </div>
          <div className="hidden md:block">
            <OutlineMap />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-page space-y-12 px-4 py-8 sm:px-6">
        <Notice variant="estimate" title={e("label")}>
          <p>{e("body")}</p>
          <Link
            href={localePath(locale, "/about")}
            className="inline-flex min-h-11 items-center font-semibold"
          >
            {e("link")}
          </Link>
        </Notice>

        <section aria-labelledby="sites-title">
          <h2 id="sites-title" className="text-xl">
            {t("sitesTitle")}
          </h2>
          {overview && overview.sites.length > 0 ? (
            <div className="mt-4 space-y-4">
              {overview.isTestData ? <Notice variant="estimate" title={m("testBanner")}>{m("testBannerBody")}</Notice> : null}
              <p className="max-w-2xl text-ink-2">{m("lede")}</p>
              <Explorer
                mode={mode}
                sites={overview.sites.map(({ site, status, rate }) => ({
                  id: site.site_id,
                  title: site.nearest_place ? s("nearPlace", { place: site.nearest_place }) : s("title", { id: site.site_id }),
                  code: site.nearest_place ? site.site_id : null, lat: site.lat, lon: site.lon, state: m(`state.${site.state}`), status,
                  statusLabel: st(`${status}.label`), rate, href: localePath(locale, `/sites/${site.site_id}`),
                }))}
                labels={{
                  filterLabel: m("filterLabel"), filterAll: m("filterAll"), filterDrop: m("filterDrop"), filterCorroborated: m("filterCorroborated"),
                  count: m("count"), none: m("none"), mapLabel: m("mapLabel"), listLabel: m("listLabel"), loadingMap: m("loadingMap"),
                  mapError: m("mapError"), open: m("open"), rate: m("rate"), noRate: m("noRate"), siteCode: s("siteCode", { id: "{id}" }),
                  attribution: m("attribution"), zoomIn: m("zoomIn"), zoomOut: m("zoomOut"), cluster: m("cluster"),
                }}
              />
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState title={t("emptyTitle")}>{t("emptyBody")}</EmptyState>
            </div>
          )}
        </section>

        <section aria-labelledby="legend-title">
          <h2 id="legend-title" className="text-xl">
            {t("legendTitle")}
          </h2>
          <p className="mt-2 max-w-2xl text-ink-2">{t("legendLede")}</p>
          <div className="mt-4">
            <StatusLegend />
          </div>
        </section>
      </div>
    </>
  );
}
