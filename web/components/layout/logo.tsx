import Link from "next/link";
import { useLocale } from "next-intl";
import { localePath } from "@/lib/locale-path";

/** Mark: a teal tile, a flame, and a small ring for the witness. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden focusable="false">
      <rect width="30" height="30" rx="8" fill="var(--color-teal-deep)" />
      <path
        d="M15.2 5.2c.6 3.9 5 5.8 5 10.6a5.2 5.2 0 0 1-10.4 0c0-2.1 1-3.3 2-4.2 0 2 .9 2.9 1.8 3.1-.8-3.1-.3-5.9 1.6-9.5Z"
        fill="var(--color-flame)"
      />
      <circle cx="15" cy="17.4" r="2" fill="none" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

export function Logo() {
  const locale = useLocale();
  return (
    <Link href={localePath(locale, "/")} className="flex min-h-11 items-center gap-2.5 text-ink no-underline hover:text-ink">
      <LogoMark />
      <span className="font-serif text-lg font-semibold tracking-tight">FlareWitness</span>
    </Link>
  );
}
