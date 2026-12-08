/* Generated from engine/schemas/parameters.json. Do not edit. Run `make schema`. */
export const MODEL_VERSION = "0.1.0-dev";
export const PARAMETERS = {
  "baseline_min_observable_nights": 60,
  "baseline_months": 12,
  "boundary_tolerance_deg": 0.03,
  "ci_z": 1.96,
  "corroboration_min_unlit_reports": 2,
  "min_file_nights_per_month": 20,
  "min_flare_temp_k": 1400,
  "min_observable_nights": 8,
  "neighbour_detect_share": 0.4,
  "neighbour_min_sites": 3,
  "neighbour_radius_km": 50,
  "place_max_km": 25,
  "public_min_cell": 3,
  "site_min_detection_nights": 12
} as const;
