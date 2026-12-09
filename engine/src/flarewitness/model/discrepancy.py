"""Discrepancy level between a satellite volume estimate and an operator figure.

No volume is computed or published for blocked years (VNF licence rule 1), so the level is either
"no operator figure", "comparison withheld", or "insufficient data".
"""

from __future__ import annotations

from datetime import date

from flarewitness import policy
from flarewitness.contract import DiscrepancyLevel


def discrepancy_level(
    year: int, operator_reported_mcm: float | None, as_of: date
) -> DiscrepancyLevel:
    if operator_reported_mcm is None:
        return "no_operator_figure"
    if not policy.volume_publishable(year, as_of=as_of):
        return "comparison_withheld"
    return "insufficient_data"
