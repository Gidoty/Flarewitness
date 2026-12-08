/** Satellite status classes, in order of increasing concern. Colour is never the only signal: each class has a shape and a label. */
export const STATUSES = ["normal", "drop", "corroborated", "none"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_COLOR: Record<Status, string> = {
  normal: "var(--color-status-normal)",
  drop: "var(--color-status-drop)",
  corroborated: "var(--color-status-corroborated)",
  none: "var(--color-surface)",
};

export const DISCREPANCY_CLASSES = [
  "below",
  "consistent",
  "above1",
  "above2",
  "above3",
  "noOperator",
  "insufficient",
] as const;
export type DiscrepancyClass = (typeof DISCREPANCY_CLASSES)[number];

export const DISCREPANCY_COLOR: Record<DiscrepancyClass, string> = {
  below: "var(--color-disc-below)",
  consistent: "var(--color-disc-consistent)",
  above1: "var(--color-disc-above-1)",
  above2: "var(--color-disc-above-2)",
  above3: "var(--color-disc-above-3)",
  noOperator: "var(--color-surface)",
  insufficient: "var(--color-surface)",
};

/** Satellite status of one published month. */
export function monthStatus(m: { corroborated_flag: boolean; satellite_flag: "none" | "unusual_drop" | "insufficient_data" }): Status {
  if (m.corroborated_flag) return "corroborated";
  if (m.satellite_flag === "unusual_drop") return "drop";
  if (m.satellite_flag === "none") return "normal";
  return "none";
}
