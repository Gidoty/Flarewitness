"use client";

import { useId, useState } from "react";
import { Notice } from "@/components/ui/notice";
import { entryHash, sha256Hex, type LogEntry } from "@/lib/verify/hash";

type Result =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "found"; hash: string; entry: LogEntry; chainOk: boolean }
  | { kind: "missing"; hash: string }
  | { kind: "error"; message: string };

const MAX_BYTES = 20 * 1024 * 1024;

export function VerifyForm() {
  const inputId = useId();
  const [result, setResult] = useState<Result>({ kind: "idle" });
  const [name, setName] = useState("");

  async function check(file: File | undefined) {
    if (!file) return;
    setName(file.name);
    if (file.size > MAX_BYTES) {
      setResult({ kind: "error", message: "That file is larger than 20 MB, so it is not an evidence packet." });
      return;
    }
    setResult({ kind: "working" });
    try {
      const hash = await sha256Hex(await file.arrayBuffer());
      const res = await fetch(`/api/verify?sha256=${hash}`, { cache: "no-store" });
      const json = (await res.json()) as { ok: boolean; entry?: LogEntry | null; error?: string };
      if (!res.ok || !json.ok) {
        setResult({ kind: "error", message: "The public log could not be reached. Your file was not changed. Try again in a moment." });
      } else if (!json.entry) {
        setResult({ kind: "missing", hash });
      } else {
        setResult({ kind: "found", hash, entry: json.entry, chainOk: (await entryHash(json.entry)) === json.entry.entry_hash });
      }
    } catch {
      setResult({ kind: "error", message: "This browser could not read the file or reach the log." });
    }
  }

  return (
    <div>
      <label htmlFor={inputId} className="block font-semibold">Evidence packet (.zip)</label>
      <p id={`${inputId}-hint`} className="mt-1 text-sm text-ink-2">
        The file stays on your device. Only its fingerprint (SHA-256) is sent to look it up.
      </p>
      <input
        id={inputId}
        type="file"
        accept=".zip,application/zip"
        aria-describedby={`${inputId}-hint`}
        onChange={(e) => void check(e.target.files?.[0])}
        className="mt-3 block min-h-11 w-full max-w-md rounded-md border border-line bg-surface p-2 text-sm file:mr-3 file:min-h-9 file:rounded-md file:border-0 file:bg-ink file:px-3 file:font-semibold file:text-surface"
      />

      <div className="mt-6" aria-live="polite">
        {result.kind === "working" ? <p className="text-ink-2">Checking {name}…</p> : null}
        {result.kind === "error" ? <Notice variant="estimate" title="Could not check">{result.message}</Notice> : null}
        {result.kind === "missing" ? (
          <Notice variant="estimate" title="No match in the public log">
            This file is not in the log. Either it was changed after it was logged, it is not a FlareWitness packet,
            or it has not been logged yet. Its fingerprint is <code className="break-all">{result.hash}</code>.
          </Notice>
        ) : null}
        {result.kind === "found" ? <Found r={result} /> : null}
      </div>
    </div>
  );
}

function Found({ r }: { r: Extract<Result, { kind: "found" }> }) {
  const e = r.entry;
  const rows: [string, string][] = [
    ["Site code", e.site_id],
    ["Packet month", e.month],
    ["Model version", e.model_version],
    ["Logged at (UTC)", e.logged_at],
    ["Log entry number", String(e.seq)],
    ["File fingerprint (SHA-256)", r.hash],
    ["Log entry hash", e.entry_hash],
    ["Previous entry hash", e.prev_entry_hash],
  ];
  return (
    <div>
      <Notice variant={e.is_test || !r.chainOk ? "estimate" : "info"} title={e.is_test ? "Match found: this is a test packet" : "Match found"}>
        {e.is_test
          ? "This file is exactly the one logged, and it was made from synthetic test data. It says nothing about any real flare."
          : "This file is exactly the one logged. It has not changed since."}{" "}
        {r.chainOk
          ? "Your browser also recomputed the log entry hash and it matches."
          : "Your browser recomputed the log entry hash and it does not match the stored one. Do not rely on this entry."}
      </Notice>
      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-[14rem_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-sm font-semibold text-ink-2">{k}</dt>
            <dd className="break-all">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
