from __future__ import annotations

from pathlib import Path

from flarewitness.cli import REPO_ROOT
from flarewitness.gazetteer import Place, load_geonames, load_naturalearth, nearest_place

PLACES = [Place("Alpha", 4.80, 7.00, "t"), Place("Beta", 5.50, 6.30, "t")]


def test_nearest_place_within_limit() -> None:
    match = nearest_place(PLACES, 4.85, 7.02, 25.0)
    assert match is not None and match.place == PLACES[0] and match.km < 10


def test_no_name_when_nothing_is_close_enough() -> None:
    assert nearest_place(PLACES, 4.40, 6.60, 25.0) is None


def test_naturalearth_file_has_port_harcourt() -> None:
    places = load_naturalearth(
        REPO_ROOT / "data/reference/gazetteer/ne_populated_places_nigeria.geojson"
    )
    assert any(p.name == "Port Harcourt" for p in places)


def test_geonames_reader_keeps_populated_places_only(tmp_path: Path) -> None:
    row = "1\tUgborodo\tUgborodo\t\t5.55\t5.33\t{}\t{}\tNG\t\t\t\t\t\t0\t\t5\tAfrica/Lagos\t2020\n"
    path = tmp_path / "NG.txt"
    path.write_text(row.format("P", "PPL") + row.format("H", "STM"), encoding="utf-8")
    assert [p.name for p in load_geonames(path)] == ["Ugborodo"]


def test_geonames_list_names_villages() -> None:
    from flarewitness.gazetteer import load_geonames_list

    places = load_geonames_list(REPO_ROOT / "data/reference/gazetteer/ng_places_geonames.json")
    names = {p.name for p in places}
    assert {"Port Harcourt", "Yenagoa", "Bonny"} <= names
