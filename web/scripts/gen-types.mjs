// Generates TypeScript types from the engine's JSON Schemas (the data contract).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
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

// The licence notice text lives in the engine (policy.py) so every product uses the exact same words.
const notice = JSON.parse(readFileSync(path.join(schemaDir, "licence-notice.json"), "utf8"));
writeFileSync(
  path.join(outDir, "licence.ts"),
  `/* Generated from engine/schemas/licence-notice.json. Do not edit. Run \`make schema\`. */
export const LICENCE_NOTICE = ${JSON.stringify(notice.full)};
export const LICENCE_NOTICE_SHORT = ${JSON.stringify(notice.short)};
export const SYNTHETIC_NOTICE = ${JSON.stringify(notice.synthetic)};
`,
);
console.log("wrote lib/generated/licence.ts");

// Model parameters, so the About page shows the numbers the engine actually uses.
const params = JSON.parse(readFileSync(path.join(schemaDir, "parameters.json"), "utf8"));
writeFileSync(
  path.join(outDir, "parameters.ts"),
  `/* Generated from engine/schemas/parameters.json. Do not edit. Run \`make schema\`. */
export const MODEL_VERSION = ${JSON.stringify(params.model_version)};
export const PARAMETERS = ${JSON.stringify(params.parameters, null, 2)} as const;
`,
);
console.log("wrote lib/generated/parameters.ts");
