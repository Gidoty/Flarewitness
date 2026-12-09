/**
 * Data access for server components and image routes.
 *
 * Two trees, kept apart on purpose (EOG's reply of 9 December 2026, see CLAUDE.md Amendment 3):
 *
 * - `public/data`: site catalogue, sources, manifest, packets. No VNF-derived value. Browsers may fetch it.
 * - `server-data`: nightly states, flags and witness nights. VNF-derived. Only functions in this file
 *   read it, and only server code imports this file. It is never copied under `public/`, and no route
 *   returns it as JSON. A test checks that no client component imports it.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Site, SiteNightsFile, SitesFile, StatusFile } from "@/lib/data-types";
import type { Status } from "@/lib/status";

const PUBLIC_DIR = path.join(process.cwd(), "public", "data");
const PRIVATE_DIR = path.join(process.cwd(), "server-data");

async function readJson<T>(dir: string, file: string): Promise<T> {
  return JSON.parse(await readFile(path.join(dir, file), "utf8")) as T;
}

const validId = (id: string) => /^[a-z0-9-]{3,32}$/.test(id);

// ---- public catalogue ------------------------------------------------------------------------

export async function loadCatalogue() {
  const file = await readJson<SitesFile>(PUBLIC_DIR, "sites.json");
  const sites = [...file.sites].sort((a, b) => a.site_id.localeCompare(b.site_id));
  return { sites, isTestData: file.is_test_data, modelVersion: file.model_version };
}

export async function loadSiteIds(): Promise<string[]> {
  return (await loadCatalogue()).sites.map((s) => s.site_id);
}

export async function loadSiteMeta(siteId: string): Promise<Site | null> {
  if (!validId(siteId)) return null;
  try {
    return (await loadCatalogue()).sites.find((s) => s.site_id === siteId) ?? null;
  } catch {
    return null;
  }
}

/** Whether the published data is real or synthetic. Decides which source notice is shown. */
export async function loadDataMode(): Promise<"real" | "test"> {
  try {
    return (await readJson<SitesFile>(PUBLIC_DIR, "sites.json")).is_test_data ? "test" : "real";
  } catch {
    return "real";
  }
}

export async function loadSourceName(id: string | null): Promise<string | null> {
  if (!id) return null;
  try {
    const file = await readJson<{ sources: { id: string; name: string }[] }>(PUBLIC_DIR, "sources.json");
    return file.sources.find((s) => s.id === id)?.name ?? null;
  } catch {
    return null;
  }
}

// ---- server-only, VNF-derived ---------------------------------------------------------------

/** Status of every site, for drawing the map image. Never serialised to the browser. */
export async function loadStatuses(): Promise<{ asOf: string; byId: Map<string, Status> } | null> {
  try {
    const file = await readJson<StatusFile>(PRIVATE_DIR, "status.json");
    return { asOf: file.as_of, byId: new Map(file.sites.map((s) => [s.site_id, s.status])) };
  } catch {
    return null;
  }
}

export async function loadSiteNights(siteId: string): Promise<SiteNightsFile | null> {
  if (!validId(siteId)) return null;
  try {
    return await readJson<SiteNightsFile>(PRIVATE_DIR, path.join("sites", `${siteId}.json`));
  } catch {
    return null;
  }
}
