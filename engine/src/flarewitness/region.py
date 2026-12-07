"""Study region.

BBOX is a coarse pre-filter used while reading large satellite files. It is wider than
Rivers and Bayelsa States on purpose. The exact boundary filter is applied later, when the
site catalogue is built from a public boundary dataset.
"""

from __future__ import annotations

from typing import NamedTuple


class BBox(NamedTuple):
    min_lat: float
    max_lat: float
    min_lon: float
    max_lon: float

    def contains(self, lat: float, lon: float) -> bool:
        return self.min_lat <= lat <= self.max_lat and self.min_lon <= lon <= self.max_lon


REGION_BBOX = BBox(min_lat=4.1, max_lat=5.8, min_lon=4.9, max_lon=7.7)

# Site centroids are snapped to this grid (about 1.1 km at the equator).
SNAP_DEGREES = 0.01


def snap(value: float, step: float = SNAP_DEGREES) -> float:
    """Snap a coordinate to the public grid, returned with fixed decimal precision."""
    return round(round(value / step) * step, 2)
