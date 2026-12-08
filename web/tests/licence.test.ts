import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LICENCE_NOTICE, LICENCE_NOTICE_SHORT } from "@/lib/generated/licence";

describe("VIIRS Nightfire licence notice", () => {
  it("is the exact text required by the licence", () => {
    expect(LICENCE_NOTICE).toBe(
      "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines.",
    );
    expect(LICENCE_NOTICE_SHORT).toBe("Source: VIIRS Nightfire, Colorado School of Mines.");
  });

  it("is rendered in the footer component and is not part of translated messages", () => {
    const footer = readFileSync(path.resolve(__dirname, "../components/layout/site-footer.tsx"), "utf8");
    expect(footer).toContain("<SourceNotice");
    for (const locale of ["en", "pcm"]) {
      const messages = readFileSync(path.resolve(__dirname, `../messages/${locale}.json`), "utf8");
      expect(messages).not.toContain("Nightfire (VNF) nightly data");
    }
  });
});

describe("notice follows the data mode", () => {
  it("shows the licence notice only for real data", async () => {
    const { noticeText } = await import("@/components/ui/source-notice");
    const { SYNTHETIC_NOTICE } = await import("@/lib/generated/licence");
    expect(noticeText("real")).toBe(LICENCE_NOTICE);
    expect(noticeText("real", "short")).toBe(LICENCE_NOTICE_SHORT);
    expect(noticeText("test")).toBe("Synthetic test data. Not derived from satellite observations.");
    expect(noticeText("test", "short")).toBe(SYNTHETIC_NOTICE);
    expect(noticeText("test")).not.toContain("VIIRS");
  });
});
