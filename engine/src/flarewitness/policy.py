"""Publication policy: the conditions of the VIIRS Nightfire Academic Licence (26 January 2026).

This module is the single place where those rules live. Exporters call it; nothing else
decides what may be published. See CLAUDE.md (Amendment 2) and docs/DATA_SOURCES.md.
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


# Rule 2: nothing finer than a month is ever published.
PUBLISHED_RESOLUTION: Final = "month"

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
