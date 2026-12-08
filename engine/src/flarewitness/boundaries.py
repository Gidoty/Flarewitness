"""State boundaries: which of Rivers or Bayelsa a site is in."""

from __future__ import annotations

import json
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.geometry.base import BaseGeometry
from shapely.prepared import prep


class Boundaries:
    def __init__(self, geoms: dict[str, BaseGeometry], tolerance_deg: float = 0.03) -> None:
        self._geoms = dict(sorted(geoms.items()))
        self._prepared = {name: prep(g) for name, g in self._geoms.items()}
        self._tolerance = tolerance_deg

    @classmethod
    def load(cls, path: Path, tolerance_deg: float = 0.03) -> Boundaries:
        data = json.loads(path.read_text(encoding="utf-8"))
        geoms = {f["properties"]["name"]: shape(f["geometry"]) for f in data["features"]}
        return cls(geoms, tolerance_deg)

    @property
    def names(self) -> list[str]:
        return list(self._geoms)

    def geometry(self, name: str) -> BaseGeometry:
        return self._geoms[name]

    def state_of(self, lat: float, lon: float) -> str | None:
        """State containing the point, or the nearest state within the tolerance, else None."""
        point = Point(lon, lat)
        for name, prepared in self._prepared.items():
            if prepared.contains(point):
                return name
        nearest = min(self._geoms.items(), key=lambda item: item[1].distance(point))
        return nearest[0] if nearest[1].distance(point) <= self._tolerance else None
