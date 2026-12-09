"""Nightly states and run-based flags.

Nothing here averages or counts nights into a month, a rate or a share that is published. Each
night stands alone, and a flag rests on a run of consecutive observable nights.

States of one site on one night:

* ``detected``: the site was seen.
* ``not_detected``: not seen on a night that was observable (the sky was probably clear, judged from
  the other sites, see ``model/coverage.py``).
* ``not_observable``: cloud or no pass, or no data file that night. Says nothing about the flare.

A run is the latest unbroken string of ``not_detected`` nights, ignoring ``not_observable`` nights
in between: three clear misses, a cloudy week, then four more clear misses make a run of 7.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Literal

from flarewitness.model.coverage import Status
from flarewitness.model.witness import WitnessCounts
from flarewitness.params import Parameters

NightState = Literal["detected", "not_detected", "not_observable"]
SiteStatus = Literal["normal", "drop", "corroborated", "none"]

_STATE: dict[Status, NightState] = {
    "detected": "detected",
    "quiet": "not_detected",
    "unobserved": "not_observable",
}


@dataclass(frozen=True, slots=True)
class Assessment:
    status: SiteStatus
    run_nights: int  # consecutive observable nights not detected, up to the latest night
    run_since: date | None  # first night of that run


def timeline(
    status: Mapping[date, Status], as_of: date, params: Parameters
) -> list[tuple[date, NightState]]:
    """One entry per calendar night of the window. A night with no file is not observable."""
    days = [as_of - timedelta(days=i) for i in range(params.timeline_nights - 1, -1, -1)]
    return [(d, _STATE[status[d]] if d in status else "not_observable") for d in days]


def _run(states: list[tuple[date, NightState]]) -> tuple[int, date | None]:
    count, since = 0, None
    for day, state in reversed(states):
        if state == "not_observable":
            continue
        if state == "detected":
            break
        count += 1
        since = day
    return count, since


def assess(
    status: Mapping[date, Status],
    witness: Mapping[date, WitnessCounts] | None,
    as_of: date,
    params: Parameters,
) -> Assessment:
    """Status as of the latest night, from runs of nights only.

    "Not enough data" when the site's own recent past does not allow a judgement: too few
    observable nights before the run, or no observable night lately.
    """
    history = [(d, _STATE[st]) for d, st in sorted(status.items()) if d <= as_of]
    run, since = _run(history)
    observable_dates = [d for d, s in history if s != "not_observable"]
    if not observable_dates or (as_of - observable_dates[-1]).days > params.stale_nights:
        return Assessment("none", 0, None)

    # The site's usual pattern is read from the nights before the run (or before the latest night).
    edge = since if since is not None else observable_dates[-1] + timedelta(days=1)
    start = edge - timedelta(days=params.baseline_nights)
    base = [s for d, s in history if start <= d < edge and s != "not_observable"]
    if len(base) < params.baseline_min_observable:
        return Assessment("none", run, since)
    usually_burning = base.count("detected") / len(base) >= params.baseline_min_detect_share
    if run >= params.run_min_nights and usually_burning:
        unlit = sum(
            w.unlit for d, w in (witness or {}).items() if since is not None and since <= d <= as_of
        )
        if unlit >= params.corroboration_min_unlit_reports:
            return Assessment("corroborated", run, since)
        return Assessment("drop", run, since)
    return Assessment("normal", run if run else 0, since)
