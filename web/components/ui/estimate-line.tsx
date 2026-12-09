import { Info } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { localePath } from "@/lib/locale-path";
import { cn } from "@/lib/cn";

/** One short line placed wherever figures appear. */
export function EstimateLine({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const t = useTranslations("estimate");
  const locale = useLocale();
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 text-sm", tone === "dark" ? "text-[#e6e1d3]" : "text-ink-2", className)}>
      <Info aria-hidden className="size-4 shrink-0" />
      <strong className="font-semibold">{t("label")}.</strong>
      <span>{t("short")}</span>
      <Link href={localePath(locale, "/about")} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">{t("link")}</Link>
    </p>
  );
}
