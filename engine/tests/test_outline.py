from __future__ import annotations

from flarewitness.cli import REPO_ROOT
from flarewitness.outline import VIEW_WIDTH, build_outline

BOUNDARIES = REPO_ROOT / "data" / "reference" / "boundaries" / "rivers_bayelsa.geojson"


def test_outline_has_both_states_and_a_sane_shape() -> None:
    outline = build_outline(BOUNDARIES)
    assert [s["name"] for s in outline["states"]] == ["Bayelsa", "Rivers"]
    assert outline["width"] == VIEW_WIDTH
    assert 100 < outline["height"] < 600  # roughly a landscape or square drawing, not a sliver
    for state in outline["states"]:
        assert state["d"].startswith("M") and state["d"].endswith("Z")
        assert 0 < state["label"]["x"] < VIEW_WIDTH
        assert 0 < state["label"]["y"] < outline["height"]


def test_outline_is_light() -> None:
    outline = build_outline(BOUNDARIES)
    assert sum(len(s["d"]) for s in outline["states"]) < 20_000
