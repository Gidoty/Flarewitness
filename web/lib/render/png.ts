import { readFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import { FONT } from "./palette";

const REGULAR = path.join(process.cwd(), "assets", "fonts", "inter-400.ttf");
const SEMIBOLD = path.join(process.cwd(), "assets", "fonts", "inter-600.ttf");
const FONT_FILES = [REGULAR, SEMIBOLD];

/** Rasterises an SVG string on the server to a small PNG. Fonts come from the repository, not from the host system. */
export async function svgToPng(svg: string, widthPx: number): Promise<Buffer> {
  readFileSync(REGULAR); // fail loudly if the font files did not ship with the function
  readFileSync(SEMIBOLD);
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: widthPx },
    font: { fontFiles: FONT_FILES, loadSystemFonts: false, defaultFontFamily: FONT },
    background: "#ffffff",
  });
  // The pictures use a handful of flat colours. A 48-colour palette cuts them to about a quarter of the
  // size with no visible change, which matters on slow connections.
  return sharp(resvg.render().asPng()).png({ palette: true, colours: 48, quality: 90, effort: 7, compressionLevel: 9 }).toBuffer();
}
