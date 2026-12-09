import { ArrowLeft, Download, FileText, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StatusMark } from "@/components/ui/marks";
import { EstimateLine } from "@/components/ui/estimate-line";
import { LegendKey } from "@/components/ui/key-marks";
import { SourceNotice } from "@/components/ui/source-notice";
import { WitnessBars } from "@/components/illustrations/witness-bars";
import { loadSiteIds, loadSiteMeta, loadSiteNights, loadSourceName } from "@/lib/data";
import { PARAMETERS } from "@/lib/generated/parameters";
import { routing } from "@/i18n/routing";
import { localePath } from "@/lib/locale-path";
import { timelineSize } from "@/lib/render/timeline";
import { siteName } from "@/lib/site-name";

export async function generateStaticParams() {
  const ids = await loadSiteIds();
  return routing.locales.flatMap((locale) => ids.map((siteId) => ({ locale, siteId })));
}

export async function generateMetadata({ params }: { params: Promise<{ siteId: string }> }): Promise<Metadata> {
  const { siteId } = await params;
  return { title: `Flare site ${siteId}`, description: "Nightly satellite timeline, community reports and operator figure for one flare site. Estimates, not verified." };
}

function fill(t: string, v: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
}
function longDate(iso: string) {
  const [y, mo, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export default async function SitePage({ params }: { params: Promise<{ locale: string; siteId: string }> }) {
  const { locale, siteId } = await params;
  setRequestLocale(locale);
  const [site, data] = await Promise.all([loadSiteMeta(siteId), loadSiteNights(siteId)]);
  if (!site || !data) notFound();
  const t = await getTranslations("site");
  const m = await getTranslations("map");
  const st = await getTranslations("status");

  const mode = data.is_test_data ? "test" : "real";
  const name = siteName(site, t, m);
  const placeSource = await loadSourceName(site.nearest_place_source_id);
  const status = data.status;
  const runLine =
    status === "drop" || status === "corroborated"
      ? fill(t("runLine"), { n: data.run_nights, since: data.run_since ? longDate(data.run_since) : "" })
      : status === "normal"
        ? t("runNone")
        : "";
  const sum = (k: "reports" | "unlit" | "smell" | "black_smoke" | "loud") => data.witness.reduce((a, w) => a + w[k], 0);
  const total = sum("reports");
  const anyOperator = data.operator_reported_mcm !== null;
  const tall = timelineSize(data.window_start, data.as_of, "tall");
  const wide = timelineSize(data.window_start, data.as_of, "wide");
  const alt = fill(t("timelineAlt"), { date: longDate(data.as_of), run: runLine });
  const legend = ["detected", "not_detected", "not_observable", "witness", "unlit", "run"] as const;
  const legendLabel: Record<(typeof legend)[number], string> = {
    detected: t("legendDetected"),
    not_detected: t("legendNotDetected"),
    not_observable: t("legendNotObservable"),
    witness: t("legendWitness"),
    unlit: t("legendUnlit"),
    run: t("legendRun"),
  };
  const card = "rounded-lg border border-line bg-surface p-5 shadow-card";

  return (
    <div className="mx-auto max-w-page px-4 py-6 sm:px-6 sm:py-10">
      <Link href={localePath(locale, "/")} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-action underline underline-offset-2">
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>

      <header className="mt-2">
        <h1 className="text-3xl sm:text-4xl">{name.title}</h1>
        <p className="mt-2 text-ink-2">{m(`state.${site.state}`)}</p>
        <p className="mt-1 text-sm text-ink-3">
          {fill(t("coords"), { coords: name.coords })} {fill(t("siteCode"), { id: site.site_id })}.{" "}
          {site.nearest_place
            ? t("placeSource", { source: placeSource ?? "gazetteer" })
            : t("placeUnknown", { max: PARAMETERS.place_max_km })}
        </p>
        <EstimateLine className="mt-3" />
      </header>

      <div className="mt-6 grid items-start gap-5 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
        <div className="contents lg:block lg:space-y-5">
        <section aria-labelledby="timeline" className={`${card} order-2 lg:order-none`}>
          <h2 id="timeline" className="text-2xl">{t("timelineTitle")}</h2>
          <p className="mt-1 max-w-2xl text-ink-2">{t("timelineLede")}</p>
          <figure className="mt-5">
            <picture>
              <source media="(min-width: 768px)" srcSet={`/api/img/timeline/${siteId}?layout=wide`} width={wide.w} height={wide.h} />
              {/* A plain img inside picture: next/image cannot choose between two server-drawn layouts. */}
              <img
                src={`/api/img/timeline/${siteId}`}
                width={tall.w}
                height={tall.h}
                alt={alt}
                className="mx-auto h-auto w-full max-w-[360px] rounded-md border border-line-strong md:max-w-[650px]"
              />
            </picture>
            <figcaption className="mt-2 text-xs text-ink-3">
              <span className="block">{t("timelineNote")}</span>
              {mode === "real" ? <SourceNotice mode={mode} variant="full" className="mt-1" /> : null}
            </figcaption>
          </figure>
          <ul aria-label={t("keyTitle")} className="mt-5 grid gap-x-6 gap-y-2 border-t border-line pt-4 sm:grid-cols-2 xl:grid-cols-3">
            {legend.map((kind) => (
              <li key={kind} className="flex items-center gap-3 text-sm">
                <LegendKey kind={kind} />
                <span>{legendLabel[kind]}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-2">{t("notObservableNote")}</p>
        </section>
      <section aria-labelledby="operator" className="order-5 grid gap-4 rounded-lg border border-line bg-surface p-5 shadow-card sm:grid-cols-2 lg:order-none">
        <h2 id="operator" className="sr-only">{t("compareTitle")}</h2>
        <p className="flex items-start gap-3 text-sm">
          <FileText aria-hidden className="mt-0.5 size-5 shrink-0 text-action" />
          <span>
            <span className="block font-semibold">{anyOperator ? t("operatorTitle") : t("operatorShort")}</span>
            <span className="block text-ink-2">{anyOperator ? "" : t("operatorBody")}</span>
          </span>
        </p>
        <p className="flex items-start gap-3 text-sm">
          <span aria-hidden className="mt-1 inline-block size-4 shrink-0 rounded-full border-2 border-dashed border-ink-3" />
          <span>
            <span className="block font-semibold">{t("compareShort")}</span>
            <span className="block text-ink-2">{data.discrepancy_level === "comparison_withheld" ? t("compareWhyWithheld") : t("compareWhyNone")}</span>
          </span>
        </p>
      </section>

        </div>

        <div className="contents lg:block lg:space-y-5">
          <section aria-labelledby="status" className={`${card} order-1 lg:order-none`}>
            <h2 id="status" className="text-sm font-semibold text-ink-2">{fill(t("status"), { date: longDate(data.as_of) })}</h2>
            <div className="mt-3 flex gap-3">
              <span className="mt-1 shrink-0"><StatusMark status={status} size={28} /></span>
              <div>
                <p className="text-xl font-semibold leading-snug">{st(`${status}.label`)}</p>
                <p className="mt-1 text-sm text-ink-2">{st(`${status}.description`, { n: PARAMETERS.run_min_nights })}</p>
                {runLine ? <p className="mt-2 text-sm font-semibold">{runLine}</p> : null}
              </div>
            </div>
          </section>

          <section aria-labelledby="packet" className={`${card} order-3 lg:order-none`}>
            <h2 id="packet" className="flex items-center gap-2 text-lg"><Download aria-hidden className="size-5" />{t("packetTitle")}</h2>
            <p className="mt-2 text-sm text-ink-2">{t("packetBody")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
              <a
                href={`/data/packets/${siteId}/${data.as_of}.zip`}
                download
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-action px-4 text-sm font-semibold text-on-action no-underline hover:bg-action-hover hover:text-on-action"
              >
                <Download aria-hidden className="size-4" />
                {fill(t("packetButton"), { date: longDate(data.as_of) })}
              </a>
              <Link className="inline-flex min-h-11 items-center text-sm underline underline-offset-2" href={localePath(locale, "/verify")}>{t("packetVerify")}</Link>
            </div>
          </section>

          <section aria-labelledby="witness" className={`${card} order-4 lg:order-none`}>
            <h2 id="witness" className="flex items-center gap-2 text-lg"><Users aria-hidden className="size-5" />{t("witnessTitle")}</h2>
            {data.witness.length > 0 ? (
              <div className="mt-3">
                {data.is_test_data ? <p className="mb-3 inline-block rounded bg-flame-soft px-2 py-0.5 text-xs font-semibold text-flame-ink">{t("testWitness")}</p> : null}
                <WitnessBars
                  total={total}
                  min={PARAMETERS.public_min_cell}
                  rows={[
                    { key: "unlit", count: sum("unlit") },
                    { key: "smell", count: sum("smell") },
                    { key: "black_smoke", count: sum("black_smoke") },
                    { key: "loud", count: sum("loud") },
                  ]}
                />
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-2">{t("witnessShort")}</p>
            )}
            <p className="mt-3 text-xs text-ink-3">{t("witnessNote")}</p>
          </section>
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-3">{fill(t("source"), { version: data.model_version })}</p>
    </div>
  );
}
