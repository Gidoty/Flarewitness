# Data licence

Two kinds of material appear on FlareWitness. They have different licences.

## Data FlareWitness creates: CC BY 4.0

[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/) applies only to
data we create ourselves:

- community witness counts (never individual reports, and never counts under 3),
- place names and site catalogue entries we compile from public gazetteers,
- our method text, parameters and model version records,
- the SHA-256 hash log.

## VIIRS Nightfire derived images: not CC BY

Everything derived from VIIRS Nightfire (VNF) is **not** released under CC BY. That covers the nightly timeline
images, the map status images, the status flags and the PDF pages of evidence packets. They are shown under the
VNF Academic Licence (26 January 2026) and the written reply of the Earth Observation Group (EOG) of
9 December 2026: no monthly aggregation, nightly data only in a non-downloadable format, no volume or CO2
estimates for the current or previous year, and the source notice on every product:

> This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines.

Do not copy, scrape or redistribute those images in bulk, and do not rebuild nightly data from them.
We never publish raw VNF records. NASA VIIRS active fire data, if used as a fallback, is open under NASA's data policy.

Source licences and rules are listed in `docs/DATA_SOURCES.md`. Code is MIT licensed (see `LICENSE`).
