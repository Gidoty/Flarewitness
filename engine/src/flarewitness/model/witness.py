"""Witness report counts and the rules that use them.

Counts come from the database through the server-side publish job, never from the browser.
Test reports are excluded before counting.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from flarewitness.contract import WitnessSummary
from flarewitness.params import Parameters


@dataclass(frozen=True, slots=True)
class WitnessCounts:
    reports: int
    unlit: int
    smell: int
    black_smoke: int
    loud: int


def public_summary(
    counts: WitnessCounts | None, params: Parameters
) -> WitnessSummary | Literal["fewer_than_3"]:
    """Public view: a cell with fewer than ``public_min_cell`` reports is never shown."""
    if counts is None or counts.reports < params.public_min_cell:
        return "fewer_than_3"
    return WitnessSummary(
        reports=counts.reports,
        unlit=counts.unlit,
        smell=counts.smell,
        black_smoke=counts.black_smoke,
        loud=counts.loud,
    )


def is_corroborated(satellite_flag: str, counts: WitnessCounts | None, params: Parameters) -> bool:
    """An unusual drop plus enough reports of an unlit flare. This rule uses the raw count
    internally, even when the public cell is hidden. Reports cannot yet be proven independent:
    the rate limit and cohort codes reduce, but do not remove, repeat submissions."""
    return (
        satellite_flag == "unusual_drop"
        and counts is not None
        and counts.unlit >= params.corroboration_min_unlit_reports
    )
