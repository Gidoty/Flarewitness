# Method

The public text is the About and method page (`web/app/[locale]/about/page.tsx`). This file is the short
technical version for people reading the repository. Parameter values are generated from
`engine/src/flarewitness/params.py`, so the page and the engine cannot disagree.

## EOG reply (9 December 2026)

EOG ruled that monthly aggregation is not allowed and that nightly data may be published in a non-downloadable
format. The product therefore has no monthly VNF figures. Each night is shown on its own, as a picture drawn on the server.

## Pipeline

1. Read EOG ezCSV nightly files (internal only). Keep detections inside Rivers and Bayelsa, at or above the flare temperature floor when a temperature is given.
2. Build a site catalogue: cluster detections, keep locations with at least `site_min_detection_nights` detection nights, snap centroids to 0.01 degrees. Nights before a site's first detection are `not_observable` for that site.
3. Label every site-night with one of three states:
   - `detected`: a detection at the site.
   - `not_detected`: no detection on a night that counts as observable. A night is observable only if at least `neighbour_detect_share` of at least `neighbour_min_sites` sites within `neighbour_radius_km` were detected (a cloud and coverage proxy).
   - `not_observable`: no file that night, or the proxy says cloud or no pass.
4. Run: count the trailing consecutive `not_detected` nights, skipping `not_observable` nights. `detected` ends the run.
5. Baseline: the `baseline_nights` calendar nights before the run. The site counts as "usually burning" if it has at least `baseline_min_observable` observable nights there and was detected on at least `baseline_min_detect_share` of them.
6. Status:
   - `drop`: run of at least N = `run_min_nights` (7) observable nights, baseline shows usual burning, latest observable night is within `stale_nights` of the data date.
   - `corroborated`: a `drop` plus at least `corroboration_min_unlit_reports` witness reports of an unlit flare inside the run window (raw counts).
   - `normal`: usually burning, run below N.
   - `none`: not enough observable nights to judge. This is the neutral class.
7. Timeline: the last `timeline_nights` (91) nights, drawn as a picture. Witness reports are placed on the same nights, only for sites with at least `public_min_cell` reports in the window.
8. Discrepancy level is `no_operator_figure` when no official operator figure exists, and `comparison_withheld` for years where the licence blocks volume output (`policy.py`).

Why N = 7: if a burning site is missed on a given observable night with probability 0.1, seven in a row happens about 1 time in 10 million nights. At 0.3 it is about 1 in 4,500, if nights are independent. Nights are not fully independent (one cloud system can cover several), which is why a flag is an estimate and never a finding of fact.

## Where nightly values live

`web/server-data` (server only, never under `public/`). The browser receives PNG images from `/api/img/timeline/[siteId]` and
`/api/img/map`. No route returns JSON or CSV with VNF values. `web/tests/no-vnf-in-browser.test.ts` and
`scripts/check-no-raw-data.sh` check this.

## Licence guards

`engine/src/flarewitness/policy.py` enforces the Academic Licence and the EOG reply: no monthly aggregation, no raw records, no volume or CO2 for
the current or previous year unless EOG has published that year. The data contract rejects violating files, and export and packet
builds assert that no VNF-derived key reaches a public file or a zip.

## Limits

Heat is not methane. One overpass per night. Cloud is approximated from neighbouring sites. Boundaries are generalised.
Discrepancy is an estimate and never an accusation.

## Citations

- Elvidge, C.D., et al. (2013). VIIRS Nightfire: Satellite pyrometry at night. Remote Sensing, 5(9), 4423-4449. https://doi.org/10.3390/rs5094423 (DOI as given in the VNF Academic Licence, supplied by the owner; title and lead author also found in Consensus on 8 Dec 2026).
- Elvidge, C.D., et al. (2016). Methods for global survey of natural gas flaring from Visible Infrared Imaging Radiometer Suite data. Energies, 9(1), 14. https://doi.org/10.3390/en9010014 (DOI as given in the VNF Academic Licence, supplied by the owner; title and lead author also found in Consensus on 8 Dec 2026). Consensus lists the year as 2015 (online ahead of the January 2016 issue); we follow the licence text, which says 2016.
