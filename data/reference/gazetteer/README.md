# Gazetteer: place names for flare sites

Place names come from the first of these files that exists:

1. `NG.txt`: the GeoNames Nigeria dump (owner download, optional).
2. `ng_places_geonames.json`: 929 Nigerian populated places (towns and villages with at least 500 people).
   Taken from the GeoNames-derived `cities.json` list (`lutangar/cities.json`), country code NG, retrieved 9 December 2026.
   Licence: GeoNames data is CC BY 4.0. Credit: "Place names: GeoNames (geonames.org), CC BY 4.0".
   About 100 of the places fall inside the Rivers and Bayelsa region. Places smaller than 500 people are missing.
3. `ne_populated_places_nigeria.geojson`: 68 Nigerian towns from Natural Earth (public domain), kept as a fallback.

A site gets a name only when a place from the file in use lies within `place_max_km` (40 km, see `params.py`).
Names are not checked by hand. A site that is far from every listed place keeps its site code.
