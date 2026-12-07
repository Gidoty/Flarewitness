"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const LABELS = { en: { name: "English", lang: "en" }, pcm: { name: "Pidgin", lang: "pcm" } } as const;

export function LanguageSwitcher() {
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations("nav");
  return (
    <nav aria-label={t("language")} className="inline-flex items-center rounded-md border border-line-strong bg-surface p-0.5">
      {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((code) => {
        const active = code === locale;
        return (
          <Link
            key={code}
            href={pathname}
            locale={code}
            lang={LABELS[code].lang}
            hrefLang={LABELS[code].lang}
            aria-current={active ? "true" : undefined}
            className={
              "flex min-h-11 min-w-11 items-center justify-center rounded px-3 text-sm font-semibold no-underline " +
              (active ? "bg-ink text-surface hover:text-surface" : "text-ink-2 hover:bg-sunken hover:text-ink")
            }
          >
            {LABELS[code].name}
          </Link>
        );
      })}
    </nav>
  );
}
