from __future__ import annotations

from datetime import UTC, date, datetime
from pathlib import Path

from flarewitness.boundaries import Boundaries
from flarewitness.ingest.ezcsv import iter_ezcsv_dir
from flarewitness.ingest.records import Detection
from flarewitness.params import Parameters
from flarewitness.sites.catalogue import build_catalogue, cell_of, detected_sites_by_night

P = Parameters()


def _read(raw_dir: Path) -> dict[date, list[Detection]]:
    out: dict[date, list[Detection]] = {}
    for rows, report in iter_ezcsv_dir(raw_dir):
        assert report.night is not None
        out.setdefault(report.night, []).extend(rows)
    return out


def test_finds_the_twelve_synthetic_sites(raw_dir: Path, boundaries: Boundaries) -> None:
    sites, cell_to_site = build_catalogue(_read(raw_dir), boundaries, P)
    assert len(sites) == 12
    assert {s.state for s in sites} <= {"Rivers", "Bayelsa"}
    assert len({s.site_id for s in sites}) == 12
    assert all(s.site_id.startswith("fw") for s in sites)
    assert set(cell_to_site.values()) == {s.site_id for s in sites}


def test_centroids_are_snapped_to_the_public_grid(raw_dir: Path, boundaries: Boundaries) -> None:
    sites, _ = build_catalogue(_read(raw_dir), boundaries, P)
    for s in sites:
        assert round(s.lat, 2) == s.lat and round(s.lon, 2) == s.lon


def test_catalogue_is_deterministic(raw_dir: Path, boundaries: Boundaries) -> None:
    a, _ = build_catalogue(_read(raw_dir), boundaries, P)
    b, _ = build_catalogue(_read(raw_dir), boundaries, P)
    assert a == b


def test_cool_detections_are_not_flares(boundaries: Boundaries) -> None:
    lat, lon = 5.0, 6.3
    cool = [
        Detection(
            datetime(2025, 1, d, 0, 40, tzinfo=UTC),
            lat,
            lon,
            "eog_viirs_nightfire_ezcsv",
            temp_k=900.0,
        )
        for d in range(1, 29)
    ]
    sites, _ = build_catalogue({date(2025, 1, 1): cool}, boundaries, P)
    assert sites == []


def test_too_few_nights_is_not_a_site(boundaries: Boundaries) -> None:
    hot = [
        Detection(
            datetime(2025, 1, d, 0, 40, tzinfo=UTC),
            5.0,
            6.3,
            "eog_viirs_nightfire_ezcsv",
            temp_k=1700.0,
        )
        for d in range(1, 6)
    ]
    by_night = {d.detected_at.date(): [d] for d in hot}
    sites, _ = build_catalogue(by_night, boundaries, P)
    assert sites == []


def test_a_site_outside_both_states_is_dropped(boundaries: Boundaries) -> None:
    # Near Lagos: inside the pre-filter box of nothing, and far from both states.
    far = [
        Detection(
            datetime(2025, 1, d, 0, 40, tzinfo=UTC),
            6.5,
            3.4,
            "eog_viirs_nightfire_ezcsv",
            temp_k=1700.0,
        )
        for d in range(1, 29)
    ]
    by_night = {d.detected_at.date(): [d] for d in far}
    assert boundaries.state_of(6.5, 3.4) is None
    assert build_catalogue(by_night, boundaries, P)[0] == []


def test_detected_sites_by_night_matches_cells(raw_dir: Path, boundaries: Boundaries) -> None:
    by_night = _read(raw_dir)
    sites, cell_to_site = build_catalogue(by_night, boundaries, P)
    detected = detected_sites_by_night(by_night, cell_to_site, P)
    assert set(detected) == set(by_night)
    assert all(ids <= {s.site_id for s in sites} for ids in detected.values())
    assert cell_of(5.0, 6.3) == (500, 630)
