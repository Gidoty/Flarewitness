from __future__ import annotations

import hashlib
import json
import zipfile
from datetime import UTC, datetime
from pathlib import Path

from flarewitness.cli import BOUNDARIES
from flarewitness.pipeline import run
from flarewitness.policy import SYNTHETIC_NOTICE

FIXED = datetime(2026, 12, 8, 12, 0, tzinfo=UTC)


def _make(raw: Path, out: Path) -> None:
    run(raw, out, BOUNDARIES, is_test=True, generated_at=FIXED)


def test_one_packet_per_site_listed_with_matching_hash(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    index = json.loads((out / "packets" / "index.json").read_text())
    assert index["is_test_data"] is True
    assert len(index["packets"]) == 12
    for p in index["packets"]:
        data = (out / "packets" / p["path"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == p["sha256"]
        assert len(data) == p["bytes"]


def test_packets_are_byte_identical_on_rerun(raw_dir: Path, tmp_path: Path) -> None:
    a, b = tmp_path / "demo" / "a", tmp_path / "demo" / "b"
    _make(raw_dir, a)
    _make(raw_dir, b)
    for p in a.rglob("*.zip"):
        assert p.read_bytes() == (b / p.relative_to(a)).read_bytes()


def test_packet_contents_and_manifest_hashes(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    first = next((out / "packets").glob("*/*.zip"))
    with zipfile.ZipFile(first) as z:
        names = z.namelist()
        assert names == sorted(names)
        assert {"MANIFEST.json", "README.txt", "report.pdf", "data/site-month.json"} <= set(names)
        manifest = json.loads(z.read("MANIFEST.json"))
        assert manifest["is_test_data"] is True
        assert manifest["licence_notice"] == SYNTHETIC_NOTICE
        for name, digest in manifest["files"].items():
            assert hashlib.sha256(z.read(name)).hexdigest() == digest
        pdf = z.read("report.pdf")
        assert (
            pdf.startswith(b"%PDF")
            and pdf.count(b"/Type /Page\n") + pdf.count(b"/Type /Page ") >= 1
        )
        assert "Source: VIIRS" not in z.read("README.txt").decode()


def test_packet_holds_monthly_values_only(raw_dir: Path, tmp_path: Path) -> None:
    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    first = next((out / "packets").glob("*/*.zip"))
    with zipfile.ZipFile(first) as z:
        text = "".join(
            z.read(n).decode("utf-8", "ignore") for n in z.namelist() if n.startswith("data/site-")
        )
    for banned in ("temp_k", "radiant_heat", "date_mscan", "nightly"):
        assert banned not in text


def test_log_sql_lists_every_packet_and_skips_duplicates(raw_dir: Path, tmp_path: Path) -> None:
    from flarewitness.publish.packets import log_sql

    out = tmp_path / "demo" / "published"
    _make(raw_dir, out)
    sql = log_sql(out / "packets" / "index.json")
    assert sql.count("', true)") == 12
    assert "on conflict (sha256) do nothing" in sql
