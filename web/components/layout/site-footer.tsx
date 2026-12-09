import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "./logo";
import { SourceNotice, type DataMode } from "@/components/ui/source-notice";
import { localePath } from "@/lib/locale-path";

export function SiteFooter({ mode }: { mode: DataMode }) {
  const t = useTranslations("footer");
  const locale = useLocale();
  const linkClass = "inline-flex min-h-11 items-center";
  return (
    <footer className="mt-16 border-t border-line bg-teal-deep text-[#e6e1d3]">
      <div className="mx-auto grid max-w-page gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-2 font-serif text-lg font-semibold text-white">
            <LogoMark size={26} />
            FlareWitness
          </p>
          <SourceNotice mode={mode} className="max-w-prose text-sm text-[#e6e1d3]" />
          <p className="max-w-prose">{t("licence")}</p>
          {mode === "test" ? <p className="max-w-prose font-semibold text-[#ffd9a8]">{t("demo")}</p> : null}
        </div>
        <ul className="grid content-start gap-x-6 text-sm font-semibold sm:grid-cols-2">
          <li><Link className={linkClass} href={localePath(locale, "/about")}>{t("method")}</Link></li>
          <li><Link className={linkClass} href={localePath(locale, "/about/sources")}>{t("sources")}</Link></li>
          <li><Link className={linkClass} href={localePath(locale, "/privacy")}>{t("privacy")}</Link></li>
          <li><Link className={linkClass} href={localePath(locale, "/accessibility")}>{t("accessibility")}</Link></li>
          <li><a className={linkClass} href="https://github.com/Gidoty/Flarewitness" rel="noopener">{t("code")}</a></li>
        </ul>
      </div>
    </footer>
  );
}
