import { FlaskConical } from "lucide-react";
import { useTranslations } from "next-intl";

/** One slim, calm line under the header on every page while the published data is synthetic. */
export function DemoRibbon() {
  const t = useTranslations("ribbon");
  return (
    <div className="border-b border-notice-line bg-flame-soft text-flame-ink" data-demo-ribbon>
      <p className="mx-auto flex max-w-page items-center gap-2 px-4 py-1.5 text-xs font-medium sm:px-6">
        <FlaskConical aria-hidden className="size-4 shrink-0" />
        <span>
          <strong className="font-semibold">{t("label")}</strong> {t("body")}
        </span>
      </p>
    </div>
  );
}
