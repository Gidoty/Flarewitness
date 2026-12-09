from __future__ import annotations

from datetime import date, timedelta

from flarewitness.model.coverage import Status
from flarewitness.model.nightly import assess, timeline
from flarewitness.model.witness import WitnessCounts
from flarewitness.params import Parameters

P = Parameters()
END = date(2025, 6, 30)


def _history(pattern: list[Status]) -> dict[date, Status]:
    """``pattern`` is oldest to newest and ends on END."""
    return {END - timedelta(days=len(pattern) - 1 - i): st for i, st in enumerate(pattern)}


def _burning(n: int) -> list[Status]:
    return ["detected"] * n


def test_a_run_of_n_observable_misses_is_flagged() -> None:
    a = assess(_history(_burning(60) + ["quiet"] * 7), None, END, P)
    assert (a.status, a.run_nights) == ("drop", 7)
    assert a.run_since == END - timedelta(days=6)


def test_one_night_fewer_than_n_is_not_flagged() -> None:
    assert assess(_history(_burning(60) + ["quiet"] * 6), None, END, P).status == "normal"


def test_cloudy_nights_inside_a_run_do_not_break_it_or_count() -> None:
    pattern: list[Status] = _burning(60) + ["quiet"] * 3 + ["unobserved"] * 9 + ["quiet"] * 4
    a = assess(_history(pattern), None, END, P)
    assert (a.status, a.run_nights) == ("drop", 7)


def test_cloud_alone_never_flags() -> None:
    assert assess(_history(_burning(60) + ["unobserved"] * 20), None, END, P).status == "none"


def test_a_detection_ends_the_run() -> None:
    pattern: list[Status] = _burning(60) + ["quiet"] * 10 + ["detected"]
    a = assess(_history(pattern), None, END, P)
    assert (a.status, a.run_nights) == ("normal", 0)


def test_site_that_rarely_burned_is_not_flagged_when_quiet() -> None:
    cycle: list[Status] = ["detected", "quiet", "quiet"]
    pattern: list[Status] = cycle * 20 + ["quiet"] * 8
    assert assess(_history(pattern), None, END, P).status == "normal"


def test_short_record_is_not_enough_data() -> None:
    assert assess(_history(_burning(10) + ["quiet"] * 8), None, END, P).status == "none"


def test_two_unlit_reports_during_the_run_corroborate() -> None:
    since = END - timedelta(days=6)
    reports = {
        since + timedelta(days=1): WitnessCounts(1, 1, 0, 0, 0),
        END: WitnessCounts(1, 1, 1, 0, 0),
    }
    a = assess(_history(_burning(60) + ["quiet"] * 7), reports, END, P)
    assert a.status == "corroborated"


def test_reports_before_the_run_or_one_report_do_not_corroborate() -> None:
    before = {END - timedelta(days=30): WitnessCounts(2, 2, 0, 0, 0)}
    assert assess(_history(_burning(60) + ["quiet"] * 7), before, END, P).status == "drop"
    one = {END: WitnessCounts(1, 1, 0, 0, 0)}
    assert assess(_history(_burning(60) + ["quiet"] * 7), one, END, P).status == "drop"


def test_timeline_covers_every_calendar_night_and_marks_missing_files() -> None:
    status = _history(_burning(40))
    line = timeline(status, END, P)
    assert len(line) == P.timeline_nights == 91
    assert line[-1] == (END, "detected")
    assert line[0][1] == "not_observable"  # no file that night
