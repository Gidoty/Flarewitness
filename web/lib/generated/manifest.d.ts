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
  model_version: ModelVersion;
  parameters_sha256: ParametersSha256;
  rerun_command: RerunCommand;
  schema_version: SchemaVersion;
}
export interface InputFile {
  name: Name;
  sha256: Sha256;
}
