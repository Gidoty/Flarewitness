import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { localePath } from "@/lib/locale-path";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";

const NAV_ITEMS = [
  { href: "/", key: "map" },
  { href: "/witness", key: "report" },
  { href: "/verify", key: "verify" },
  { href: "/about", key: "about" },
] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const items = NAV_ITEMS.map((item) => ({ href: localePath(locale, item.href), label: t(item.key) }));
  const switcher = <LanguageSwitcher current={locale} label={t("language")} />;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex max-w-page items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Logo />
        <nav aria-label={t("main")} className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink-2 no-underline hover:bg-sunken hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">{switcher}</div>
          <MobileNav items={items} label={t("main")} openLabel={t("menu")} closeLabel={t("close")}>
            <div className="pt-3 sm:hidden">{switcher}</div>
          </MobileNav>
        </div>
      </div>
    </header>
  );
}
