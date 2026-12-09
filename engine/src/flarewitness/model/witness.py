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
