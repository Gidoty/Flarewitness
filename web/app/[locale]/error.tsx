"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <div className="mx-auto max-w-prose px-4 py-20 text-center">
      <h1 className="text-2xl">{t("title")}</h1>
      <p className="mt-3 text-ink-2">{t("body")}</p>
      <div className="mt-6 flex justify-center">
        <Button onClick={reset}>{t("retry")}</Button>
      </div>
    </div>
  );
}
