/* Generated from engine/schemas. Do not edit. Run `make schema`. */

export type AsOfMonth = string;
export type GeneratedAt = string;
export type GitSha = string | null;
export type Name = string;
export type Sha256 = string;
export type InputFiles = InputFile[];
/**
 * True for any output built from synthetic input.
 */
export type IsTestData = boolean;
/**
 * Exact notice required by the VNF Academic Licence on every product made from real VNF data. Synthetic output carries the synthetic notice instead, never the licence notice.
 */
export type LicenceNotice =
  | "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines."
  | "Synthetic test data. Not derived from satellite observations.";
export type ModelVersion = string;
export type ParametersSha256 = string;
export type RerunCommand = string;
export type SchemaVersion = string;

export interface Manifest {
  as_of_month: AsOfMonth;
  generated_at: GeneratedAt;
  git_sha: GitSha;
  input_files: InputFiles;
  is_test_data: IsTestData;
  licence_notice: LicenceNotice;
  model_version: ModelVersion;
  parameters_sha256: ParametersSha256;
  rerun_command: RerunCommand;
  schema_version: SchemaVersion;
}
export interface InputFile {
  name: Name;
  sha256: Sha256;
}
