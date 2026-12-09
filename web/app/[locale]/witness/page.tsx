import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { WitnessFlow, type SiteOption, type WitnessLabels } from "@/components/witness/witness-flow";
import en from "@/messages/en.json";
import { loadCatalogue, loadDataMode } from "@/lib/data";
import { localePath } from "@/lib/locale-path";
import { siteName } from "@/lib/site-name";

const WITNESS_KEYS = Object.keys(en.witness);

export const metadata: Metadata = { title: "Report a flare", description: "Tell us what you see, smell and hear near a gas flare. Anonymous, no account." };

export default async function WitnessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("witness");
  const m = await getTranslations("map");
  const s = await getTranslations("site");
  const catalogue = await loadCatalogue().catch(() => null);
  const mode = await loadDataMode();

  const sites: SiteOption[] = (catalogue?.sites ?? [])
    .map((site) => {
      const { title, code } = siteName(site, s, m);
      return { id: site.site_id, title, code, state: m(`state.${site.state}`) };
    })
    .sort((x, y) => x.title.localeCompare(y.title));

  const labels = Object.fromEntries(WITNESS_KEYS.map((k) => [k, t.raw(k)])) as WitnessLabels;

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-3xl">{t("title")}</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-2">{t("lede")}</p>
      {mode === "test" ? <Notice variant="estimate" className="mt-5 max-w-2xl" title={m("testBanner")}>{m("testBannerBody")}</Notice> : null}
      {locale === "pcm" ? <Notice variant="info" className="mt-5 max-w-2xl">Dis Pidgin wording na draft. Person wey sabi Pidgin well dey check am.</Notice> : null}
      <div className="mt-6">
        {sites.length === 0 ? (
          <EmptyState title={t("noSites")}>{null}</EmptyState>
        ) : (
          <WitnessFlow sites={sites} labels={labels} lang={locale === "pcm" ? "pcm" : "en"} testMode={mode === "test"} privacyHref={localePath(locale, "/privacy")} />
        )}
      </div>
    </div>
  );
}
