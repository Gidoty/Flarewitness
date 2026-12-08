# Method

The public text is the About and method page (`web/app/[locale]/about/page.tsx`). This file is the short
technical version for people reading the repository. Parameter values are generated from
`engine/src/flarewitness/params.py`, so the page and the engine cannot disagree.

## Pipeline

1. Read EOG ezCSV nightly files (internal only). Keep detections inside Rivers and Bayelsa, at or above the flare temperature floor when a temperature is given.
2. Build a site catalogue: cluster detections, keep locations with at least `site_min_detection_nights` detection nights, snap centroids to 0.01 degrees.
3. For each site and night, label the night `detected`, `quiet` or `unobserved`. A non-detected night is `quiet` (observable) only if at least `neighbour_detect_share` of at least `neighbour_min_sites` sites within `neighbour_radius_km` were detected.
4. For each site and month, rate = detected / (detected + quiet), with a 95% Wilson interval. Publish only months with at least `min_file_nights_per_month` nights of files and `min_observable_nights` observable nights.
5. Baseline = trailing `baseline_months` months with at least `baseline_min_observable_nights` observable nights. Flag `unusual_drop` when the month's upper bound is below the baseline's lower bound.
6. Corroboration needs at least `corroboration_min_unlit_reports` unlit witness reports at the site in the month. Public witness counts below `public_min_cell` are hidden.
7. Discrepancy level is `no_operator_figure` when no official operator figure exists, and `comparison_withheld` for years where the licence blocks volume output (`policy.py`).

## Licence guards

`engine/src/flarewitness/policy.py` enforces the Academic Licence: monthly output only, no raw records, no volume or CO2 for
the current or previous year unless EOG has published that year. The data contract rejects violating files.

## Limits

Heat is not methane. One overpass per night. Cloud is approximated from neighbouring sites. Boundaries are generalised.
Discrepancy is an estimate and never an accusation.

## Citations

- Elvidge, C.D., et al. (2013). VIIRS Nightfire: Satellite pyrometry at night. Remote Sensing, 5(9), 4423-4449. https://doi.org/10.3390/rs5094423 (DOI as given in the VNF Academic Licence, supplied by the owner; title and lead author also found in Consensus on 8 Dec 2026).
- Elvidge, C.D., et al. (2016). Methods for global survey of natural gas flaring from Visible Infrared Imaging Radiometer Suite data. Energies, 9(1), 14. https://doi.org/10.3390/en9010014 (DOI as given in the VNF Academic Licence, supplied by the owner; title and lead author also found in Consensus on 8 Dec 2026). Consensus lists the year as 2015 (online ahead of the January 2016 issue); we follow the licence text, which says 2016.
