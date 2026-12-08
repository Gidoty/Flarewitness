from __future__ import annotations

import gzip
from pathlib import Path

import pytest

from flarewitness.ingest.ezcsv import EzCsvFormatError, iter_ezcsv_dir, read_ezcsv, sha256_file
from flarewitness.region import REGION_BBOX, snap
from flarewitness.synthetic import generate_synthetic_ezcsv


@pytest.fixture
def night(tmp_path: Path) -> Path:
    return generate_synthetic_ezcsv(tmp_path, nights=1, cloudy_share=0.0, seed=3)[0]


def test_reads_valid_rows_and_drops_junk(night: Path) -> None:
    detections, report = read_ezcsv(night)
    assert report.rows_kept == len(detections) > 0
    assert report.rows_outside_region == 1  # the planted row at 9.0N 3.0E
    assert report.rows_invalid == 1  # the planted -999 row
    assert all(REGION_BBOX.contains(d.lat, d.lon) for d in detections)
    assert all(d.detected_at.tzinfo is not None for d in detections)
    assert all(d.temp_k is not None and d.temp_k > 1000 for d in detections)


def test_report_hash_matches_file(night: Path) -> None:
    _, report = read_ezcsv(night)
    assert report.sha256 == sha256_file(night)
    assert report.name == night.name


def test_reads_gzip(night: Path, tmp_path: Path) -> None:
    gz = tmp_path / "night.csv.gz"
    gz.write_bytes(gzip.compress(night.read_bytes()))
    plain, _ = read_ezcsv(night)
    zipped, _ = read_ezcsv(gz)
    assert plain == zipped


def test_column_names_are_case_insensitive(tmp_path: Path) -> None:
    path = tmp_path / "x.csv"
    path.write_text("DATE_MSCAN,LAT_GMTCO,LON_GMTCO\n2025-01-01 00:40:00,5.0,6.0\n")
    detections, _ = read_ezcsv(path)
    assert len(detections) == 1
    assert detections[0].temp_k is None


def test_separate_date_and_time_columns(tmp_path: Path) -> None:
    path = tmp_path / "x.csv"
    path.write_text("acq_date,acq_time,latitude,longitude\n2025-01-01,0045,5.0,6.0\n")
    detections, _ = read_ezcsv(path)
    assert detections[0].detected_at.hour == 0 and detections[0].detected_at.minute == 45


def test_missing_required_column_names_what_was_found(tmp_path: Path) -> None:
    path = tmp_path / "bad.csv"
    path.write_text("foo,bar\n1,2\n")
    with pytest.raises(EzCsvFormatError, match="Columns found"):
        read_ezcsv(path)


def test_empty_file_is_rejected(tmp_path: Path) -> None:
    path = tmp_path / "empty.csv"
    path.write_text("")
    with pytest.raises(EzCsvFormatError):
        read_ezcsv(path)


def test_directory_reader_is_ordered(tmp_path: Path) -> None:
    generate_synthetic_ezcsv(tmp_path, nights=3, seed=1)
    names = [report.name for _, report in iter_ezcsv_dir(tmp_path)]
    assert names == sorted(names) and len(names) == 3


def test_synthetic_generator_is_deterministic(tmp_path: Path) -> None:
    a = generate_synthetic_ezcsv(tmp_path / "a", nights=5, seed=9)
    b = generate_synthetic_ezcsv(tmp_path / "b", nights=5, seed=9)
    assert [sha256_file(p) for p in a] == [sha256_file(p) for p in b]


def test_synthetic_files_are_labelled(night: Path) -> None:
    assert night.name.startswith("SYNTHETIC_TEST_DATA_")


def test_snap_to_public_grid() -> None:
    assert snap(5.12345) == 5.12
    assert snap(6.996) == 7.0


def test_cli_inspect_reports_and_fails_on_empty_dir(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    from flarewitness.cli import main

    assert main(["inspect", str(tmp_path)]) == 2
    generate_synthetic_ezcsv(tmp_path, nights=2, seed=2)
    assert main(["inspect", str(tmp_path)]) == 0
    assert "SYNTHETIC_TEST_DATA_20250101.csv" in capsys.readouterr().out


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("VNF_npp_d20250103_noaa_v30-ez.csv.gz", (2025, 1, 3)),
        ("night_2025-02-28.csv", (2025, 2, 28)),
        ("SYNTHETIC_TEST_DATA_20250101.csv", (2025, 1, 1)),
        ("no_date_here.csv", None),
        ("bad_20251340.csv", None),
    ],
)
def test_night_from_filename(name: str, expected: tuple[int, int, int] | None) -> None:
    from datetime import date

    from flarewitness.ingest.ezcsv import night_from_filename

    assert night_from_filename(name) == (date(*expected) if expected else None)
