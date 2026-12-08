from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from flarewitness.cli import BOUNDARIES
from flarewitness.contract import SiteSeriesFile, SitesFile
from flarewitness.model.witness import WitnessCounts
from flarewitness.pipeline import PipelineError, run
from flarewitness.policy import SYNTHETIC_NOTICE
from flarewitness.synthetic import generate_synthetic_ezcsv

FIXED = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)


def _run(raw: Path, out: Path, **kw: object) -> object:
    return run(raw, out, BOUNDARIES, is_test=True, generated_at=FIXED, **kw)  # type: ignore[arg-type]


def test_pipeline_writes_valid_monthly_files(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    summary = _run(raw_dir, out)
    assert summary.sites == 12  # type: ignore[attr-defined]
    sites = SitesFile.model_validate_json((out / "sites.json").read_text())
    assert sites.is_test_data and sites.licence_notice == SYNTHETIC_NOTICE
    assert sites.as_of_month == "2025-06"
    for s in sites.sites:
        series = SiteSeriesFile.model_validate_json(
            (out / "sites" / f"{s.site_id}.json").read_text()
        )
        assert [m.month for m in series.months] == [f"2025-0{i}" for i in range(1, 7)]
        assert all(m.heat_estimate_mcm is None and m.ratio is None for m in series.months)
        assert all(m.discrepancy_level == "no_operator_figure" for m in series.months)


def test_outputs_contain_nothing_finer_than_a_month(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    text = "".join(p.read_text() for p in out.rglob("*.json"))
    assert "2025-01-01" not in text and "T00:" not in text.replace("generated_at", "")
    for name in ("Temp_BB", "Lat_GMTCO", "Date_Mscan"):
        assert name not in text


def test_quiet_site_is_flagged_and_steady_sites_are_not(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    summary = _run(raw_dir, out)
    flagged = [
        (p.stem, m.month)
        for p in (out / "sites").glob("*.json")
        for m in SiteSeriesFile.model_validate_json(p.read_text()).months
        if m.satellite_flag == "unusual_drop"
    ]
    assert summary.unusual_drop == len(flagged) == 1  # type: ignore[attr-defined]
    assert flagged[0][1] == "2025-06"


def test_cloudy_nights_do_not_lower_the_rate(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    jan = [
        SiteSeriesFile.model_validate_json(p.read_text()).months[0]
        for p in (out / "sites").glob("*.json")
    ]
    # 30% of nights are cloudy and carry no detections. Counting them as misses would give a mean
    # rate near 0.65. With the coverage proxy it is near the true 0.92. Single sites vary by chance.
    mean = sum(m.rate for m in jan) / len(jan)
    assert mean > 0.85
    assert all(m.nights_observable_est < 28 for m in jan)


def test_run_is_reproducible(raw_dir: Path, tmp_path: Path) -> None:
    a, b = tmp_path / "demo" / "a", tmp_path / "demo" / "b"
    _run(raw_dir, a)
    _run(raw_dir, b)
    for p in a.rglob("*.json"):
        assert p.read_bytes() == (b / p.relative_to(a)).read_bytes()


def test_manifest_records_inputs_and_parameters(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _run(raw_dir, out)
    manifest = json.loads((out / "manifest.json").read_text())
    assert len(manifest["input_files"]) == 180
    assert len(manifest["parameters_sha256"]) == 64


def test_witness_reports_corroborate_the_drop(raw_dir: Path, tmp_path: Path) -> None:
    probe = tmp_path / "demo" / "probe"
    _run(raw_dir, probe)
    quiet = next(
        p.stem
        for p in (probe / "sites").glob("*.json")
        if any(
            m.satellite_flag == "unusual_drop"
            for m in SiteSeriesFile.model_validate_json(p.read_text()).months
        )
    )
    out = tmp_path / "demo" / "published"
    summary = _run(raw_dir, out, witness={quiet: {"2025-06": WitnessCounts(2, 2, 1, 0, 0)}})
    assert summary.corroborated == 1  # type: ignore[attr-defined]
    june = SiteSeriesFile.model_validate_json((out / "sites" / f"{quiet}.json").read_text()).months[
        -1
    ]
    assert june.corroborated_flag is True
    assert june.witness == "fewer_than_3"  # two reports are used internally but never shown


def test_test_data_cannot_go_to_a_published_directory(raw_dir: Path, tmp_path: Path) -> None:
    from flarewitness.publish.export import ExportError

    with pytest.raises(ExportError, match="published"):
        _run(raw_dir, tmp_path / "published")


def test_empty_input_gives_a_clear_error(tmp_path: Path) -> None:
    (tmp_path / "raw").mkdir()
    with pytest.raises(PipelineError, match="no .csv"):
        run(tmp_path / "raw", tmp_path / "demo" / "out", BOUNDARIES, is_test=True)


def test_months_before_a_sites_first_detection_are_not_published(tmp_path: Path) -> None:
    raw = tmp_path / "raw"
    generate_synthetic_ezcsv(
        raw, nights=120, late_sites=(1,), late_site_nights=40, n_sites=4, seed=3
    )
    run(raw, tmp_path / "demo" / "published", BOUNDARIES, is_test=True)
    sites = json.loads((tmp_path / "demo" / "published" / "sites.json").read_text())["sites"]
    for site in sites:
        series = json.loads(
            (tmp_path / "demo" / "published" / "sites" / f"{site['site_id']}.json").read_text()
        )
        assert min(m["month"] for m in series["months"]) >= site["first_detected_month"]
