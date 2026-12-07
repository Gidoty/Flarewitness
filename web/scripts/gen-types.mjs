// Generates TypeScript types from the engine's JSON Schemas (the data contract).
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compileFromFile } from "json-schema-to-typescript";

const schemaDir = path.resolve(import.meta.dirname, "../../engine/schemas");
const outDir = path.resolve(import.meta.dirname, "../lib/generated");
mkdirSync(outDir, { recursive: true });
for (const file of readdirSync(schemaDir).filter((f) => f.endsWith(".schema.json"))) {
  const name = file.replace(".schema.json", "");
  const ts = await compileFromFile(path.join(schemaDir, file), { additionalProperties: false, bannerComment: "/* Generated from engine/schemas. Do not edit. Run `make schema`. */" });
  writeFileSync(path.join(outDir, `${name}.d.ts`), ts);
  console.log(`wrote lib/generated/${name}.d.ts`);
}
