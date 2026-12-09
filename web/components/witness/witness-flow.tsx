"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { countQueue, enqueue, queueAvailable, syncQueue } from "@/lib/witness/queue";
import { sendReport } from "@/lib/witness/send";
import { APP_VERSION, CONSENT_VERSION, LIT, NOISE, SMELL, SMOKE, type WitnessReport } from "@/lib/witness/schema";

type Rec = Record<string, string>;
export type WitnessLabels = {
  [key: string]: string | Rec;
  lit: Rec; smoke: Rec; smell: Rec; noise: Rec; errors: Rec;
};
export type SiteOption = { id: string; title: string; code: string; state: string };

type Step = "consent" | "form" | "done" | "queued";
type Answers = { siteId: string; observedAt: string; lit: string; smoke: string; smell: string; noise: string };

function fillN(t: string, n: number) {
  return t.replace("{n}", String(n));
}

function localInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Shrinks a photo on the phone and re-encodes it, which also removes its location and camera data. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("photo"))), "image/jpeg", 0.7));
}

export function WitnessFlow({
  sites, labels, lang, testMode, privacyHref,
}: { sites: SiteOption[]; labels: WitnessLabels; lang: "en" | "pcm"; testMode: boolean; privacyHref: string }) {
  const L = (k: string) => labels[k] as string;
  const [step, setStep] = useState<Step>("consent");
  const [agreed, setAgreed] = useState(false);
  const [a, setA] = useState<Answers>({ siteId: "", observedAt: localInputValue(new Date()), lit: "", smoke: "", smell: "", noise: "" });
  const [query, setQuery] = useState("");
  const [missing, setMissing] = useState<string[]>([]);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [voice, setVoice] = useState<Blob | null>(null);
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [sentNote, setSentNote] = useState(0);

  const sync = useCallback(async () => {
    if (!queueAvailable()) return;
    setSyncing(true);
    try {
      const r = await syncQueue();
      setPending(r.remaining);
      if (r.sent) setSentNote((n) => n + r.sent);
    } catch {
      /* the queue stays as it is */
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!queueAvailable()) return;
    void countQueue().then(setPending, () => undefined);
    const first = window.setTimeout(() => void sync(), 0);
    const onOnline = () => void sync();
    window.addEventListener("online", onOnline);
    const timer = window.setInterval(() => void sync(), 60_000);
    if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    return () => { window.clearTimeout(first); window.removeEventListener("online", onOnline); window.clearInterval(timer); };
  }, [sync]);
  const recorder = useRef<MediaRecorder | null>(null);
  const voiceSupported = typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

  const visibleSites = sites.filter((o) => `${o.title} ${o.state} ${o.code}`.toLowerCase().includes(query.trim().toLowerCase()) || o.id === a.siteId);
  const set = (k: keyof Answers, v: string) => { setA((p) => ({ ...p, [k]: v })); setMissing((m) => m.filter((x) => x !== k)); };

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    recorder.current = rec;
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setVoice(new Blob(chunks, { type: rec.mimeType || "audio/webm" })); setRecording(false); };
    rec.start();
    setRecording(true);
    window.setTimeout(() => rec.state === "recording" && rec.stop(), 60_000);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const need = (["siteId", "lit", "smoke", "smell", "noise"] as const).filter((k) => !a[k]);
    if (need.length) { setMissing(need); document.getElementById(`q-${need[0]}`)?.focus(); return; }
    setSending(true); setError(null);
    const report: WitnessReport = {
      id: crypto.randomUUID(), siteId: a.siteId, observedAt: new Date(a.observedAt).toISOString(),
      lit: a.lit as WitnessReport["lit"], smoke: a.smoke as WitnessReport["smoke"], smell: a.smell as WitnessReport["smell"], noise: a.noise as WitnessReport["noise"],
      lang, consentVersion: CONSENT_VERSION, appVersion: APP_VERSION, hasPhoto: !!photo, hasVoice: !!voice,
    };
    const out = await sendReport(report, { photo, voice });
    if (out.kind === "sent") setStep("done");
    else if (out.kind === "retry" && (out.error === "network" || out.error === "store_unavailable") && queueAvailable()) {
      try {
        await enqueue({ id: report.id, report, photo, voice, queuedAt: new Date().toISOString(), attempts: 1 });
        setPending(await countQueue());
        setStep("queued");
      } catch {
        setError("network");
      }
    } else setError(labels.errors[out.error] ? out.error : "store_failed");
    setSending(false);
  }

  const fieldset = "rounded-md border border-line bg-surface p-4";
  const legend = "px-1 text-base font-semibold";
  const opt = "flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line-strong bg-surface px-4 py-2 has-[:checked]:border-action has-[:checked]:bg-action-soft has-[:checked]:font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-action";

  const banner = pending > 0 || sentNote > 0 ? (
    <div className="mb-5 max-w-2xl" role="status">
      {pending > 0 ? (
        <Notice variant="info" title={fillN(L("pendingTitle"), pending)}>
          <p>{L("pendingBody")}</p>
          <Button type="button" variant="secondary" className="mt-3" disabled={syncing} onClick={() => void sync()}>{syncing ? L("syncing") : L("sendNow")}</Button>
        </Notice>
      ) : (
        <Notice variant="info">{fillN(L("sentLater"), sentNote)}</Notice>
      )}
    </div>
  ) : null;

  if (step === "queued") {
    return (
      <section aria-live="polite" className="max-w-2xl rounded-md border border-line bg-surface p-6">
        <h2 className="text-2xl">{L("queuedTitle")}</h2>
        <p className="mt-3 text-ink-2">{L("queuedBody")}</p>
        {testMode ? <Notice variant="estimate" className="mt-4">{L("doneTest")}</Notice> : null}
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="secondary" disabled={syncing} onClick={() => void sync()}>{syncing ? L("syncing") : L("sendNow")}</Button>
          <Button variant="ghost" onClick={() => { setA({ siteId: "", observedAt: localInputValue(new Date()), lit: "", smoke: "", smell: "", noise: "" }); setPhoto(null); setVoice(null); setStep("form"); }}>{L("another")}</Button>
        </div>
        <p className="mt-4 text-sm text-ink-2">{fillN(L("pendingTitle"), pending)}</p>
      </section>
    );
  }

  if (step === "consent") {
    return (
      <>
      {banner}
      <section aria-labelledby="consent-title" className="max-w-2xl rounded-md border border-line bg-surface p-5 sm:p-6">
        <h2 id="consent-title" className="text-2xl">{L("consentTitle")}</h2>
        <p className="mt-1 text-sm font-semibold text-notice-ink">{L("consentDraft")}</p>
        <p className="mt-3 text-ink-2">{L("consentIntro")}</p>
        <ul className="mt-4 list-disc space-y-3 pl-5">
          {["consentCollect", "consentNot", "consentPhoto", "consentUse", "consentCannot"].map((k) => <li key={k}>{L(k)}</li>)}
        </ul>
        <p className="mt-4"><Link className="inline-flex min-h-11 items-center text-action underline underline-offset-2" href={privacyHref}>{L("consentLink")}</Link></p>
        <label className="mt-2 flex min-h-11 cursor-pointer items-start gap-3 py-2">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 size-6 shrink-0 accent-[var(--color-action)]" />
          <span className="font-semibold">{L("consentCheck")}</span>
        </label>
        <div className="mt-4"><Button size="lg" disabled={!agreed} onClick={() => setStep("form")}>{L("consentContinue")}</Button></div>
      </section>
      </>
    );
  }

  if (step === "done") {
    return (
      <>
      {banner}
      <section aria-live="polite" className="max-w-2xl rounded-md border border-line bg-surface p-6">
        <h2 className="text-2xl">{L("doneTitle")}</h2>
        <p className="mt-3 text-ink-2">{L("doneBody")}</p>
        {testMode ? <Notice variant="estimate" className="mt-4">{L("doneTest")}</Notice> : null}
        <div className="mt-5"><Button variant="secondary" onClick={() => { setA({ siteId: "", observedAt: localInputValue(new Date()), lit: "", smoke: "", smell: "", noise: "" }); setPhoto(null); setVoice(null); setStep("form"); }}>{L("another")}</Button></div>
      </section>
      </>
    );
  }

  const radios = (name: "lit" | "smoke" | "smell" | "noise", values: readonly string[]) => (
    <fieldset className={fieldset} aria-describedby={missing.includes(name) ? `err-${name}` : undefined}>
      <legend className={legend}>{L(`${name}Label`)}</legend>
      <div id={`q-${name}`} tabIndex={-1} className="mt-2 grid gap-2 sm:grid-cols-2">
        {values.map((v) => (
          <label key={v} className={opt}>
            <input type="radio" name={name} value={v} checked={a[name] === v} onChange={() => set(name, v)} className="size-5 accent-[var(--color-action)]" />
            {labels[name][v]}
          </label>
        ))}
      </div>
      {missing.includes(name) ? <p id={`err-${name}`} className="mt-2 text-sm font-semibold text-error">{L("required")}</p> : null}
    </fieldset>
  );

  return (
    <>
    {banner}
    <form onSubmit={submit} noValidate className="max-w-2xl space-y-5">
      <fieldset className={fieldset} aria-describedby={missing.includes("siteId") ? "err-siteId" : undefined}>
        <legend className={legend}>{L("siteLabel")}</legend>
        <p className="mt-1 text-sm text-ink-2">{L("siteHelp")}</p>
        <label htmlFor="q-site-search" className="sr-only">{L("siteSearch")}</label>
        <input id="q-site-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={L("siteSearch")} autoComplete="off" className="mt-3 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base" />
        <p className="mt-2 text-sm text-ink-2" role="status">{fillN(L("siteCount"), visibleSites.length)}</p>
        <div id="q-siteId" tabIndex={-1} role="radiogroup" className="mt-2 max-h-72 space-y-2 overflow-y-auto rounded-md pr-1">
          {visibleSites.length === 0 ? <p className="py-3 text-ink-2">{L("siteNone")}</p> : visibleSites.map((o) => (
            <label key={o.id} className={opt}>
              <input type="radio" name="siteId" value={o.id} checked={a.siteId === o.id} onChange={() => set("siteId", o.id)} className="size-5 shrink-0 accent-[var(--color-action)]" />
              <span className="min-w-0">
                <span className="block">{o.title}</span>
                <span className="block text-xs font-normal text-ink-3">{o.state} · {o.code}</span>
              </span>
            </label>
          ))}
        </div>
        {missing.includes("siteId") ? <p id="err-siteId" className="mt-2 text-sm font-semibold text-error">{L("required")}</p> : null}
      </fieldset>
      {radios("lit", LIT)}
      {radios("smoke", SMOKE)}
      {radios("smell", SMELL)}
      {radios("noise", NOISE)}
      <div className={fieldset}>
        <label htmlFor="q-when" className={legend}>{L("whenLabel")}</label>
        <p className="mt-1 text-sm text-ink-2">{L("whenHelp")}</p>
        <input id="q-when" type="datetime-local" value={a.observedAt} max={localInputValue(new Date())} onChange={(e) => set("observedAt", e.target.value)} className="mt-3 min-h-11 rounded-md border border-line-strong bg-surface px-3 text-base" />
      </div>
      <div className={fieldset}>
        <p className={legend}>{L("photoLabel")}</p>
        <p className="mt-1 text-sm text-ink-2">{L("photoHelp")}</p>
        {photo ? (
          <Button type="button" variant="secondary" className="mt-3" onClick={() => setPhoto(null)}>{L("photoRemove")}</Button>
        ) : (
          <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-action">
            {L("photoAdd")}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await shrinkPhoto(f)); }} />
          </label>
        )}
      </div>
      <div className={fieldset}>
        <p className={legend}>{L("voiceLabel")}</p>
        <p className="mt-1 text-sm text-ink-2">{L("voiceHelp")}</p>
        {!voiceSupported ? <p className="mt-3 text-sm text-ink-2">{L("voiceUnsupported")}</p> : recording ? (
          <div className="mt-3 flex items-center gap-3" role="status"><span className="font-semibold">{L("voiceRecording")}</span><Button type="button" variant="secondary" onClick={() => recorder.current?.stop()}>{L("voiceStop")}</Button></div>
        ) : voice ? (
          <div className="mt-3 flex flex-wrap items-center gap-3"><audio controls src={URL.createObjectURL(voice)} className="max-w-full" /><Button type="button" variant="secondary" onClick={() => setVoice(null)}>{L("voiceRemove")}</Button></div>
        ) : (
          <Button type="button" variant="secondary" className="mt-3" onClick={() => void startRecording().catch(() => undefined)}>{L("voiceStart")}</Button>
        )}
      </div>
      {error ? <Notice variant="error" role="alert" title={L("errorTitle")}>{labels.errors[error]}</Notice> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" disabled={sending}>{sending ? L("submitting") : L("submit")}</Button>
        <Button type="button" size="lg" variant="ghost" onClick={() => setStep("consent")}>{L("back")}</Button>
      </div>
    </form>
    </>
  );
}
