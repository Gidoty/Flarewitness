// MapLibre runs in a web worker. Serve the worker files from our own origin (no CDN, nothing bundled twice).
import { cpSync, mkdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const dist = path.dirname(createRequire(import.meta.url).resolve("maplibre-gl/package.json")) + "/dist";
const out = path.resolve(import.meta.dirname, "../public/maplibre");
mkdirSync(out, { recursive: true });
for (const f of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) cpSync(path.join(dist, f), path.join(out, f));
console.log("copied maplibre worker files");
