import { loadCatalogue, loadStatuses } from "@/lib/data";
import { mapSvg, mapView, parseArea, parseShow } from "@/lib/render/map";
import { svgToPng } from "@/lib/render/png";

export const dynamic = "force-dynamic";

/** PNG of the flare-site map. Marker status is drawn into the picture and is not returned as data. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const area = parseArea(url.searchParams.get("area") ?? undefined);
  const show = parseShow(url.searchParams.get("show") ?? undefined);
  const [catalogue, statuses] = await Promise.all([loadCatalogue().catch(() => null), loadStatuses()]);
  if (!catalogue || !statuses) return new Response("Not found", { status: 404 });
  const sites = catalogue.sites.map((s) => ({ id: s.site_id, lat: s.lat, lon: s.lon, status: statuses.byId.get(s.site_id) ?? ("none" as const) }));
  const view = mapView(area);
  const png = await svgToPng(mapSvg(sites, area, show, catalogue.isTestData), Math.round(view.w * 2));
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=600, s-maxage=3600",
      "X-Robots-Tag": "noindex",
      "Content-Disposition": "inline",
    },
  });
}
