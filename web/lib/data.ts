import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Site, SiteMonth, SiteSeries } from "@/lib/data-types";
import { monthStatus, type Status } from "@/lib/status";

const DIR = path.join(process.cwd(), "public", "data");

async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(path.join(DIR, file), "utf8")) as T;
}

type SitesFile = { as_of_month: string; is_test_data: boolean; model_version: string; generated_at: string; sites: Site[] };
type SeriesFile = { as_of_month: string; is_test_data: boolean; site_id: string; months: SiteMonth[] };

export function statusOf(months: SiteMonth[], asOf: string): { status: Status; month: SiteMonth | null } {
  const latest = months.find((m) => m.month === asOf) ?? null;
  return { status: latest ? monthStatus(latest) : "none", month: latest };
}

export async function loadOverview() {
  const file = await readJson<SitesFile>("sites.json");
  const sites = await Promise.all(
    file.sites.map(async (site) => {
      const series = await readJson<SeriesFile>(`sites/${site.site_id}.json`);
      const { status, month } = statusOf(series.months, file.as_of_month);
      return { site, status, rate: month?.rate ?? null };
    }),
  );
  sites.sort((a, b) => a.site.site_id.localeCompare(b.site.site_id));
  return { asOf: file.as_of_month, isTestData: file.is_test_data, modelVersion: file.model_version, sites };
}

export async function loadSite(siteId: string): Promise<SiteSeries | null> {
  if (!/^[a-z0-9-]{3,32}$/.test(siteId)) return null;
  try {
    const file = await readJson<SeriesFile>(`sites/${siteId}.json`);
    const sitesFile = await readJson<SitesFile>("sites.json");
    const site = sitesFile.sites.find((s) => s.site_id === siteId);
    if (!site) return null;
    return { site, months: file.months, asOf: file.as_of_month, isTestData: file.is_test_data, modelVersion: sitesFile.model_version };
  } catch {
    return null;
  }
}

export async function loadSiteIds(): Promise<string[]> {
  return (await readJson<SitesFile>("sites.json")).sites.map((s) => s.site_id);
}

/** Whether the published data is real or synthetic. Decides which source notice is shown. */
export async function loadDataMode(): Promise<"real" | "test"> {
  try {
    return (await readJson<SitesFile>("sites.json")).is_test_data ? "test" : "real";
  } catch {
    return "real";
  }
}

export async function loadSourceName(id: string | null): Promise<string | null> {
  if (!id) return null;
  try {
    const file = await readJson<{ sources: { id: string; name: string }[] }>("sources.json");
    return file.sources.find((s) => s.id === id)?.name ?? null;
  } catch {
    return null;
  }
}
