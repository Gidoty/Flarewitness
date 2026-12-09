from __future__ import annotations

import hashlib
import json
import zipfile
from datetime import UTC, datetime
from pathlib import Path

import pytest

from flarewitness.cli import BOUNDARIES
from flarewitness.pipeline import run
from flarewitness.policy import SYNTHETIC_NOTICE, vnf_keys_in
from flarewitness.publish.packets import assert_zip_is_clean, log_sql

FIXED = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)


def _make(raw: Path, out: Path) -> None:
    run(raw, out, BOUNDARIES, is_test=True, generated_at=FIXED)


def test_one_packet_per_site_listed_with_matching_hash(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    index = json.loads((out / "packets" / "index.json").read_text())
    assert index["is_test_data"] is True
    assert len(index["packets"]) == 12
    assert vnf_keys_in(index) == []
    for p in index["packets"]:
        data = (out / "packets" / p["path"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == p["sha256"]
        assert len(data) == p["bytes"]


def test_packets_are_byte_identical_on_rerun(raw_dir: Path, tmp_path: Path) -> None:
    a, b = tmp_path / "demo" / "a" / "published", tmp_path / "demo" / "b" / "published"
    _make(raw_dir, a)
    _make(raw_dir, b)
    for p in a.rglob("*.zip"):
        assert p.read_bytes() == (b / p.relative_to(a)).read_bytes()


def test_zip_holds_the_pdf_and_only_vnf_free_data(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    first = next((out / "packets").glob("*/*.zip"))
    with zipfile.ZipFile(first) as z:
        names = z.namelist()
        assert names == sorted(names)
        assert set(names) == {
            "MANIFEST.json",
            "METHOD.txt",
            "README.txt",
            "report.pdf",
            "data/parameters.json",
            "data/witness.json",
        }
        manifest = json.loads(z.read("MANIFEST.json"))
        assert manifest["is_test_data"] is True
        assert manifest["licence_notice"] == SYNTHETIC_NOTICE
        for name, digest in manifest["files"].items():
            assert hashlib.sha256(z.read(name)).hexdigest() == digest
        assert z.read("report.pdf").startswith(b"%PDF")
        for name in names:
            if name.endswith(".json"):
                assert vnf_keys_in(json.loads(z.read(name))) == [], name
    assert_zip_is_clean(first.read_bytes())


def test_no_satellite_column_or_state_value_appears_outside_the_pdf(
    raw_dir: Path, tmp_path: Path
) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    first = next((out / "packets").glob("*/*.zip"))
    with zipfile.ZipFile(first) as z:
        text = "".join(
            z.read(n).decode("utf-8", "ignore") for n in z.namelist() if n != "report.pdf"
        )
    for banned in ("Temp_BB", "Lat_GMTCO", "not_detected", "not_observable", '"detected"'):
        assert banned not in text


def test_a_vnf_key_in_a_packet_json_is_refused(tmp_path: Path) -> None:
    import io

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("data/x.json", json.dumps({"nights": []}))
    with pytest.raises(ValueError, match="VNF-derived"):
        assert_zip_is_clean(buf.getvalue())


def test_log_sql_lists_every_packet_and_skips_duplicates(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    sql = log_sql(out / "packets" / "index.json")
    assert sql.count("', true)") == 12
    assert "'2025-06'" in sql
    assert "on conflict (sha256) do nothing" in sql
