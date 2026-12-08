import { MapPin, ScrollText } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OutlineMap } from "@/components/ui/outline-map";
import { Notice } from "@/components/ui/notice";
import { StatusLegend } from "@/components/ui/status-legend";
import Link from "next/link";
import { localePath } from "@/lib/locale-path";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const e = await getTranslations("estimate");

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
          <div className="mt-4">
            <EmptyState title={t("emptyTitle")}>{t("emptyBody")}</EmptyState>
          </div>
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
