import { ArrowLeft, Users, FileText, Scale, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RateChart, type ChartMonth } from "@/components/charts/rate-chart";
import { StatusMark } from "@/components/ui/marks";
import { Notice } from "@/components/ui/notice";
import { SourceNotice } from "@/components/ui/source-notice";
import { TestWatermark } from "@/components/ui/test-watermark";
import { loadSite, loadSiteIds, loadSourceName, statusOf } from "@/lib/data";
import { routing } from "@/i18n/routing";
import { localePath } from "@/lib/locale-path";
import { monthStatus } from "@/lib/status";
import { siteName } from "@/lib/site-name";

export async function generateStaticParams() {
  const ids = await loadSiteIds();
  return routing.locales.flatMap((locale) => ids.map((siteId) => ({ locale, siteId })));
}

export async function generateMetadata({ params }: { params: Promise<{ siteId: string }> }): Promise<Metadata> {
  const { siteId } = await params;
  return { title: `Flare site ${siteId}`, description: "Monthly satellite record, community reports and operator figure for one flare site. Estimates, not verified." };
}

function fill(t: string, v: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
}
function longMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
const pct = (v: number) => `${Math.round(v * 100)}%`;

export default async function SitePage({ params }: { params: Promise<{ locale: string; siteId: string }> }) {
  const { locale, siteId } = await params;
  setRequestLocale(locale);
  const data = await loadSite(siteId);
  if (!data) notFound();
  const t = await getTranslations("site");
  const m = await getTranslations("map");
  const st = await getTranslations("status");
  const e = await getTranslations("estimate");

  const { site, months, asOf } = data;
  const mode = data.isTestData ? "test" : "real";
  const placeSource = await loadSourceName(site.nearest_place_source_id);
  const latestWitness = months.find((x) => x.month === asOf)?.witness;
  const { status, month: latest } = statusOf(months, asOf);

  const chartMonths: ChartMonth[] = months.map((x) => {
    const s = monthStatus(x);
    return {
      month: x.month, rate: x.rate, lo: x.rate_lo, hi: x.rate_hi, baseLo: x.baseline_lo, baseHi: x.baseline_hi,
      detected: x.nights_detected, observable: x.nights_observable_est, status: s, statusLabel: st(`${s}.label`),
    };
  });
  const keyWithWithheld = months.some((x) => x.discrepancy_level === "comparison_withheld");
  const anyOperator = months.some((x) => x.operator_reported_mcm !== null);

  return (
    <div className="relative">
    {data.isTestData ? <TestWatermark /> : null}
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-12">
      <Link href={localePath(locale, "/")} className="inline-flex min-h-11 items-center gap-2 text-sm text-action underline underline-offset-2">
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>

      {data.isTestData ? (
        <Notice variant="estimate" className="mt-4" title={m("testBanner")}>{m("testBannerBody")}</Notice>
      ) : null}

      <header className="mt-6 max-w-3xl">
        <h1 className="text-3xl">{siteName(site, t, m).title}</h1>
        <p className="mt-1 text-sm text-ink-3">{fill(t("siteCode"), { id: site.site_id })}</p>
        <p className="mt-2 text-lg text-ink-2">
          {m(`state.${site.state}`)}. {site.lat.toFixed(2)}°N, {site.lon.toFixed(2)}°E.
        </p>
        <p className="mt-1 text-sm text-ink-3">{t("position")}{site.nearest_place ? ` ${t("placeSource", { source: placeSource ?? "gazetteer", distance: site.nearest_place_km ?? 0 })}` : ` ${t("placeUnknown")}.`}</p>
      </header>

      <Notice variant="estimate" className="mt-6 max-w-3xl" title={e("label")}>
        <p>{e("body")}</p>
        <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href={localePath(locale, "/about")}>{e("link")}</Link>
      </Notice>

      <section aria-labelledby="status" className="mt-8 max-w-3xl rounded-md border border-line bg-surface p-5">
        <h2 id="status" className="text-sm font-semibold text-ink-2">{fill(t("status"), { month: longMonth(asOf) })}</h2>
        <div className="mt-3 flex gap-3">
          <span className="mt-0.5 shrink-0"><StatusMark status={status} size={28} /></span>
          <div>
            <p className="text-xl font-semibold">{st(`${status}.label`)}</p>
            <p className="mt-1 text-ink-2">{st(`${status}.description`)}</p>
            {latest ? (
              <p className="mt-2 text-sm text-ink-2">
                {t(`confidence.${latest.confidence}`)}
                {latest.caveats.length ? `. ${latest.caveats.map((c) => t(`caveat.${c}`)).join(". ")}` : ""}.
              </p>
            ) : null}
          </div>
        </div>
      </section>


      <section aria-labelledby="packet" className="mt-8 max-w-3xl rounded-md border border-line bg-surface p-5">
        <h2 id="packet" className="flex items-center gap-2 text-lg"><Download aria-hidden className="size-5" />{t("packetTitle")}</h2>
        <p className="mt-2 text-ink-2">{t("packetBody")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <a
            href={`/data/packets/${siteId}/${asOf}.zip`}
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-4 font-semibold text-surface"
          >
            <Download aria-hidden className="size-4" />
            {fill(t("packetButton"), { month: longMonth(asOf) })}
          </a>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={localePath(locale, "/verify")}>{t("packetVerify")}</Link>
        </div>
      </section>

      <section aria-labelledby="chart" className="mt-10">
        <h2 id="chart" className="text-2xl">{t("chartTitle")}</h2>
        <p className="mt-2 max-w-3xl text-ink-2">{t("chartLede")}</p>
        <div className="mt-4 max-w-4xl">
          <RateChart
            months={chartMonths}
            labels={{
              ariaLabel: t("chartAria"), yAxis: t("chartTitle"), baseline: t("baseline"), reading: t("reading"), selectHint: t("selectHint"),
              detected: t("detected"), interval: t("interval"), intervalLegend: t("intervalLegend"), scrollHint: t("scrollHint"),
              statusKey: (["normal", "drop", "corroborated", "none"] as const).map((k) => ({ status: k, label: st(`${k}.label`) })),
            }}
          />
        </div>
        <SourceNotice mode={mode} className="mt-3" />
      </section>

      <section aria-labelledby="table" className="mt-10">
        <h2 id="table" className="text-2xl">{t("tableTitle")}</h2>
        <div role="region" tabIndex={0} aria-label={t("tableTitle")} className="mt-4 max-w-4xl overflow-x-auto rounded-md border border-line bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-action">
          <table className="w-full min-w-[480px] text-left text-sm">
            <caption className="sr-only">{t("chartTitle")}</caption>
            <thead className="border-b border-line bg-sunken text-ink-2">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">{t("colMonth")}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t("colDetected")}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t("colRate")}</th>
                <th scope="col" className="px-4 py-3 font-semibold">{t("colStatus")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...months].reverse().map((x) => {
                const s = monthStatus(x);
                return (
                  <tr key={x.month}>
                    <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold">{longMonth(x.month)}</th>
                    <td className="px-4 py-3">{fill(t("nights"), { d: x.nights_detected, o: x.nights_observable_est })}</td>
                    <td className="px-4 py-3">{pct(x.rate)} <span className="text-ink-3">({pct(x.rate_lo)} to {pct(x.rate_hi)})</span></td>
                    <td className="px-4 py-3"><span className="flex items-center gap-2"><StatusMark status={s} size={18} />{st(`${s}.label`)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-ink-3">{t("colObservable")}: the second number in the nights column.</p>
      </section>

      <div className="mt-10 grid max-w-4xl gap-4 md:grid-cols-3">
        <section aria-labelledby="witness" className="rounded-md border border-line bg-surface p-5">
          <h2 id="witness" className="flex items-center gap-2 text-lg"><Users aria-hidden className="size-5" />{t("witnessTitle")}</h2>
          {latestWitness && latestWitness !== "fewer_than_3" ? (
            <>
              {data.isTestData ? <p className="mt-3 text-sm font-semibold text-notice-ink">{t("testWitness")}</p> : null}
              <p className="mt-3 font-semibold">{fill(t("witnessCounts"), { n: latestWitness.reports, month: longMonth(asOf) })}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
                <li>{fill(t("witnessUnlit"), { n: latestWitness.unlit })}</li>
                <li>{fill(t("witnessSmell"), { n: latestWitness.smell })}</li>
                <li>{fill(t("witnessSmoke"), { n: latestWitness.black_smoke })}</li>
                <li>{fill(t("witnessLoud"), { n: latestWitness.loud })}</li>
              </ul>
            </>
          ) : (
            <p className="mt-3 text-ink-2">{t("witnessEmpty")}</p>
          )}
          <p className="mt-2 text-sm text-ink-3">{t("witnessNote")}</p>
        </section>
        <section aria-labelledby="operator" className="rounded-md border border-line bg-surface p-5">
          <h2 id="operator" className="flex items-center gap-2 text-lg"><FileText aria-hidden className="size-5" />{t("operatorTitle")}</h2>
          {anyOperator ? null : (
            <>
              <p className="mt-3 flex items-center gap-2 font-semibold"><span aria-hidden className="inline-block size-3 rounded-full border-2 border-dashed border-ink" />{t("operatorNone")}</p>
              <p className="mt-2 text-ink-2">{t("operatorBody")}</p>
            </>
          )}
        </section>
        <section aria-labelledby="disc" className="rounded-md border border-line bg-surface p-5">
          <h2 id="disc" className="flex items-center gap-2 text-lg"><Scale aria-hidden className="size-5" />{t("discrepancyTitle")}</h2>
          <p className="mt-3 text-ink-2">{keyWithWithheld ? t("discrepancyWithheld") : t("discrepancyNone")}</p>
        </section>
      </div>

      <p className="mt-10 max-w-3xl text-sm text-ink-3">{fill(t("source"), { version: data.modelVersion })}</p>
    </div>
    </div>
  );
}
