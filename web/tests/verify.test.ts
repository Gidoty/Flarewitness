import { describe, expect, it } from "vitest";
import { entryHash, isSha256, logTimestamp, sha256Hex, type LogEntry } from "@/lib/verify/hash";

describe("verify hashing", () => {
  it("hashes known input", async () => {
    expect(await sha256Hex(new TextEncoder().encode("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
  it("formats timestamps like the database", () => {
    expect(logTimestamp("2026-12-09T10:11:12.5+00:00")).toBe("2026-12-09T10:11:12.500000Z");
    expect(logTimestamp("2026-12-09T10:11:12.123456+00:00")).toBe("2026-12-09T10:11:12.123456Z");
    expect(logTimestamp("2026-12-09T10:11:12+00:00")).toBe("2026-12-09T10:11:12.000000Z");
  });
  it("rejects bad hashes", () => {
    expect(isSha256("a".repeat(64))).toBe(true);
    expect(isSha256("A".repeat(64))).toBe(false);
    expect(isSha256("abc")).toBe(false);
  });
  it("recomputes an entry hash from its fields", async () => {
    const e: LogEntry = {
      seq: 1, sha256: "a".repeat(64), kind: "packet", site_id: "fwx", month: "2025-06",
      model_version: "0.1.0-dev", is_test: true, logged_at: "2026-12-09T10:11:12.123456+00:00",
      prev_entry_hash: "0".repeat(64), entry_hash: "",
    };
    const expected = await sha256Hex(
      new TextEncoder().encode(`1|${"a".repeat(64)}|packet|fwx|2025-06|0.1.0-dev|true|2026-12-09T10:11:12.123456Z|${"0".repeat(64)}`),
    );
    expect(await entryHash(e)).toBe(expected);
  });
});

describe("live log vector", () => {
  it("matches an entry written by the database trigger", async () => {
    const e: LogEntry = {
      seq: 3, sha256: "aaa04e2af83451ffd827ed726e5f2634df15f53000f99b6b8f26d23c0ba954f5", kind: "packet",
      site_id: "fw5c5472a2", month: "2025-06", model_version: "0.1.0-dev", is_test: true,
      logged_at: "2026-12-09T03:07:28.756534+00:00", prev_entry_hash: "0".repeat(64),
      entry_hash: "209164fe12c37f2401061635e035689f5d32a210a9a85f3c9f9acff6cf8bbf91",
    };
    expect(await entryHash(e)).toBe(e.entry_hash);
  });
});
