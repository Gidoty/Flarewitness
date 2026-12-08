import Link from "next/link";
import { useLocale } from "next-intl";
import { localePath } from "@/lib/locale-path";

export function Logo() {
  const locale = useLocale();
  return (
    <Link href={localePath(locale, "/")} className="flex min-h-11 items-center gap-2.5 text-ink no-underline hover:text-ink">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden focusable="false">
        <rect width="28" height="28" rx="7" fill="var(--color-ink)" />
        <path
          d="M14.2 5.5c.5 3.6 4.6 5.4 4.6 9.8a4.8 4.8 0 0 1-9.6 0c0-1.9.9-3 1.9-3.9 0 1.8.8 2.7 1.7 2.9-.7-2.9-.3-5.5 1.4-8.8Z"
          fill="var(--color-status-drop)"
        />
        <circle cx="14" cy="16.2" r="1.7" fill="var(--color-ink)" />
      </svg>
      <span className="font-serif text-lg font-semibold tracking-tight">FlareWitness</span>
    </Link>
  );
}
