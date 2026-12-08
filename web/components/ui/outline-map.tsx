import { useTranslations } from "next-intl";
import { OUTLINE } from "@/lib/generated/outline";

/**
 * Static outline of Rivers and Bayelsa States. Server rendered, no JavaScript.
 * It draws no data points: sites appear on the interactive map once results are published.
 */
export function OutlineMap() {
  const t = useTranslations("outline");
  return (
    <figure className="mx-auto w-full max-w-md">
      <svg
        viewBox={`0 0 ${OUTLINE.width} ${OUTLINE.height}`}
        role="img"
        aria-labelledby="outline-title outline-desc"
        className="h-auto w-full"
      >
        <title id="outline-title">{t("title")}</title>
        <desc id="outline-desc">{t("description")}</desc>
        {OUTLINE.states.map((state) => (
          <g key={state.name}>
            <path
              d={state.d}
              fill="var(--color-sunken)"
              stroke="var(--color-ink-3)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <text
              x={state.label.x}
              y={state.label.y}
              textAnchor="middle"
              aria-hidden
              className="fill-ink-2 font-serif"
              style={{ fontSize: 17, fontWeight: 600 }}
            >
              {state.name}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-3 text-xs text-ink-3">
        {t("caption")}
      </figcaption>
    </figure>
  );
}
