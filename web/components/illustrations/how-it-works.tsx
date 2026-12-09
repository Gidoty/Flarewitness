import { ArrowDown, ArrowRight, FileCheck2, Satellite, ScanSearch, ShieldCheck, Users, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-4 shadow-card">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-md bg-action-soft text-action">{icon}</span>
      <div>
        <p className="font-semibold leading-snug">{title}</p>
        <p className="mt-1 text-sm text-ink-2">{children}</p>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <span aria-hidden className="flex justify-center text-ink-3 lg:items-center">
      <ArrowDown className="size-6 lg:hidden" />
      <ArrowRight className="hidden size-6 lg:block" />
    </span>
  );
}

/** "How it works": three kinds of evidence, then the check, the evidence packet and public verification. */
export function HowItWorks() {
  const t = useTranslations("how");
  return (
    <ol className="grid gap-3 lg:grid-cols-[1.25fr_auto_1fr_auto_1fr_auto_1fr] lg:items-center lg:gap-4" aria-label={t("label")}>
      <li>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">{t("step1")}</p>
        <ul className="grid gap-3">
          <li><Card icon={<Satellite className="size-5" />} title={t("satTitle")}>{t("satText")}</Card></li>
          <li><Card icon={<Users className="size-5" />} title={t("witTitle")}>{t("witText")}</Card></li>
          <li><Card icon={<FileText className="size-5" />} title={t("offTitle")}>{t("offText")}</Card></li>
        </ul>
      </li>
      <Arrow />
      <li>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">{t("step2")}</p>
        <Card icon={<ScanSearch className="size-5" />} title={t("checkTitle")}>{t("checkText")}</Card>
      </li>
      <Arrow />
      <li>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">{t("step3")}</p>
        <Card icon={<FileCheck2 className="size-5" />} title={t("packetTitle")}>{t("packetText")}</Card>
      </li>
      <Arrow />
      <li>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">{t("step4")}</p>
        <Card icon={<ShieldCheck className="size-5" />} title={t("verifyTitle")}>{t("verifyText")}</Card>
      </li>
    </ol>
  );
}
