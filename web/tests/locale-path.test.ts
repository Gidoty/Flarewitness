import { describe, expect, it } from "vitest";
import { localePath, stripLocale } from "@/lib/locale-path";

describe("locale paths", () => {
  it("leaves the default locale unprefixed", () => {
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("en", "/about")).toBe("/about");
  });
  it("prefixes Pidgin", () => {
    expect(localePath("pcm", "/")).toBe("/pcm");
    expect(localePath("pcm", "/about")).toBe("/pcm/about");
  });
  it("strips a locale prefix only at the start", () => {
    expect(stripLocale("/pcm")).toBe("/");
    expect(stripLocale("/pcm/sites/x")).toBe("/sites/x");
    expect(stripLocale("/en/about")).toBe("/about");
    expect(stripLocale("/about/pcm")).toBe("/about/pcm");
    expect(stripLocale("/pcmx")).toBe("/pcmx");
  });
});
