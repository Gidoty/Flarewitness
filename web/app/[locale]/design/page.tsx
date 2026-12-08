import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { EmptyState, SkeletonList } from "@/components/ui/empty-state";
import { DiscrepancyMark } from "@/components/ui/marks";
import { Notice } from "@/components/ui/notice";
import { SourceNotice } from "@/components/ui/source-notice";
import { StatusLegend } from "@/components/ui/status-legend";
import { DISCREPANCY_CLASSES } from "@/lib/status";

export const metadata: Metadata = { title: "Design reference", robots: { index: false, follow: false } };

const SWATCHES: [string, string][] = [
  ["paper", "#fbfaf7"], ["surface", "#ffffff"], ["sunken", "#f2f0ea"], ["ink", "#1c2430"], ["ink-2", "#444f5e"],
  ["ink-3", "#5d6877"], ["line", "#e3e0d8"], ["line-strong", "#857f70"], ["rule", "#cdc8bb"], ["action", "#0b5b73"], ["action-hover", "#084657"],
  ["status-normal", "#2f6fa3"], ["status-drop", "#e8a838"], ["status-corroborated", "#5e2a8c"],
  ["disc-below", "#7fb0d6"], ["disc-consistent", "#9aa1ab"], ["disc-above-1", "#f0c35a"], ["disc-above-2", "#d9822b"], ["disc-above-3", "#8a3a10"],
];
const TYPE: [string, string, string][] = [
  ["text-4xl", "text-4xl font-serif font-semibold", "Display, 48px"],
  ["text-3xl", "text-3xl font-serif font-semibold", "Heading 1, 38px"],
  ["text-2xl", "text-2xl font-serif font-semibold", "Heading 2, 30px"],
  ["text-xl", "text-xl font-serif font-semibold", "Heading 3, 24px"],
  ["text-lg", "text-lg", "Lead paragraph, 20px"],
  ["text-base", "text-base", "Body text, 17px. Readable on a small screen in bright light."],
  ["text-sm", "text-sm", "Supporting text, 15px"],
  ["text-xs", "text-xs", "Captions and source lines, 13px"],
];

export default async function DesignPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const d = await getTranslations("discrepancy");

  return (
    <div className="mx-auto max-w-page space-y-14 px-4 py-10 sm:px-6">
      <header className="max-w-2xl">
        <h1 className="text-3xl">Design reference</h1>
        <p className="mt-3 text-ink-2">
          Internal reference for the FlareWitness design system. It shows tokens and component states only. It contains no
          site data and is not part of the public product.
        </p>
      </header>

      <section aria-labelledby="colour">
        <h2 id="colour" className="text-xl">Colour tokens</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {SWATCHES.map(([name, hex]) => (
            <li key={name} className="overflow-hidden rounded-md border border-line bg-surface text-xs">
              <div className="h-14 border-b border-line" style={{ background: hex }} />
              <div className="p-2"><p className="font-semibold text-ink">{name}</p><p className="text-ink-3">{hex}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="type">
        <h2 id="type" className="text-xl">Type scale</h2>
        <p className="mt-2 text-sm text-ink-2">Source Serif 4 (semibold) for headings, Inter (regular and semibold) for interface and body text. Both are open-licence, self-hosted, latin subset.</p>
        <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
          {TYPE.map(([token, cls, sample]) => (
            <li key={token} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-baseline sm:gap-6">
              <code className="w-24 shrink-0 text-xs text-ink-3">{token}</code>
              <span className={cls}>{sample}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="buttons">
        <h2 id="buttons" className="text-xl">Buttons</h2>
        <p className="mt-2 text-sm text-ink-2">All targets are at least 44 by 44 pixels.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="lg">Large primary</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section aria-labelledby="status">
        <h2 id="status" className="text-xl">Satellite status scale</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">
          Ordered blue, amber, purple. Every class has its own shape and a text label, so colour is never the only signal.
        </p>
        <div className="mt-4"><StatusLegend /></div>
      </section>

      <section aria-labelledby="disc">
        <h2 id="disc" className="text-xl">Discrepancy scale</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">
          Blue below, grey at the neutral midpoint, then three ordered steps above. The last two classes are not part of the
          scale: they mean there is nothing to compare.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {DISCREPANCY_CLASSES.map((kind) => (
            <li key={kind} className="flex items-center gap-3 rounded-md border border-line bg-surface p-4 text-sm font-semibold">
              <DiscrepancyMark kind={kind} size={24} />
              {d(kind)}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="source" className="space-y-3">
        <h2 id="source" className="text-xl">Source notice (licence condition)</h2>
        <p className="max-w-2xl text-sm text-ink-2">Shown under every chart, map and packet. The short form is for tight spaces only.</p>
        <SourceNotice mode="real" />
        <SourceNotice mode="real" variant="short" />
        <SourceNotice mode="test" />
      </section>

      <section aria-labelledby="notices" className="space-y-3">
        <h2 id="notices" className="text-xl">Notices</h2>
        <Notice variant="estimate" title="Estimates, not verified">Satellite figures are estimates. They are not verified.</Notice>
        <Notice variant="info" title="Information">A neutral note that supports the page.</Notice>
        <Notice variant="error" role="alert" title="Could not send">Your report is saved on this phone. We will try again when you are online.</Notice>
      </section>

      <section aria-labelledby="states" className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 id="states" className="text-xl">Loading</h2>
          <div className="mt-4"><SkeletonList label="Loading" rows={3} /></div>
        </div>
        <div>
          <h2 className="text-xl">Empty</h2>
          <div className="mt-4"><EmptyState title="No witness reports yet" action={<Button variant="secondary">Add a report</Button>}>Be the first to describe what you see at this site.</EmptyState></div>
        </div>
      </section>
    </div>
  );
}
