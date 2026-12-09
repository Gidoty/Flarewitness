import { ArrowLeft, Users, FileText, Scale, Download } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { StatusMark } from "@/components/ui/marks";
import { Notice } from "@/components/ui/notice";
import { SourceNotice } from "@/components/ui/source-notice";
import { TestWatermark } from "@/components/ui/test-watermark";
import { loadSiteIds, loadSiteMeta, loadSiteNights, loadSourceName } from "@/lib/data";
import { PARAMETERS } from "@/lib/generated/parameters";
import { routing } from "@/i18n/routing";
import { localePath } from "@/lib/locale-path";
import { timelineHeight } from "@/lib/render/timeline";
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
  const e = await getTranslations("estimate");

  const mode = data.is_test_data ? "test" : "real";
  const placeSource = await loadSourceName(site.nearest_place_source_id);
  const status = data.status;
  const runLine =
    status === "drop" || status === "corroborated"
      ? fill(t("runLine"), { n: data.run_nights, since: data.run_since ? longDate(data.run_since) : "" })
      : status === "normal"
        ? t("runNone")
        : "";
  const sum = (k: "reports" | "unlit" | "smell" | "black_smoke" | "loud") => data.witness.reduce((a, w) => a + w[k], 0);
  const anyOperator = data.operator_reported_mcm !== null;
  const legend: [string, string][] = [
    ["detected", t("legendDetected")],
    ["not_detected", t("legendNotDetected")],
    ["not_observable", t("legendNotObservable")],
    ["witness", t("legendWitness")],
    ["unlit", t("legendUnlit")],
    ["run", t("legendRun")],
  ];

  return (
    <div className="relative">
    {data.is_test_data ? <TestWatermark /> : null}
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-12">
      <Link href={localePath(locale, "/")} className="inline-flex min-h-11 items-center gap-2 text-sm text-action underline underline-offset-2">
        <ArrowLeft aria-hidden className="size-4" />
        {t("back")}
      </Link>

      {data.is_test_data ? (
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
        <h2 id="status" className="text-sm font-semibold text-ink-2">{fill(t("status"), { date: longDate(data.as_of) })}</h2>
        <div className="mt-3 flex gap-3">
          <span className="mt-0.5 shrink-0"><StatusMark status={status} size={28} /></span>
          <div>
            <p className="text-xl font-semibold">{st(`${status}.label`)}</p>
            <p className="mt-1 text-ink-2">{st(`${status}.description`, { n: PARAMETERS.run_min_nights })}</p>
            {runLine ? <p className="mt-2 font-semibold">{runLine}</p> : null}
          </div>
        </div>
      </section>

      <section aria-labelledby="packet" className="mt-8 max-w-3xl rounded-md border border-line bg-surface p-5">
        <h2 id="packet" className="flex items-center gap-2 text-lg"><Download aria-hidden className="size-5" />{t("packetTitle")}</h2>
        <p className="mt-2 text-ink-2">{t("packetBody")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <a
            href={`/data/packets/${siteId}/${data.as_of}.zip`}
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-4 font-semibold text-surface"
          >
            <Download aria-hidden className="size-4" />
            {fill(t("packetButton"), { date: longDate(data.as_of) })}
          </a>
          <Link className="inline-flex min-h-11 items-center underline underline-offset-2" href={localePath(locale, "/verify")}>{t("packetVerify")}</Link>
        </div>
      </section>

      <section aria-labelledby="timeline" className="mt-10">
        <h2 id="timeline" className="text-2xl">{t("timelineTitle")}</h2>
        <p className="mt-2 max-w-2xl text-ink-2">{t("timelineLede")}</p>
        <div className="mt-4 grid items-start gap-6 md:grid-cols-[360px_1fr]">
          <figure>
            <Image
              src={`/api/img/timeline/${siteId}`}
              width={360}
              height={timelineHeight(data.window_start, data.as_of)}
              unoptimized
              priority
              alt={fill(t("timelineAlt"), { date: longDate(data.as_of), run: runLine })}
              className="h-auto w-full max-w-[360px] rounded-md border border-line-strong"
            />
            <figcaption className="mt-2 max-w-[360px] text-xs text-ink-3">
              <span className="block">{t("timelineNote")}</span>
              <SourceNotice mode={mode} variant="full" className="mt-1" />
            </figcaption>
          </figure>
          <div>
            <ul className="space-y-3" aria-label="Key">
              {legend.map(([kind, label]) => (
                <li key={kind} className="flex items-center gap-3 text-sm">
                  <LegendKey kind={kind} />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-md text-sm text-ink-2">{t("notObservableNote")}</p>
          </div>
        </div>
      </section>

      <div className="mt-10 grid max-w-4xl gap-4 md:grid-cols-3">
        <section aria-labelledby="witness" className="rounded-md border border-line bg-surface p-5">
          <h2 id="witness" className="flex items-center gap-2 text-lg"><Users aria-hidden className="size-5" />{t("witnessTitle")}</h2>
          {data.witness.length > 0 ? (
            <>
              {data.is_test_data ? <p className="mt-3 text-sm font-semibold text-notice-ink">{t("testWitness")}</p> : null}
              <p className="mt-3 font-semibold">{fill(t("witnessCounts"), { n: sum("reports") })}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
                <li>{fill(t("witnessUnlit"), { n: sum("unlit") })}</li>
                <li>{fill(t("witnessSmell"), { n: sum("smell") })}</li>
                <li>{fill(t("witnessSmoke"), { n: sum("black_smoke") })}</li>
                <li>{fill(t("witnessLoud"), { n: sum("loud") })}</li>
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
          <p className="mt-3 text-ink-2">{data.discrepancy_level === "comparison_withheld" ? t("discrepancyWithheld") : t("discrepancyNone")}</p>
        </section>
      </div>

      <p className="mt-10 max-w-3xl text-sm text-ink-3">{fill(t("source"), { version: data.model_version })}</p>
    </div>
    </div>
  );
}

/** Small key symbols that match the timeline picture. Decorative: each has a text label beside it. */
function LegendKey({ kind }: { kind: string }) {
  const common = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true, focusable: false } as const;
  switch (kind) {
    case "detected":
      return <svg {...common}><rect x="2" y="2" width="20" height="20" rx="3" fill="var(--color-ink)" /></svg>;
    case "not_detected":
      return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="3" fill="#fff" stroke="var(--color-ink)" strokeWidth="2" /><path d="M7 7l10 10M17 7L7 17" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" /></svg>;
    case "not_observable":
      return (
        <svg {...common}>
          <defs><pattern id="key-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eceae3" /><line x1="0" y1="0" x2="0" y2="6" stroke="#9aa1ab" strokeWidth="1.4" /></pattern></defs>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="url(#key-hatch)" />
        </svg>
      );
    case "witness":
      return <svg {...common}><circle cx="12" cy="12" r="6" fill="#e8a838" stroke="var(--color-ink)" strokeWidth="1.5" /></svg>;
    case "unlit":
      return <svg {...common}><path d="M12 4l8 8-8 8-8-8z" fill="#e8a838" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" /></svg>;
    default:
      return <svg {...common}><rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="#5e2a8c" strokeWidth="3" /></svg>;
  }
}
