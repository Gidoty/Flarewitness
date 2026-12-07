import { DISCREPANCY_COLOR, STATUS_COLOR, type DiscrepancyClass, type Status } from "@/lib/status";

const STROKE = "var(--color-ink)";

/** Decorative map marker for a satellite status. The label always sits next to it, so it is hidden from screen readers. */
export function StatusMark({ status, size = 20 }: { status: Status; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", "aria-hidden": true, focusable: false } as const;
  const fill = STATUS_COLOR[status];
  switch (status) {
    case "normal":
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="6.5" fill={fill} stroke={STROKE} strokeWidth="1.5" />
        </svg>
      );
    case "drop":
      return (
        <svg {...common}>
          <path d="M10 2.5 17.5 10 10 17.5 2.5 10Z" fill={fill} stroke={STROKE} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case "corroborated":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="14" height="14" rx="2" fill={fill} stroke={STROKE} strokeWidth="1.5" />
          <rect x="6.5" y="6.5" width="7" height="7" rx="1" fill="none" stroke="var(--color-surface)" strokeWidth="1.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="10" cy="10" r="6.5" fill={fill} stroke={STROKE} strokeWidth="1.5" strokeDasharray="2.4 2.4" />
        </svg>
      );
  }
}

export function DiscrepancyMark({ kind, size = 20 }: { kind: DiscrepancyClass; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", "aria-hidden": true, focusable: false } as const;
  const fill = DISCREPANCY_COLOR[kind];
  if (kind === "below") {
    return (
      <svg {...common}>
        <path d="M3 5h14L10 17Z" fill={fill} stroke={STROKE} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "above1" || kind === "above2" || kind === "above3") {
    const scale = kind === "above1" ? 0.72 : kind === "above2" ? 0.88 : 1;
    const h = 14 * scale;
    const w = 14 * scale;
    return (
      <svg {...common}>
        <path
          d={`M10 ${17 - h}L${10 + w / 2} 17H${10 - w / 2}Z`}
          fill={fill}
          stroke={STROKE}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "consistent") {
    return (
      <svg {...common}>
        <circle cx="10" cy="10" r="6.5" fill={fill} stroke={STROKE} strokeWidth="1.5" />
      </svg>
    );
  }
  if (kind === "noOperator") {
    return (
      <svg {...common}>
        <circle cx="10" cy="10" r="6.5" fill={fill} stroke={STROKE} strokeWidth="1.5" strokeDasharray="2.4 2.4" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="3.5" y="3.5" width="13" height="13" rx="1.5" fill={fill} stroke={STROKE} strokeWidth="1.5" strokeDasharray="1.6 2.4" />
    </svg>
  );
}
