import { useTranslations } from "next-intl";

/**
 * Nigeria, 2018: gas flared according to official reports and according to a satellite estimate.
 * Figures checked by the project owner against the BusinessDay article: NNPC data as submitted by companies
 * (282 bcf) and the satellite-based Gas Flare Tracker (472.4 bcf). Not our calculation, and not VNF data
 * processed by FlareWitness, so the VNF notice is not placed on this chart.
 */
const OFFICIAL = 282;
const SATELLITE = 472.4;
const SOURCE = "https://businessday.ng/energy/oilandgas/article/gas-flare-derefaka-explains-reasons-for-data-disparity-between-satellite-estimates-and-national-statistics/";

export function GasChart() {
  const t = useTranslations("gas");
  const top = 36;
  const base = 232;
  const scale = (base - top) / 500;
  const bars = [
    { key: "official", value: OFFICIAL, x: 76, fill: "var(--color-action)", label: t("official") },
    { key: "satellite", value: SATELLITE, x: 204, fill: "var(--color-flame)", label: t("satellite") },
  ];
  return (
    <figure>
      <svg viewBox="0 0 360 300" role="img" aria-labelledby="gas-t gas-d" className="block h-auto w-full max-w-md">
        <title id="gas-t">{t("title")}</title>
        <desc id="gas-d">{t("alt", { official: OFFICIAL, satellite: SATELLITE })}</desc>
        {[0, 100, 200, 300, 400, 500].map((v) => (
          <g key={v}>
            <line x1="44" x2="350" y1={base - v * scale} y2={base - v * scale} stroke="#e1ddd2" strokeWidth="1" />
            <text x="38" y={base - v * scale + 4} textAnchor="end" fontSize="12" fill="#56636f">{v}</text>
          </g>
        ))}
        <text x="44" y="18" fontSize="12.5" fill="#3e4b57" fontWeight="600">{t("axis")}</text>
        {bars.map((b) => (
          <g key={b.key}>
            <rect x={b.x} y={base - b.value * scale} width="86" height={b.value * scale} rx="3" fill={b.fill} />
            <text x={b.x + 43} y={base - b.value * scale - 8} textAnchor="middle" fontSize="16" fontWeight="700" fill="#12202b">{b.value}</text>
            <text x={b.x + 43} y={base + 20} textAnchor="middle" fontSize="13" fill="#12202b">
              {b.label.split(" (").map((part, i) => (
                <tspan key={i} x={b.x + 43} dy={i === 0 ? 0 : 16}>{i === 0 ? part : `(${part}`}</tspan>
              ))}
            </text>
          </g>
        ))}
      </svg>
      <div className="sr-only">
      <table>
        <caption>{t("title")}</caption>
        <thead><tr><th scope="col">{t("colSource")}</th><th scope="col">{t("axis")}</th></tr></thead>
        <tbody>
          <tr><th scope="row">{t("official")}</th><td>{OFFICIAL}</td></tr>
          <tr><th scope="row">{t("satellite")}</th><td>{SATELLITE}</td></tr>
        </tbody>
      </table>
      </div>
      <figcaption className="mt-2 max-w-md text-xs text-ink-3">
        {t("note")}{" "}
        <a href={SOURCE} rel="noopener" className="font-semibold underline underline-offset-2">{t("sourceLink")}</a>
      </figcaption>
    </figure>
  );
}
