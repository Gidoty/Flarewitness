/* Generated from engine/schemas. Do not edit. Run `make schema`. */

/**
 * The latest night in the data.
 */
export type AsOf = string;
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
export type SchemaVersion = string;
/**
 * Consecutive observable nights not detected.
 */
export type RunNights = number;
export type RunSince = string | null;
export type SiteId = string;
export type Status = "normal" | "drop" | "corroborated" | "none";
export type Sites = SiteStatusEntry[];
export type Visibility = "server_only";

export interface StatusFile {
  as_of: AsOf;
  generated_at: GeneratedAt;
  is_test_data: IsTestData;
  licence_notice: LicenceNotice;
  model_version: ModelVersion;
  schema_version: SchemaVersion;
  sites: Sites;
  visibility?: Visibility;
}
export interface SiteStatusEntry {
  run_nights: RunNights;
  run_since: RunSince;
  site_id: SiteId;
  status: Status;
}
