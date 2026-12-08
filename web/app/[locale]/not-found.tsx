import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { localePath } from "@/lib/locale-path";

export default function NotFound() {
  const t = useTranslations("errors");
  const locale = useLocale();
  return (
    <div className="mx-auto max-w-prose px-4 py-20 text-center">
      <h1 className="text-2xl">{t("notFoundTitle")}</h1>
      <p className="mt-3 text-ink-2">{t("notFoundBody")}</p>
      <div className="mt-6 flex justify-center">
        <Button asChild>
          <Link href={localePath(locale, "/")}>{t("home")}</Link>
        </Button>
      </div>
    </div>
  );
}
