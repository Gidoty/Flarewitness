from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Any, get_args

import pytest
from pydantic import ValidationError

from flarewitness import policy
from flarewitness.contract import Envelope, SiteSeriesFile
from flarewitness.policy import volume_publishable

TODAY = date(2026, 12, 8)


def test_notice_text_is_exact() -> None:
    assert policy.LICENCE_NOTICE == (
        "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the "
        "Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines."
    )
    assert policy.LICENCE_NOTICE_SHORT == "Source: VIIRS Nightfire, Colorado School of Mines."


def test_contract_fixes_the_same_notice() -> None:
    allowed = get_args(Envelope.model_fields["licence_notice"].annotation)
    assert allowed == (policy.LICENCE_NOTICE, policy.SYNTHETIC_NOTICE)


def test_notice_follows_data_mode() -> None:
    assert policy.notice_for(False) == policy.LICENCE_NOTICE
    assert policy.notice_for(True) == policy.SYNTHETIC_NOTICE
    assert (
        policy.SYNTHETIC_NOTICE == "Synthetic test data. Not derived from satellite observations."
    )


def test_volume_is_off_by_default() -> None:
    assert policy.PUBLISH_VOLUME is False
    assert not volume_publishable(2020, as_of=TODAY)


@pytest.mark.parametrize(
    ("year", "published", "expected"),
    [
        (2026, frozenset[int](), False),  # current year
        (2025, frozenset[int](), False),  # previous year
        (2024, frozenset[int](), True),  # older than the previous year
        (2025, frozenset({2025}), True),  # EOG has published it
        (2026, frozenset({2025}), False),
    ],
)
def test_volume_rule_when_enabled(year: int, published: frozenset[int], expected: bool) -> None:
    assert (
        volume_publishable(year, as_of=TODAY, enabled=True, published_years=published) is expected
    )


def _month(**over: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "month": "2026-11",
        "source_id": "eog_viirs_nightfire_ezcsv",
        "nights_detected": 10,
        "nights_observable_est": 20,
        "rate": 0.5,
        "rate_lo": 0.3,
        "rate_hi": 0.7,
        "baseline_rate": None,
        "baseline_lo": None,
        "baseline_hi": None,
        "heat_estimate_mcm": None,
        "operator_reported_mcm": None,
        "operator_source_id": None,
        "ratio": None,
        "discrepancy_level": "no_operator_figure",
        "satellite_flag": "none",
        "witness": "fewer_than_3",
        "corroborated_flag": False,
        "confidence": "medium",
        "caveats": [],
    }
    return base | over


def _series(*months: dict[str, Any]) -> SiteSeriesFile:
    return SiteSeriesFile.model_validate(
        {
            "schema_version": "1",
            "model_version": "t",
            "as_of_month": "2026-11",
            "generated_at": datetime(2026, 12, 8, tzinfo=UTC),
            "is_test_data": False,
            "licence_notice": policy.LICENCE_NOTICE,
            "site_id": "fw-demo",
            "months": list(months),
        }
    )


def test_detection_only_month_is_publishable() -> None:
    assert _series(_month()).months[0].discrepancy_level == "no_operator_figure"


def test_volume_in_current_year_is_rejected() -> None:
    with pytest.raises(ValidationError, match="not publishable"):
        _series(_month(heat_estimate_mcm={"lo": 1, "mid": 2, "hi": 3}))


def test_volume_based_discrepancy_in_previous_year_is_rejected() -> None:
    with pytest.raises(ValidationError, match="not publishable"):
        _series(_month(month="2025-06", discrepancy_level="satellite_above_small"))


def test_wrong_notice_is_rejected() -> None:
    with pytest.raises(ValidationError):
        SiteSeriesFile.model_validate(
            _series(_month()).model_dump() | {"licence_notice": "Data from EOG."}
        )


def test_no_field_finer_than_a_month() -> None:
    with pytest.raises(ValidationError):
        _series(_month(month="2026-11-03"))


def test_operator_figure_with_blocked_year_is_withheld_not_compared() -> None:
    from flarewitness.model.monthly import discrepancy_level

    assert discrepancy_level("2026-11", None, TODAY) == "no_operator_figure"
    assert discrepancy_level("2026-11", 12.0, TODAY) == "comparison_withheld"
    assert discrepancy_level("2025-06", 12.0, TODAY) == "comparison_withheld"
