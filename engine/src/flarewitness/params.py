"""Model parameters. Every number that shapes a published result lives here.

The SHA-256 of these values goes into each published manifest, so a result can always be tied to
the exact settings that produced it. Changing a value is a model change: bump MODEL_VERSION.
"""

from __future__ import annotations

import hashlib
import json
from dataclasses import asdict, dataclass


@dataclass(frozen=True, slots=True)
class Parameters:
    # Site catalogue
    min_flare_temp_k: float = 1400.0  # applied only when the source gives a temperature
    site_min_detection_nights: int = 12  # nights with a detection, over the whole record
    boundary_tolerance_deg: float = 0.03  # about 3 km: Natural Earth coasts are generalised
    # Observable nights (the cloud and coverage proxy)
    neighbour_radius_km: float = 50.0
    neighbour_min_sites: int = 3
    neighbour_detect_share: float = 0.4
    # Place names
    place_max_km: float = 25.0  # a place name is used only if a gazetteer place is this close
    # Runs of nights (the only basis for flags). Nothing is averaged over a month.
    run_min_nights: int = 7  # N: not detected on this many consecutive observable nights
    baseline_nights: int = 60  # calendar nights before the run that show the site's usual pattern
    baseline_min_observable: int = 20  # observable nights needed in that window to judge a run
    baseline_min_detect_share: float = 0.7  # "usually burning": detected on this share of them
    stale_nights: int = 14  # the latest observable night must be this recent
    timeline_nights: int = 91  # nights drawn in the timeline: 13 weeks ending on the latest night
    # Witness rules (counts come from the database, not from this package)
    corroboration_min_unlit_reports: int = 2
    public_min_cell: int = 3

    def sha256(self) -> str:
        blob = json.dumps(asdict(self), sort_keys=True).encode()
        return hashlib.sha256(blob).hexdigest()
