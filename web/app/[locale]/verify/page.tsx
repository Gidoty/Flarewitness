import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { VerifyForm } from "@/components/verify/verify-form";

export const metadata: Metadata = {
  title: "Verify an evidence packet",
  description: "Check that an evidence packet is exactly the file FlareWitness logged. The check runs in your browser.",
};

export default async function VerifyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl">Verify an evidence packet</h1>
      <p className="mt-4 text-lg text-ink-2">
        Every packet we publish has a fingerprint (a SHA-256 hash) written to a public log that can only be added to.
        Choose a packet you were sent. Your browser computes its fingerprint and looks for it in the log.
      </p>
      <div className="mt-8"><VerifyForm /></div>
      <h2 className="mt-12 text-xl">What a match means</h2>
      <p className="mt-2 text-ink-2">
        A match means the file is byte for byte the one we logged on the date shown. It does not mean the figures
        are correct. They remain estimates. A change of a single character gives a different fingerprint and no match.
      </p>
      <h2 className="mt-8 text-xl">What the log is</h2>
      <p className="mt-2 text-ink-2">
        A table of fingerprints, each entry hashed together with the one before it. No tokens, no blockchain.
        The log is public and the database refuses edits and deletions.
      </p>
    </article>
  );
}
