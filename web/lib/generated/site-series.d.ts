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
export type BaselineHi = number | null;
export type BaselineLo = number | null;
export type BaselineRate = number | null;
export type Caveats = ("cloud_uncertain" | "short_record" | "fallback_source" | "few_observable_nights")[];
export type Confidence = "low" | "medium" | "high";
export type CorroboratedFlag = boolean;
export type DiscrepancyLevel =
  | "no_operator_figure"
  | "comparison_withheld"
  | "insufficient_data"
  | "consistent"
  | "satellite_above_small"
  | "satellite_above_moderate"
  | "satellite_above_large"
  | "satellite_below";
export type Hi = number;
export type Lo = number;
export type Mid = number;
export type Month = string;
export type NightsDetected = number;
export type NightsObservableEst = number;
export type OperatorReportedMcm = number | null;
export type OperatorSourceId = string | null;
export type Rate = number;
export type RateHi = number;
export type RateLo = number;
export type SatelliteFlag = "none" | "unusual_drop" | "insufficient_data";
export type SourceId = string;
export type Witness = WitnessSummary | "fewer_than_3";
export type BlackSmoke = number;
export type Loud = number;
export type Reports = number;
export type Smell = number;
export type Unlit = number;
export type Months = SiteMonth[];
export type SchemaVersion = string;
export type SiteId = string;

export interface SiteSeriesFile {
  as_of_month: AsOfMonth;
  generated_at: GeneratedAt;
  is_test_data: IsTestData;
  licence_notice: LicenceNotice;
  model_version: ModelVersion;
  months: Months;
  schema_version: SchemaVersion;
  site_id: SiteId;
}
export interface SiteMonth {
  baseline_hi: BaselineHi;
  baseline_lo: BaselineLo;
  baseline_rate: BaselineRate;
  caveats: Caveats;
  confidence: Confidence;
  corroborated_flag: CorroboratedFlag;
  discrepancy_level: DiscrepancyLevel;
  /**
   * Flared gas volume. Null unless policy.volume_publishable() allows this year.
   */
  heat_estimate_mcm: Interval | null;
  month: Month;
  nights_detected: NightsDetected;
  nights_observable_est: NightsObservableEst;
  operator_reported_mcm: OperatorReportedMcm;
  operator_source_id: OperatorSourceId;
  rate: Rate;
  rate_hi: RateHi;
  rate_lo: RateLo;
  ratio: Interval | null;
  satellite_flag: SatelliteFlag;
  source_id: SourceId;
  witness: Witness;
}
export interface Interval {
  hi: Hi;
  lo: Lo;
  mid: Mid;
}
export interface WitnessSummary {
  black_smoke: BlackSmoke;
  loud: Loud;
  reports: Reports;
  smell: Smell;
  unlit: Unlit;
}
