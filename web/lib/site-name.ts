import type { Site } from "@/lib/data-types";

type T = (key: string, values?: Record<string, string | number>) => string;

/**
 * Display name of a flare site: its distance from the nearest listed place ("12 km from Twon-Brass",
 * or "Near Twon-Brass" within 2 km). A site with no listed place close enough is "Flare site in
 * Bayelsa State". Coordinates are never a title: they are returned separately, for small text.
 */
export function siteName(site: Site, tSite: T, tMap: T): { title: string; code: string; coords: string } {
  const km = site.nearest_place_km ?? null;
  const title = site.nearest_place
    ? km !== null && km >= 2
      ? tSite("fromPlace", { km, place: site.nearest_place })
      : tSite("nearPlace", { place: site.nearest_place })
    : tSite("unnamed", { state: tMap(`state.${site.state}`) });
  return { title, code: site.site_id, coords: `${site.lat.toFixed(2)}°N, ${site.lon.toFixed(2)}°E` };
}
