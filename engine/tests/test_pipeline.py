from __future__ import annotations

import json
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import pytest

from flarewitness.cli import BOUNDARIES
from flarewitness.contract import SiteNightsFile, SitesFile, StatusFile
from flarewitness.model.witness import WitnessCounts
from flarewitness.pipeline import PipelineError, run
from flarewitness.policy import SYNTHETIC_NOTICE, vnf_keys_in
from flarewitness.publish.export import ExportError
from flarewitness.synthetic import generate_synthetic_ezcsv

FIXED = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)
LAST = date(2025, 6, 29)  # 180 nights from 2025-01-01


def _run(raw: Path, out: Path, **kw: object) -> object:
    return run(raw, out, BOUNDARIES, is_test=True, generated_at=FIXED, **kw)  # type: ignore[arg-type]


def _status(out: Path) -> StatusFile:
    return StatusFile.model_validate_json((out.parent / "private" / "status.json").read_text())


def test_pipeline_writes_public_catalogue_and_private_nights(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    summary = _run(raw_dir, out)
    assert summary.sites == 12  # type: ignore[attr-defined]
    sites = SitesFile.model_validate_json((out / "sites.json").read_text())
    assert sites.is_test_data and sites.licence_notice == SYNTHETIC_NOTICE
    private = out.parent / "private"
    for s in sites.sites:
        f = SiteNightsFile.model_validate_json(
            (private / "sites" / f"{s.site_id}.json").read_text()
        )
        assert f.as_of == LAST and len(f.nights) == 91
        assert [n.night for n in f.nights] == sorted(n.night for n in f.nights)
        assert f.visibility == "server_only"


def test_public_tree_has_no_vnf_derived_keys_and_no_monthly_files(
    raw_dir: Path, tmp_path: Path
) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    assert not (out / "sites").exists()
    for path in out.rglob("*.json"):
        assert vnf_keys_in(json.loads(path.read_text())) == [], path.name
    text = (out / "sites.json").read_text()
    assert "first_detected_month" not in text and "as_of" not in text


def test_quiet_site_is_flagged_by_a_run_and_steady_sites_are_not(
    raw_dir: Path, tmp_path: Path
) -> None:
    out = tmp_path / "demo" / "published"
    summary = _run(raw_dir, out)
    flagged = [e for e in _status(out).sites if e.status == "drop"]
    assert summary.unusual_drop == len(flagged) == 1  # type: ignore[attr-defined]
    assert flagged[0].run_nights >= 7 and flagged[0].run_since is not None
    assert all(e.run_nights < 7 for e in _status(out).sites if e.status == "normal")


def test_cloudy_nights_are_not_counted_as_misses(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    steady = next(e.site_id for e in _status(out).sites if e.status == "normal")
    f = SiteNightsFile.model_validate_json(
        (out.parent / "private" / "sites" / f"{steady}.json").read_text()
    )
    states = [n.state for n in f.nights]
    # About 30% of nights are cloudy. They must show as not observable, not as misses.
    assert states.count("not_observable") > states.count("not_detected")


def test_run_is_reproducible(raw_dir: Path, tmp_path: Path) -> None:
    a, b = tmp_path / "demo" / "a" / "published", tmp_path / "demo" / "b" / "published"
    _run(raw_dir, a)
    _run(raw_dir, b)
    for root in ("published", "private"):
        for p in (a.parent / root).rglob("*.*"):
            assert p.read_bytes() == (b.parent / root / p.relative_to(a.parent / root)).read_bytes()


def test_manifest_records_inputs_and_parameters(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    manifest = json.loads((out / "manifest.json").read_text())
    assert len(manifest["input_files"]) == 180
    assert len(manifest["parameters_sha256"]) == 64


def test_witness_reports_corroborate_the_run(raw_dir: Path, tmp_path: Path) -> None:
    probe = tmp_path / "demo" / "probe" / "published"
    _run(raw_dir, probe)
    quiet = next(e.site_id for e in _status(probe).sites if e.status == "drop")
    reports = {
        LAST - timedelta(days=3): WitnessCounts(1, 1, 1, 0, 0),
        LAST - timedelta(days=2): WitnessCounts(1, 1, 0, 0, 0),
        LAST - timedelta(days=1): WitnessCounts(1, 0, 0, 0, 1),
    }
    out = tmp_path / "demo" / "run2" / "published"
    summary = _run(raw_dir, out, witness={quiet: reports})
    assert summary.corroborated == 1  # type: ignore[attr-defined]
    f = SiteNightsFile.model_validate_json(
        (out.parent / "private" / "sites" / f"{quiet}.json").read_text()
    )
    assert f.status == "corroborated" and len(f.witness) == 3


def test_a_lone_witness_report_is_never_shown(raw_dir: Path, tmp_path: Path) -> None:
    probe = tmp_path / "demo" / "probe" / "published"
    _run(raw_dir, probe)
    site = _status(probe).sites[0].site_id
    out = tmp_path / "demo" / "run2" / "published"
    _run(raw_dir, out, witness={site: {LAST: WitnessCounts(2, 2, 0, 0, 0)}})
    f = SiteNightsFile.model_validate_json(
        (out.parent / "private" / "sites" / f"{site}.json").read_text()
    )
    assert f.witness == []  # 2 reports in the window is under the cell of 3


def test_test_data_cannot_go_to_a_published_directory(raw_dir: Path, tmp_path: Path) -> None:
    with pytest.raises(ExportError, match="published"):
        _run(raw_dir, tmp_path / "published")


def test_private_tree_cannot_sit_inside_the_public_one(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    with pytest.raises(ExportError, match="separate"):
        _run(raw_dir, out, private_dir=out / "private")


def test_empty_input_gives_a_clear_error(tmp_path: Path) -> None:
    (tmp_path / "raw").mkdir()
    with pytest.raises(PipelineError, match="no .csv"):
        run(tmp_path / "raw", tmp_path / "demo" / "out", BOUNDARIES, is_test=True)


def test_a_new_site_without_history_is_not_enough_data(
    tmp_path: Path, points: list[tuple[float, float]]
) -> None:
    raw = tmp_path / "raw"
    generate_synthetic_ezcsv(
        raw, nights=180, late_sites=(8,), late_site_nights=24, site_points=points
    )
    run(raw, tmp_path / "demo" / "published", BOUNDARIES, is_test=True)
    statuses = [
        e.status
        for e in StatusFile.model_validate_json(
            (tmp_path / "demo" / "private" / "status.json").read_text()
        ).sites
    ]
    assert statuses.count("none") == 1
