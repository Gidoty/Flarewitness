import { MapPin, ScrollText } from "lucide-react";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlindSpotScenes } from "@/components/illustrations/blind-spot";
import { GasChart } from "@/components/illustrations/gas-chart";
import { HowItWorks } from "@/components/illustrations/how-it-works";
import { MapView } from "@/components/map/map-view";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { loadCatalogue, loadDataMode, loadStatuses } from "@/lib/data";
import { localePath } from "@/lib/locale-path";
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
  const m = await getTranslations("map");
  const s = await getTranslations("site");
  const [catalogue, statuses, mode] = await Promise.all([loadCatalogue().catch(() => null), loadStatuses(), loadDataMode()]);

  return (
    <>
      <section className="fw-hero">
        <div className="mx-auto grid max-w-page items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#ffd9a8]">{t("eyebrow")}</p>
            <h1 className="mt-3 max-w-3xl text-3xl text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">{t("title")}</h1>
            <p className="mt-5 max-w-xl text-lg text-[#e6e1d3]">{t("lede")}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="fw-btn whitespace-nowrap bg-flame text-ink hover:bg-[#ffa04a] hover:text-ink">
                <Link href={localePath(locale, "/witness")}>
                  <MapPin aria-hidden />
                  {t("ctaReport")}
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost" className="fw-btn whitespace-nowrap border border-white/40 text-white hover:bg-white/10 hover:text-white">
                <Link href={localePath(locale, "/about")}>
                  <ScrollText aria-hidden />
                  {t("ctaMethod")}
                </Link>
              </Button>
            </div>
          </div>
          <BlindSpotScenes />
        </div>
      </section>

      <div className="mx-auto max-w-page space-y-16 px-4 py-10 sm:px-6 sm:py-14">
        <section id="sites" aria-labelledby="sites-title" className="scroll-mt-24">
          <h2 id="sites-title" className="text-2xl sm:text-3xl">{t("sitesTitle")}</h2>
          <p className="mt-2 max-w-2xl text-ink-2">{t("mapLede")}</p>
          <div className="mt-6">
            {catalogue && statuses && catalogue.sites.length > 0 ? (
              <MapView
                locale={locale}
                mode={mode}
                area={parseArea(query.area)}
                show={parseShow(query.show)}
                sites={catalogue.sites.map((site) => ({
                  id: site.site_id,
                  title: siteName(site, s, m).title,
                  state: m(`state.${site.state}`),
                  stateKey: site.state as "Rivers" | "Bayelsa",
                  lat: site.lat,
                  lon: site.lon,
                  status: statuses.byId.get(site.site_id) ?? "none",
                }))}
              />
            ) : (
              <EmptyState title={t("emptyTitle")}>{t("emptyBody")}</EmptyState>
            )}
          </div>
        </section>

        <section aria-labelledby="how-title">
          <h2 id="how-title" className="text-2xl sm:text-3xl">{t("howTitle")}</h2>
          <p className="mt-2 max-w-2xl text-ink-2">{t("howLede")}</p>
          <div className="mt-6"><HowItWorks /></div>
        </section>

        <section aria-labelledby="why-title" className="grid items-center gap-8 rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8 lg:grid-cols-[1fr_1fr] lg:gap-14">
          <div>
            <h2 id="why-title" className="text-2xl sm:text-3xl">{t("whyTitle")}</h2>
            <p className="mt-4 text-ink-2">{t("whyBody")}</p>
            <p className="mt-3 text-ink-2">{t("whyBody2")}</p>
          </div>
          <GasChart />
        </section>

        <section aria-labelledby="report-title" className="flex flex-col items-start justify-between gap-5 rounded-xl bg-teal-deep p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 id="report-title" className="text-xl text-white sm:text-2xl">{t("reportTitle")}</h2>
            <p className="mt-2 max-w-xl text-[#e6e1d3]">{t("reportBody")}</p>
          </div>
          <Button asChild size="lg" className="fw-btn shrink-0 bg-flame text-ink hover:bg-[#ffa04a] hover:text-ink">
            <Link href={localePath(locale, "/witness")}><MapPin aria-hidden />{t("ctaReport")}</Link>
          </Button>
        </section>
      </div>
    </>
  );
}
