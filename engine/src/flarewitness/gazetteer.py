"""Nearest place name for a flare site.

A name is attached only when a real place from a named gazetteer lies within ``max_km``. Nothing is
guessed: a site with no place close enough keeps its site code as its only name.
"""

from __future__ import annotations

import csv
import json
from dataclasses import dataclass
from pathlib import Path

from flarewitness.model.coverage import haversine_km

NATURAL_EARTH_ID = "natural_earth_populated_places"
GEONAMES_ID = "geonames_ng"
GEONAMES_LIST_ID = "geonames_cities500"


@dataclass(frozen=True, slots=True)
class Place:
    name: str
    lat: float
    lon: float
    source_id: str


@dataclass(frozen=True, slots=True)
class Nearest:
    place: Place
    km: float


def load_naturalearth(path: Path) -> list[Place]:
    data = json.loads(path.read_text(encoding="utf-8"))
    return [
        Place(
            name=f["properties"]["name"],
            lat=f["geometry"]["coordinates"][1],
            lon=f["geometry"]["coordinates"][0],
            source_id=NATURAL_EARTH_ID,
        )
        for f in data["features"]
    ]


def load_geonames(path: Path) -> list[Place]:
    """Read a GeoNames country dump (tab separated). Keeps populated places (feature class P)."""
    places: list[Place] = []
    with path.open(encoding="utf-8", newline="") as handle:
        for row in csv.reader(handle, delimiter="\t", quoting=csv.QUOTE_NONE):
            if len(row) < 8 or row[6] != "P":
                continue
            places.append(
                Place(name=row[1], lat=float(row[4]), lon=float(row[5]), source_id=GEONAMES_ID)
            )
    return places


def load_geonames_list(path: Path) -> list[Place]:
    """Read ``ng_places_geonames.json``: a list of {name, lat, lon} derived from GeoNames."""
    data = json.loads(path.read_text(encoding="utf-8"))
    return [Place(p["name"], p["lat"], p["lon"], GEONAMES_LIST_ID) for p in data]


def nearest_place(places: list[Place], lat: float, lon: float, max_km: float) -> Nearest | None:
    best: Nearest | None = None
    for place in places:
        km = haversine_km(lat, lon, place.lat, place.lon)
        if km <= max_km and (best is None or km < best.km):
            best = Nearest(place, km)
    return best
