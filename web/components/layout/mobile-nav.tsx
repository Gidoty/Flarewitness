"use client";

import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { NAV_ITEMS } from "./site-header";

export function MobileNav() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-md border border-line-strong bg-surface text-ink hover:bg-sunken"
      >
        {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
        <span className="sr-only">{open ? t("close") : t("menu")}</span>
      </button>
      <nav
        id={panelId}
        aria-label={t("main")}
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-line bg-paper px-4 pb-4 pt-2 shadow-card"
      >
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center border-b border-line text-base font-semibold text-ink no-underline last:border-b-0 hover:text-action"
              >
                {t(item.key)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="pt-3 sm:hidden">
          <LanguageSwitcher />
        </div>
      </nav>
    </div>
  );
}
