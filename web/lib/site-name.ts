import type { Site } from "@/lib/data-types";

type T = (key: string, values?: Record<string, string | number>) => string;

/**
 * Display name of a flare site. A site is named after the nearest listed place ("Near Bonny"). A site
 * with no listed place close enough is named by its state and rounded position. The site code is
 * always returned as well, to be shown small beneath the name.
 */
export function siteName(site: Site, tSite: T, tMap: T): { title: string; code: string } {
  const title = site.nearest_place
    ? tSite("nearPlace", { place: site.nearest_place })
    : tSite("stateAndPosition", { state: tMap(`state.${site.state}`), lat: site.lat.toFixed(2), lon: site.lon.toFixed(2) });
  return { title, code: site.site_id };
}
