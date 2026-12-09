from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Any, get_args

import pytest
from pydantic import ValidationError

from flarewitness import policy
from flarewitness.contract import Envelope, SiteNightsFile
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


def _nights_file(**over: Any) -> SiteNightsFile:
    base: dict[str, Any] = {
        "schema_version": "2",
        "model_version": "t",
        "generated_at": datetime(2026, 12, 8, tzinfo=UTC),
        "is_test_data": False,
        "licence_notice": policy.LICENCE_NOTICE,
        "as_of": "2026-11-30",
        "site_id": "fw-demo",
        "status": "normal",
        "run_nights": 0,
        "run_since": None,
        "window_start": "2026-11-30",
        "nights": [{"night": "2026-11-30", "state": "detected"}],
        "witness": [],
        "operator_reported_mcm": None,
        "operator_source_id": None,
        "discrepancy_level": "no_operator_figure",
    }
    return SiteNightsFile.model_validate(base | over)


def test_detection_only_file_is_publishable() -> None:
    assert _nights_file().discrepancy_level == "no_operator_figure"


def test_volume_based_discrepancy_in_a_blocked_year_is_rejected() -> None:
    with pytest.raises(ValidationError, match="not publishable"):
        _nights_file(discrepancy_level="satellite_above_small")


def test_wrong_notice_is_rejected() -> None:
    with pytest.raises(ValidationError):
        _nights_file(licence_notice="Data from EOG.")


def test_files_are_marked_server_only() -> None:
    assert _nights_file().visibility == "server_only"
    with pytest.raises(ValidationError):
        _nights_file(visibility="public")


def test_operator_figure_with_blocked_year_is_withheld_not_compared() -> None:
    from flarewitness.model.discrepancy import discrepancy_level

    assert discrepancy_level(2026, None, TODAY) == "no_operator_figure"
    assert discrepancy_level(2026, 12.0, TODAY) == "comparison_withheld"
    assert discrepancy_level(2025, 12.0, TODAY) == "comparison_withheld"


def test_monthly_aggregation_is_not_allowed_and_keys_are_detected() -> None:
    assert policy.MONTHLY_AGGREGATION_ALLOWED is False
    assert date(2026, 12, 9) == policy.EOG_REPLY_DATE
    assert policy.vnf_keys_in({"sites": [{"site_id": "x", "lat": 1.0}]}) == []
    assert policy.vnf_keys_in({"a": [{"months": []}], "rate": 1}) == ["a[0].months", "rate"]
