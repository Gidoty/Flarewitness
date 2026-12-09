import { useTranslations } from "next-intl";

/**
 * "The blind spot": a burning flare that a satellite sees, beside an unlit, venting flare that it misses
 * and a neighbour who smells. Pure SVG drawn on the server, no JavaScript. Each scene has a text
 * alternative, and the same message is repeated as visible captions.
 */
function Satellite({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-20)`}>
      <rect x="-6" y="-7" width="12" height="14" rx="2" fill="#dfe7ea" />
      <rect x="-26" y="-4" width="17" height="8" rx="1" fill="#5aa7b5" stroke="#dfe7ea" strokeWidth="1" />
      <rect x="9" y="-4" width="17" height="8" rx="1" fill="#5aa7b5" stroke="#dfe7ea" strokeWidth="1" />
      <circle cx="0" cy="8" r="2.4" fill="#f28c28" />
    </g>
  );
}

function Sky({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06242c" />
          <stop offset="1" stopColor="#0d4652" />
        </linearGradient>
      </defs>
      <rect y="0" width="400" height="230" fill={`url(#${id}-sky)`} />
      {[[30, 26], [88, 54], [160, 20], [236, 62], [286, 18], [370, 70], [52, 96], [200, 100]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 1.6 : 1.1} fill="#fff" opacity={0.7} />
      ))}
      <path d="M0 196 Q120 184 220 194 T400 190 V230 H0Z" fill="#041a20" />
    </>
  );
}

function Stack({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 4} y="112" width="8" height="86" fill="#2f4a53" />
      <path d={`M${x - 4} 112 L${x + 18} 100 L${x + 18} 106 L${x + 4} 114Z`} fill="#2f4a53" />
      <rect x={x - 14} y="192" width="28" height="8" fill="#243b43" />
    </g>
  );
}

function Home({ x, lit }: { x: number; lit?: boolean }) {
  return (
    <g>
      <path d={`M${x - 26} 176 L${x} 154 L${x + 26} 176Z`} fill="#082a32" />
      <rect x={x - 22} y="176" width="44" height="26" fill="#0a3039" />
      <rect x={x - 8} y="184" width="9" height="9" fill={lit ? "#f6c978" : "#16444f"} />
    </g>
  );
}

export function BlindSpotScenes() {
  const t = useTranslations("blind");
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <figure className="overflow-hidden rounded-lg border border-white/15 bg-[#06242c]">
        <svg viewBox="0 20 400 210" role="img" aria-labelledby="bs-a-t bs-a-d" className="block h-auto w-full">
          <title id="bs-a-t">{t("aTitle")}</title>
          <desc id="bs-a-d">{t("aAlt")}</desc>
          <Sky id="a" />
          <path d="M338 52 L128 150 L186 150Z" fill="#ffd9a8" opacity="0.14" />
          <Satellite x={338} y={44} />
          <Stack x={120} />
          <circle cx="138" cy="86" r="46" fill="#f28c28" opacity="0.16" />
          <path d="M138 62c3 14 15 20 15 36a15 15 0 0 1-30 0c0-8 3-12 7-16 0 7 3 10 6 11-2-11-1-21 2-31Z" fill="#f28c28" />
          <path d="M138 80c2 8 8 11 8 19a8 8 0 0 1-16 0c0-4 2-7 4-9 0 4 1 6 3 6-1-6 0-11 1-16Z" fill="#ffd36e" />
          <Home x={300} lit />
          <g stroke="#ffd9a8" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8">
            <path d="M100 76q-8 8 0 16M92 70q-12 14 0 28" />
          </g>
        </svg>
        <figcaption className="p-3 text-sm text-[#e6e1d3]">
          <strong className="block text-white">{t("aHead")}</strong>
          {t("aText")}
        </figcaption>
      </figure>

      <figure className="overflow-hidden rounded-lg border border-white/15 bg-[#06242c]">
        <svg viewBox="0 20 400 210" role="img" aria-labelledby="bs-b-t bs-b-d" className="block h-auto w-full">
          <title id="bs-b-t">{t("bTitle")}</title>
          <desc id="bs-b-d">{t("bAlt")}</desc>
          <Sky id="b" />
          <path d="M338 52 L128 150 L186 150Z" fill="#ffffff" opacity="0.06" />
          <Satellite x={338} y={44} />
          <Stack x={120} />
          {/* No flame: a dashed outline marks where it would be. */}
          <path d="M138 78c3 12 13 17 13 30a13 13 0 0 1-26 0c0-7 3-10 6-13 0 6 3 9 5 9-2-9-1-17 2-26Z" fill="none" stroke="#8fb3bb" strokeWidth="1.6" strokeDasharray="4 4" />
          {/* Gas drifts to the neighbour. */}
          <g fill="#b8cdd2">
            <circle cx="150" cy="100" r="12" opacity="0.34" />
            <circle cx="176" cy="104" r="16" opacity="0.28" />
            <circle cx="206" cy="112" r="19" opacity="0.24" />
            <circle cx="240" cy="124" r="21" opacity="0.2" />
          </g>
          <Home x={300} lit />
          {/* Witness: head, body, and a speech mark. */}
          <circle cx="262" cy="170" r="6" fill="#f6c978" />
          <path d="M254 200v-18a8 8 0 0 1 16 0v18Z" fill="#f6c978" />
          <rect x="248" y="124" width="42" height="26" rx="8" fill="#f28c28" />
          <path d="M262 150l-4 10 12-10Z" fill="#f28c28" />
          <text x="269" y="143" textAnchor="middle" fontSize="18" fontWeight="700" fill="#12202b" fontFamily="Inter, sans-serif">!</text>
          <g stroke="#b8cdd2" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9">
            <path d="M276 166q4-3 0-6M282 168q7-5 0-12" />
          </g>
          <g transform="translate(176 150)">
            <circle r="13" fill="#041a20" stroke="#8fb3bb" strokeWidth="1.5" />
            <path d="M-6 -6L6 6M6 -6L-6 6" stroke="#ffd9a8" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </svg>
        <figcaption className="p-3 text-sm text-[#e6e1d3]">
          <strong className="block text-white">{t("bHead")}</strong>
          {t("bText")}
        </figcaption>
      </figure>
    </div>
  );
}
