import type { Site, SiteMonth } from "@/lib/generated/sites-and-series";

export type { Site, SiteMonth };
export type SiteSeries = { site: Site; months: SiteMonth[]; asOf: string; isTestData: boolean; modelVersion: string };
