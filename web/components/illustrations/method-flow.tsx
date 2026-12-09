import { ArrowDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LegendKey } from "@/components/ui/key-marks";
import { StatusMark } from "@/components/ui/marks";

function Step({ n, title, children, visual }: { n: number; title: string; children: ReactNode; visual: ReactNode }) {
  return (
    <li className="flex h-full flex-col rounded-lg border border-line bg-surface p-4 shadow-card">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-3">
        <span aria-hidden className="grid size-6 place-items-center rounded-full bg-teal-deep text-xs text-white">{n}</span>
        <span className="sr-only">{n}.</span>
      </p>
      <div className="mt-3 min-h-14" aria-hidden>{visual}</div>
      <p className="mt-3 font-semibold leading-snug">{title}</p>
      <p className="mt-1 text-sm text-ink-2">{children}</p>
    </li>
  );
}
function Arrow() {
  return (
    <li aria-hidden className="flex justify-center text-ink-3 sm:hidden">
      <ArrowDown className="size-6" />
    </li>
  );
}

/** About page: nightly states, run of nights, witness check, flag. */
export function MethodFlow({ n, unlit }: { n: number; unlit: number }) {
  const t = useTranslations("methodFlow");
  return (
    <ol className="grid gap-2 sm:grid-cols-2 sm:gap-3" aria-label={t("label")}>
      <Step n={1} title={t("nightsTitle")} visual={<div className="flex gap-2"><LegendKey kind="detected" size={32} /><LegendKey kind="not_detected" size={32} /><LegendKey kind="not_observable" size={32} /></div>}>
        {t("nightsText")}
      </Step>
      <Arrow />
      <Step
        n={2}
        title={t("runTitle", { n })}
        visual={<div className="flex gap-1">{Array.from({ length: 7 }, (_, i) => <LegendKey key={i} kind={i % 3 === 1 ? "not_observable" : "not_detected"} size={22} />)}</div>}
      >
        {t("runText", { n })}
      </Step>
      <Arrow />
      <Step n={3} title={t("witnessTitle")} visual={<div className="flex items-center gap-2"><LegendKey kind="unlit" size={30} /><LegendKey kind="unlit" size={30} /></div>}>
        {t("witnessText", { n: unlit })}
      </Step>
      <Arrow />
      <Step n={4} title={t("flagTitle")} visual={<div className="flex items-center gap-3"><StatusMark status="drop" size={30} /><StatusMark status="corroborated" size={30} /></div>}>
        {t("flagText")}
      </Step>
    </ol>
  );
}
