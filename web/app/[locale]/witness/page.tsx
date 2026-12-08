import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { WitnessFlow, type SiteOption, type WitnessLabels } from "@/components/witness/witness-flow";
import { loadDataMode, loadOverview } from "@/lib/data";
import { localePath } from "@/lib/locale-path";

const WITNESS_KEYS = ["title", "lede", "consentTitle", "consentDraft", "consentIntro", "consentCollect", "consentNot", "consentPhoto", "consentUse", "consentCannot", "consentCheck", "consentLink", "consentContinue", "siteLabel", "siteHelp", "sitePlaceholder", "whenLabel", "whenHelp", "litLabel", "lit", "smokeLabel", "smoke", "smellLabel", "smell", "noiseLabel", "noise", "photoLabel", "photoHelp", "photoRemove", "photoAdd", "voiceLabel", "voiceHelp", "voiceStart", "voiceStop", "voiceRecording", "voiceRemove", "voiceUnsupported", "required", "submit", "submitting", "back", "errorTitle", "errors", "doneTitle", "doneBody", "doneTest", "another", "noSites"];

export const metadata: Metadata = { title: "Report a flare", description: "Tell us what you see, smell and hear near a gas flare. Anonymous, no account." };

export default async function WitnessPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("witness");
  const m = await getTranslations("map");
  const s = await getTranslations("site");
  const overview = await loadOverview().catch(() => null);
  const mode = await loadDataMode();

  const sites: SiteOption[] = (overview?.sites ?? [])
    .map(({ site }) => ({
      id: site.site_id,
      state: site.state,
      label: `${site.nearest_place ? s("nearPlace", { place: site.nearest_place }) : s("title", { id: site.site_id })} (${site.site_id}, ${m(`state.${site.state}`)})`,
    }))
    .sort((x, y) => x.label.localeCompare(y.label));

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
