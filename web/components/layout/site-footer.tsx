import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { SourceNotice, type DataMode } from "@/components/ui/source-notice";
import { localePath } from "@/lib/locale-path";

export function SiteFooter({ mode }: { mode: DataMode }) {
  const t = useTranslations("footer");
  const locale = useLocale();
  const linkClass = "inline-flex min-h-11 items-center";
  return (
    <footer className="mt-20 border-t border-line bg-sunken">
      <div className="mx-auto grid max-w-page gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-3 text-sm text-ink-2">
          <p className="font-serif text-lg font-semibold text-ink">FlareWitness</p>
          <p className="max-w-prose">{t("about")}</p>
          <SourceNotice mode={mode} className="max-w-prose text-sm text-ink-2" />
          <p className="max-w-prose">{t("monthly")}</p>
          <p className="max-w-prose">{mode === "test" ? t("syntheticNote") : t("independent")}</p>
        </div>
        <ul className="text-sm font-semibold">
          <li><Link className={linkClass} href={localePath(locale, "/about/sources")}>{t("sources")}</Link></li>
          <li><Link className={linkClass} href={localePath(locale, "/privacy")}>{t("privacy")}</Link></li>
          <li><Link className={linkClass} href={localePath(locale, "/accessibility")}>{t("accessibility")}</Link></li>
          <li>
            <a className={linkClass} href="https://github.com/Gidoty/Flarewitness" rel="noopener">{t("code")}</a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
