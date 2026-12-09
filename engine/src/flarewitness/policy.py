"""Publication policy: the conditions of the VIIRS Nightfire Academic Licence (26 January 2026).

This module is the single place where those rules live. Exporters call it; nothing else
decides what may be published. See CLAUDE.md (Amendments 2 and 3) and docs/DATA_SOURCES.md.
"""

from __future__ import annotations

from datetime import date
from typing import Final

LICENCE_NOTICE: Final = (
    "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the "
    "Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines."
)
LICENCE_NOTICE_SHORT: Final = "Source: VIIRS Nightfire, Colorado School of Mines."
# Shown instead of the licence notice while the data is synthetic. The licence notice may
# appear only on products that really use VNF data, so test output must never carry it.
SYNTHETIC_NOTICE: Final = "Synthetic test data. Not derived from satellite observations."


def notice_for(is_test: bool) -> str:
    return SYNTHETIC_NOTICE if is_test else LICENCE_NOTICE


# EOG's written reply of 9 December 2026 replaced the earlier "monthly only" reading of the licence:
# "Monthly aggregation is not allowed. Nightly data is okay to publish but in a non-downloadable
# format." So no monthly (or any other) aggregate of VNF values may be published, and nightly values
# may be shown only as images rendered on the server.
EOG_REPLY_DATE: Final = date(2026, 12, 9)
MONTHLY_AGGREGATION_ALLOWED: Final = False

# Keys that carry VNF-derived values. They may appear only in the private data tree that the web
# server reads, never in a file under the public data directory or in a packet's data files.
VNF_DERIVED_KEYS: Final = frozenset(
    {
        "nights",
        "night_states",
        "run_nights",
        "run_since",
        "detected",
        "nights_detected",
        "nights_observable_est",
        "rate",
        "rate_lo",
        "rate_hi",
        "satellite_flag",
        "corroborated_flag",
        "status",
        "months",
        "first_detected_month",
        "last_detected_month",
        "as_of",
        "as_of_month",
        "heat_estimate_mcm",
    }
)


def vnf_keys_in(data: object, path: str = "") -> list[str]:
    """Paths of every VNF-derived key found anywhere in ``data`` (parsed JSON)."""
    found: list[str] = []
    if isinstance(data, dict):
        for key, value in data.items():
            here = f"{path}.{key}" if path else str(key)
            if key in VNF_DERIVED_KEYS:
                found.append(here)
            found.extend(vnf_keys_in(value, here))
    elif isinstance(data, list):
        for i, value in enumerate(data):
            found.extend(vnf_keys_in(value, f"{path}[{i}]"))
    return found


# Rule 1: public volume output is off by default. Turning it on is a code change that needs review.
PUBLISH_VOLUME: Final = False

# Years for which EOG has already published its own flared-volume estimates at
# https://eogdata.mines.edu/products/vnf/global_gas_flare.html
# Add a year only after checking that page, and record the date checked in the comment.
# Last checked: not yet checked.
EOG_PUBLISHED_YEARS: Final[frozenset[int]] = frozenset()

# Discrepancy levels that depend on a volume estimate (they compare it with the operator figure).
VOLUME_BASED_LEVELS: Final = frozenset(
    {
        "consistent",
        "satellite_above_small",
        "satellite_above_moderate",
        "satellite_above_large",
        "satellite_below",
    }
)


def volume_publishable(
    year: int,
    *,
    as_of: date,
    enabled: bool = PUBLISH_VOLUME,
    published_years: frozenset[int] = EOG_PUBLISHED_YEARS,
) -> bool:
    """May a volume (or CO2) estimate for ``year`` be published, on ``as_of``?

    Rule 1: not for the current or previous year, unless EOG has published that year.
    Volume output must also be switched on, which it is not by default.
    """
    if not enabled:
        return False
    return year <= as_of.year - 2 or year in published_years
