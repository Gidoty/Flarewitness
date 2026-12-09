import { useTranslations } from "next-intl";

/** What witnesses reported at one site: counts per report type. Witness data only. Counts under the minimum are hidden. */
export function WitnessBars({
  rows,
  total,
  min,
}: {
  rows: { key: "unlit" | "smell" | "black_smoke" | "loud"; count: number }[];
  total: number;
  min: number;
}) {
  const t = useTranslations("site.chart");
  const max = Math.max(total, ...rows.map((r) => r.count), 1);
  return (
    <figure>
      <figcaption className="text-sm font-semibold">{t("title", { n: total })}</figcaption>
      <ul className="mt-3 space-y-3" aria-label={t("title", { n: total })}>
        {rows.map((r) => {
          const hidden = r.count < min;
          return (
            <li key={r.key} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 text-sm">
              <span>{t(r.key)}</span>
              <span aria-hidden className="h-4 rounded-sm bg-sunken">
                {hidden ? null : <span className="block h-full rounded-sm bg-action" style={{ width: `${(r.count / max) * 100}%` }} />}
              </span>
              <span className="min-w-12 text-right font-semibold tabular-nums">{hidden ? t("fewer", { min }) : r.count}</span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
