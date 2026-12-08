# Gazetteer: place names for flare sites

`ne_populated_places_nigeria.geojson` holds the 68 Nigerian features of Natural Earth "Populated Places"
(1:10m, simple), via the `nvkelso/natural-earth-vector` repository. Public domain.
Retrieved 8 December 2026. Columns kept: name, state (adm1name), pop_max.

Limit: this is a short list of towns, not villages. Only 8 places fall inside the Rivers and Bayelsa region
(Port Harcourt, Warri, Sapele, Aba, Owerri, Umuahia, Orlu, Opobo). A site gets a place name only when one of
them is within `place_max_km` (25 km, see `params.py`). Every other site is shown by its site code.

Village-level names need the GeoNames Nigeria file (`NG.txt`, CC BY 4.0, https://download.geonames.org/export/dump/NG.zip).
The build machine could not reach GeoNames, so the owner needs to download it and place it at
`data/reference/gazetteer/NG.txt`. `flarewitness.gazetteer.load_geonames` reads it and the pipeline prefers it.
