import { MapPin, ScrollText } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OutlineMap } from "@/components/ui/outline-map";
import { Notice } from "@/components/ui/notice";
import { StatusLegend } from "@/components/ui/status-legend";
import Link from "next/link";
import { localePath } from "@/lib/locale-path";
import { MapView } from "@/components/map/map-view";
import { loadCatalogue, loadDataMode } from "@/lib/data";
import { parseArea, parseShow } from "@/lib/render/map";
import { siteName } from "@/lib/site-name";

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ show?: string; area?: string }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const e = await getTranslations("estimate");
  const m = await getTranslations("map");
  const s = await getTranslations("site");
  const catalogue = await loadCatalogue().catch(() => null);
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
          {catalogue && catalogue.sites.length > 0 ? (
            <div className="mt-4 space-y-4">
              {catalogue.isTestData ? <Notice variant="estimate" title={m("testBanner")}>{m("testBannerBody")}</Notice> : null}
              <p className="max-w-2xl text-ink-2">{m("lede")}</p>
              <MapView
                locale={locale}
                mode={mode}
                area={parseArea(query.area)}
                show={parseShow(query.show)}
                sites={catalogue.sites
                  .map((site) => ({ id: site.site_id, title: siteName(site, s, m).title, code: site.site_id, state: m(`state.${site.state}`), lat: site.lat, lon: site.lon }))
                  .sort((x, y) => x.title.localeCompare(y.title))}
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
