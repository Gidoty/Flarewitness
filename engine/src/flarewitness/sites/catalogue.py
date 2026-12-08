"""Build the catalogue of flare sites from detections.

Detections jitter by a few hundred metres, so they are grouped on the 0.01 degree public grid.
Touching occupied cells form one site. A site must have detections on enough nights over the
whole record, a flare-like temperature (when the source gives one), and lie in Rivers or Bayelsa.
"""

from __future__ import annotations

import hashlib
import math
import statistics
from collections import deque
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date

from flarewitness.boundaries import Boundaries
from flarewitness.ingest.records import Detection
from flarewitness.params import Parameters
from flarewitness.region import SNAP_DEGREES, snap

Cell = tuple[int, int]


@dataclass(frozen=True, slots=True)
class CatalogueSite:
    site_id: str
    lat: float
    lon: float
    state: str
    first_night: date
    last_night: date
    detection_nights: int


def cell_of(lat: float, lon: float) -> Cell:
    return (math.floor(lat / SNAP_DEGREES), math.floor(lon / SNAP_DEGREES))


def is_flare_like(d: Detection, params: Parameters) -> bool:
    return d.temp_k is None or d.temp_k >= params.min_flare_temp_k


def make_site_id(lat: float, lon: float, taken: set[str]) -> str:
    digest = hashlib.sha256(f"{lat:.2f},{lon:.2f}".encode()).hexdigest()
    for length in range(8, 33):
        candidate = f"fw{digest[:length]}"
        if candidate not in taken:
            return candidate
    raise RuntimeError("could not make a unique site id")  # pragma: no cover


def _components(occupied: set[Cell]) -> list[list[Cell]]:
    seen: set[Cell] = set()
    groups: list[list[Cell]] = []
    for start in sorted(occupied):
        if start in seen:
            continue
        queue = deque([start])
        seen.add(start)
        group: list[Cell] = []
        while queue:
            cell = queue.popleft()
            group.append(cell)
            for di in (-1, 0, 1):
                for dj in (-1, 0, 1):
                    nxt = (cell[0] + di, cell[1] + dj)
                    if nxt in occupied and nxt not in seen:
                        seen.add(nxt)
                        queue.append(nxt)
        groups.append(sorted(group))
    return groups


def build_catalogue(
    detections_by_night: Mapping[date, Sequence[Detection]],
    boundaries: Boundaries,
    params: Parameters,
) -> tuple[list[CatalogueSite], dict[Cell, str]]:
    """Return the sites and a map from grid cell to site id."""
    cell_nights: dict[Cell, set[date]] = {}
    cell_points: dict[Cell, list[tuple[float, float]]] = {}
    for night, detections in detections_by_night.items():
        for d in detections:
            if not is_flare_like(d, params):
                continue
            cell = cell_of(d.lat, d.lon)
            cell_nights.setdefault(cell, set()).add(night)
            cell_points.setdefault(cell, []).append((d.lat, d.lon))

    candidates: list[tuple[float, float, str, set[date], list[Cell]]] = []
    for group in _components(set(cell_nights)):
        nights = set().union(*(cell_nights[c] for c in group))
        if len(nights) < params.site_min_detection_nights:
            continue
        points = [p for c in group for p in cell_points[c]]
        lat = snap(statistics.median(p[0] for p in points))
        lon = snap(statistics.median(p[1] for p in points))
        state = boundaries.state_of(lat, lon)
        if state is None:
            continue
        candidates.append((lat, lon, state, nights, group))

    sites: list[CatalogueSite] = []
    cell_to_site: dict[Cell, str] = {}
    taken: set[str] = set()
    for lat, lon, state, nights, group in sorted(candidates, key=lambda c: (c[0], c[1])):
        site_id = make_site_id(lat, lon, taken)
        taken.add(site_id)
        sites.append(CatalogueSite(site_id, lat, lon, state, min(nights), max(nights), len(nights)))
        for cell in group:
            cell_to_site[cell] = site_id
    return sites, cell_to_site


def detected_sites_by_night(
    detections_by_night: Mapping[date, Sequence[Detection]],
    cell_to_site: Mapping[Cell, str],
    params: Parameters,
) -> dict[date, set[str]]:
    """For each night, the set of catalogued sites with at least one flare-like detection."""
    result: dict[date, set[str]] = {}
    for night, detections in detections_by_night.items():
        found = {
            cell_to_site[cell]
            for d in detections
            if is_flare_like(d, params) and (cell := cell_of(d.lat, d.lon)) in cell_to_site
        }
        result[night] = found
    return result
