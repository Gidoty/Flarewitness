"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale } from "@/lib/locale-path";

const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "pcm", name: "Pidgin" },
] as const;

/** Client component: it needs the current path. Labels come from the server, so no i18n runtime ships to the browser. */
export function LanguageSwitcher({ current, label }: { current: string; label: string }) {
  const base = stripLocale(usePathname());
  return (
    <nav aria-label={label} className="inline-flex items-center rounded-md border border-line-strong bg-surface p-0.5">
      {LANGUAGES.map(({ code, name }) => {
        const active = code === current;
        return (
          <Link
            key={code}
            href={localePath(code, base)}
            lang={code}
            hrefLang={code}
            aria-current={active ? "true" : undefined}
            className={
              "flex min-h-11 min-w-11 items-center justify-center rounded px-3 text-sm font-semibold no-underline " +
              (active ? "bg-ink text-surface hover:text-surface" : "text-ink-2 hover:bg-sunken hover:text-ink")
            }
          >
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
