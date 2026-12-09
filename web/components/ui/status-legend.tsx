import { useTranslations } from "next-intl";
import { StatusMark } from "@/components/ui/marks";
import { PARAMETERS } from "@/lib/generated/parameters";
import { STATUSES } from "@/lib/status";

export function StatusLegend() {
  const t = useTranslations("status");
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {STATUSES.map((status) => (
        <li key={status} className="flex gap-3 rounded-md border border-line bg-surface p-4">
          <span className="mt-0.5 shrink-0">
            <StatusMark status={status} size={24} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-ink">{t(`${status}.label`)}</span>
            <span className="mt-1 block text-sm text-ink-2">{t(`${status}.description`, { n: PARAMETERS.run_min_nights })}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
