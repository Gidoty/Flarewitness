/* Generated from engine/schemas/parameters.json. Do not edit. Run `make schema`. */
export const MODEL_VERSION = "0.2.0-dev";
export const PARAMETERS = {
  "baseline_min_detect_share": 0.7,
  "baseline_min_observable": 20,
  "baseline_nights": 60,
  "boundary_tolerance_deg": 0.03,
  "corroboration_min_unlit_reports": 2,
  "min_flare_temp_k": 1400,
  "neighbour_detect_share": 0.4,
  "neighbour_min_sites": 3,
  "neighbour_radius_km": 50,
  "place_max_km": 25,
  "public_min_cell": 3,
  "run_min_nights": 7,
  "site_min_detection_nights": 12,
  "stale_nights": 14,
  "timeline_nights": 91
} as const;
