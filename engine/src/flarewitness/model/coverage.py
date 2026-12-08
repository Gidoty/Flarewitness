"""Observable nights: the cloud and coverage proxy.

A detections-only file cannot say whether a quiet night was clear or cloudy. We estimate it from
the other catalogued sites. For a site on a night with a data file:

* detected: the site was seen. The night is observable.
* quiet: not detected, but at least ``neighbour_detect_share`` of its neighbours (sites within
  ``neighbour_radius_km``, or all other sites if it has fewer than ``neighbour_min_sites``) were
  seen. The sky was probably clear, so the site really did not show heat.
* unobserved: not detected and too few neighbours were seen. Probably cloud or no coverage.
  The night is left out of the denominator.

This is a model, not a measurement. METHOD.md states it as an assumption.
"""

from __future__ import annotations

import math
from collections.abc import Collection, Mapping, Sequence
from datetime import date
from typing import Literal

from flarewitness.params import Parameters
from flarewitness.sites.catalogue import CatalogueSite

Status = Literal["detected", "quiet", "unobserved"]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi, dlam = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlam / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(a))


def neighbours(sites: Sequence[CatalogueSite], params: Parameters) -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    for s in sites:
        others = [o for o in sites if o.site_id != s.site_id]
        near = [
            o.site_id
            for o in others
            if haversine_km(s.lat, s.lon, o.lat, o.lon) <= params.neighbour_radius_km
        ]
        result[s.site_id] = (
            near if len(near) >= params.neighbour_min_sites else [o.site_id for o in others]
        )
    return result


def night_status(
    sites: Sequence[CatalogueSite],
    nights: Collection[date],
    detected: Mapping[date, set[str]],
    params: Parameters,
) -> dict[str, dict[date, Status]]:
    near = neighbours(sites, params)
    status: dict[str, dict[date, Status]] = {s.site_id: {} for s in sites}
    for night in sorted(nights):
        seen = detected.get(night, set())
        for s in sites:
            if s.site_id in seen:
                status[s.site_id][night] = "detected"
                continue
            neigh = near[s.site_id]
            share = sum(1 for n in neigh if n in seen) / len(neigh) if neigh else 0.0
            status[s.site_id][night] = (
                "quiet" if neigh and share >= params.neighbour_detect_share else "unobserved"
            )
    return status
