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
