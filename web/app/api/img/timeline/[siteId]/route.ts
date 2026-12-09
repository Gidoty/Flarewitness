import { loadSiteNights } from "@/lib/data";
import { svgToPng } from "@/lib/render/png";
import { timelineSize, timelineSvg, type TimelineLayout } from "@/lib/render/timeline";

export const dynamic = "force-dynamic";

/** PNG of one site's nightly timeline. The nights themselves are never returned as data. */
export async function GET(req: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const data = await loadSiteNights(siteId);
  if (!data) return new Response("Not found", { status: 404 });
  const layout: TimelineLayout = new URL(req.url).searchParams.get("layout") === "wide" ? "wide" : "tall";
  const { w } = timelineSize(data.window_start, data.as_of, layout);
  const png = await svgToPng(timelineSvg(data, layout), w * 2);
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=600, s-maxage=3600",
      "X-Robots-Tag": "noindex",
      "Content-Disposition": "inline",
    },
  });
}
