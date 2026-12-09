import "../globals.css";

import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import localFont from "next/font/local";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DemoRibbon } from "@/components/layout/demo-ribbon";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { routing } from "@/i18n/routing";
import { loadDataMode } from "@/lib/data";

const inter = localFont({
  src: [
    { path: "../fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/inter-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});
const serif = localFont({
  src: [{ path: "../fonts/source-serif-4-600.woff2", weight: "600", style: "normal" }],
  variable: "--font-serif-4",
  display: "swap",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f8f6f0" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://flarewitness.vercel.app"),
    title: { default: `${t("siteName")}: ${t("tagline")}`, template: `%s | ${t("siteName")}` },
    description: t("description"),
    applicationName: t("siteName"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "nav" });
  const mode = await loadDataMode();

  return (
    <html lang={locale} className={`${inter.variable} ${serif.variable}`}>
      <body className="flex min-h-dvh flex-col">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-3 focus:text-surface"
          >
            {t("skip")}
          </a>
          <SiteHeader />
          {mode === "test" ? <DemoRibbon /> : null}
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter mode={mode} />
      </body>
    </html>
  );
}
