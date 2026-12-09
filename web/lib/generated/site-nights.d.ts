/* Generated from engine/schemas. Do not edit. Run `make schema`. */

/**
 * The latest night in the data.
 */
export type AsOf = string;
export type DiscrepancyLevel =
  | "no_operator_figure"
  | "comparison_withheld"
  | "insufficient_data"
  | "consistent"
  | "satellite_above_small"
  | "satellite_above_moderate"
  | "satellite_above_large"
  | "satellite_below";
export type GeneratedAt = string;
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
export type Night = string;
export type State = "detected" | "not_detected" | "not_observable";
export type Nights = NightEntry[];
export type OperatorReportedMcm = number | null;
export type OperatorSourceId = string | null;
export type RunNights = number;
export type RunSince = string | null;
export type SchemaVersion = string;
export type SiteId = string;
export type Status = "normal" | "drop" | "corroborated" | "none";
export type Visibility = "server_only";
export type WindowStart = string;
export type BlackSmoke = number;
export type Loud = number;
export type Night1 = string;
export type Reports = number;
export type Smell = number;
export type Unlit = number;
export type Witness = WitnessNight[];

export interface SiteNightsFile {
  as_of: AsOf;
  discrepancy_level: DiscrepancyLevel;
  generated_at: GeneratedAt;
  is_test_data: IsTestData;
  licence_notice: LicenceNotice;
  model_version: ModelVersion;
  nights: Nights;
  operator_reported_mcm: OperatorReportedMcm;
  operator_source_id: OperatorSourceId;
  run_nights: RunNights;
  run_since: RunSince;
  schema_version: SchemaVersion;
  site_id: SiteId;
  status: Status;
  visibility?: Visibility;
  window_start: WindowStart;
  witness: Witness;
}
export interface NightEntry {
  night: Night;
  state: State;
}
/**
 * Accepted witness reports on one night. Present only when the site has at least 3 reports in
 * the window, so a lone report is never shown.
 */
export interface WitnessNight {
  black_smoke: BlackSmoke;
  loud: Loud;
  night: Night1;
  reports: Reports;
  smell: Smell;
  unlit: Unlit;
}
