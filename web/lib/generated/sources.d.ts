/* Generated from engine/schemas. Do not edit. Run `make schema`. */

export type AsOfMonth = string;
export type GeneratedAt = string;
/**
 * True for any output built from synthetic input.
 */
export type IsTestData = boolean;
export type ModelVersion = string;
export type SchemaVersion = string;
export type DetailLevel = "standard" | "lower";
export type Id = string;
export type Name = string;
export type Sha256 = string;
export type InputFiles = InputFile[];
export type Licence = string;
export type Name1 = string;
export type Publisher = string;
export type RetrievedAt = string | null;
export type Url = string;
export type Sources = Source[];

export interface SourcesFile {
  as_of_month: AsOfMonth;
  generated_at: GeneratedAt;
  is_test_data: IsTestData;
  model_version: ModelVersion;
  schema_version: SchemaVersion;
  sources: Sources;
}
export interface Source {
  detail_level: DetailLevel;
  id: Id;
  input_files: InputFiles;
  licence: Licence;
  name: Name1;
  publisher: Publisher;
  retrieved_at: RetrievedAt;
  url: Url;
}
export interface InputFile {
  name: Name;
  sha256: Sha256;
}
