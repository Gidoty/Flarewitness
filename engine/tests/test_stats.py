from __future__ import annotations

import pytest

from flarewitness.model.stats import wilson


def test_wilson_known_value() -> None:
    rate, lo, hi = wilson(8, 10)
    assert rate == 0.8
    assert lo == pytest.approx(0.4902, abs=1e-3)
    assert hi == pytest.approx(0.9433, abs=1e-3)


def test_wilson_stays_inside_zero_one_at_the_edges() -> None:
    assert wilson(0, 20)[1] == 0.0
    assert wilson(20, 20)[2] == 1.0
    assert 0 < wilson(0, 20)[2] < 0.2


def test_wilson_with_no_trials_is_uninformative() -> None:
    assert wilson(0, 0) == (0.0, 0.0, 1.0)


def test_interval_narrows_with_more_trials() -> None:
    _, lo1, hi1 = wilson(9, 10)
    _, lo2, hi2 = wilson(90, 100)
    assert (hi2 - lo2) < (hi1 - lo1)
