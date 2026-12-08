import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.resolve(__dirname, "../app/globals.css"), "utf8");

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`token --color-${name} not found`);
  return match[1];
}
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(token(a)), luminance(token(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("status and discrepancy scales", () => {
  it("never reuse a colour across the two scales or within one", () => {
    const names = [
      "status-normal", "status-drop", "status-corroborated",
      "disc-below", "disc-consistent", "disc-above-1", "disc-above-2", "disc-above-3",
    ];
    const hexes = names.map((n) => token(n).toLowerCase());
    expect(new Set(hexes).size).toBe(names.length);
  });
});

describe("WCAG 2.2 AA contrast of design tokens", () => {
  const textPairs: [string, string][] = [
    ["ink", "paper"], ["ink", "surface"], ["ink", "sunken"],
    ["ink-2", "paper"], ["ink-2", "surface"], ["ink-2", "sunken"],
    ["ink-3", "paper"], ["ink-3", "surface"], ["ink-3", "sunken"],
    ["action", "paper"], ["action", "surface"], ["action-hover", "surface"],
    ["on-action", "action"], ["on-action", "action-hover"],
    ["notice-ink", "notice-bg"], ["ink", "action-soft"], ["ink", "error-bg"],
    ["surface", "ink"],
  ];
  it.each(textPairs)("text %s on %s is at least 4.5:1", (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  const uiPairs: [string, string][] = [
    ["line-strong", "paper"], ["line-strong", "surface"], ["ink-3", "paper"], ["status-corroborated", "surface"], ["status-normal", "surface"],
    ["action", "paper"],
  ];
  it.each(uiPairs)("UI colour %s on %s is at least 3:1", (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
