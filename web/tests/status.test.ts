import { describe, expect, it } from "vitest";
import { statusOf } from "@/lib/data";
import { monthStatus } from "@/lib/status";
import type { SiteMonth } from "@/lib/data-types";

const base = { corroborated_flag: false, satellite_flag: "none" } as const;

describe("monthStatus", () => {
  it("maps flags to the four satellite statuses", () => {
    expect(monthStatus(base)).toBe("normal");
    expect(monthStatus({ ...base, satellite_flag: "unusual_drop" })).toBe("drop");
    expect(monthStatus({ corroborated_flag: true, satellite_flag: "unusual_drop" })).toBe("corroborated");
    expect(monthStatus({ ...base, satellite_flag: "insufficient_data" })).toBe("none");
  });
});

describe("statusOf", () => {
  it("is 'none' when the site has no row for the latest month", () => {
    const months = [{ month: "2025-05", ...base }] as unknown as SiteMonth[];
    expect(statusOf(months, "2025-06").status).toBe("none");
  });
  it("uses the latest month's flags", () => {
    const months = [{ month: "2025-06", corroborated_flag: false, satellite_flag: "unusual_drop" }] as unknown as SiteMonth[];
    expect(statusOf(months, "2025-06").status).toBe("drop");
  });
});
