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
    # Monthly rate and baseline
    min_file_nights_per_month: int = 20  # months with fewer nights of data are not published
    min_observable_nights: int = 8
    baseline_months: int = 12
    baseline_min_observable_nights: int = 60
    ci_z: float = 1.96  # 95% Wilson interval
    # Witness rules (counts come from the database, not from this package)
    corroboration_min_unlit_reports: int = 2
    public_min_cell: int = 3

    def sha256(self) -> str:
        blob = json.dumps(asdict(self), sort_keys=True).encode()
        return hashlib.sha256(blob).hexdigest()
