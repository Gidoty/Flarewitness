/* Generated from engine/schemas. Do not edit. Run `make schema`. */

export type AsOfMonth = string;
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
export type FacilityName = string | null;
export type FirstDetectedMonth = string;
export type LastDetectedMonth = string;
export type Lat = number;
export type Lon = number;
export type NearestPlace = string | null;
/**
 * Distance to the named place, rounded to whole kilometres.
 */
export type NearestPlaceKm = number | null;
export type NearestPlaceSourceId = string | null;
export type OfficialSourceId = string | null;
/**
 * Only where an official public dataset names this exact site.
 */
export type OperatorName = string | null;
export type PrimarySourceId = string;
export type SiteId = string;
export type State = "Rivers" | "Bayelsa";
export type Sites = Site[];

export interface SitesFile {
  as_of_month: AsOfMonth;
  generated_at: GeneratedAt;
  is_test_data: IsTestData;
  licence_notice: LicenceNotice;
  model_version: ModelVersion;
  schema_version: SchemaVersion;
  sites: Sites;
}
export interface Site {
  facility_name: FacilityName;
  first_detected_month: FirstDetectedMonth;
  last_detected_month: LastDetectedMonth;
  lat: Lat;
  lon: Lon;
  nearest_place: NearestPlace;
  nearest_place_km?: NearestPlaceKm;
  nearest_place_source_id: NearestPlaceSourceId;
  official_source_id: OfficialSourceId;
  operator_name: OperatorName;
  primary_source_id: PrimarySourceId;
  site_id: SiteId;
  state: State;
}
