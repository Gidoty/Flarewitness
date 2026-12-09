"""Evidence packets: one zip per site and month, with a one-page PDF and the data behind it.

A packet is built only from files already published by ``export_all``, so it can never contain more
than the public site shows (monthly values only, no raw VNF records). The zip is deterministic: the
same published inputs always give the same bytes, so the same SHA-256. That hash is what the public
log records and what the verify page checks.
"""

from __future__ import annotations

import hashlib
import io
import json
import zipfile
from dataclasses import asdict, dataclass
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

from flarewitness import MODEL_VERSION
from flarewitness.contract import Manifest, Site, SiteMonth, SiteSeriesFile, SitesFile
from flarewitness.params import Parameters
from flarewitness.policy import notice_for

PACKET_VERSION = "1"
_ZIP_TIME = (1980, 1, 1, 0, 0, 0)

STATUS_TEXT = {
    "normal": "Burning as usual: heat detections match this site's own recent pattern.",
    "drop": "Unusual drop in detections: fewer heat detections than this site's own "
    "recent pattern.",
    "corroborated": "Possible unlit flare or venting: fewer detections than usual, and at least "
    "two witness reports describe an unlit flare or signs of venting.",
    "none": "Not enough data: too few clear nights, or too short a record, to compare.",
}


@dataclass(frozen=True, slots=True)
class PacketInfo:
    site_id: str
    month: str
    path: str  # relative to the packets directory
    sha256: str
    bytes: int


def _status(month: SiteMonth) -> str:
    if month.corroborated_flag:
        return "corroborated"
    if month.satellite_flag == "unusual_drop":
        return "drop"
    if month.satellite_flag == "none":
        return "normal"
    return "none"


def _title(site: Site) -> str:
    if site.nearest_place:
        return f"Near {site.nearest_place}"
    return f"{site.state} State, {site.lat:.2f}N {site.lon:.2f}E"


def _pct(value: float) -> str:
    return f"{round(value * 100)}%"


def _lines(site: Site, m: SiteMonth, is_test: bool) -> list[tuple[str, str]]:
    witness = (
        "Fewer than 3 reports. Counts are not shown."
        if isinstance(m.witness, str)
        else f"{m.witness.reports} reports: {m.witness.unlit} unlit, {m.witness.smell} smell, "
        f"{m.witness.black_smoke} black smoke, {m.witness.loud} unusual noise."
        + (" (Synthetic test reports.)" if is_test else "")
    )
    if m.operator_reported_mcm is None:
        operator = "No operator figure published. We do not estimate one."
    else:
        operator = (
            f"{m.operator_reported_mcm} million cubic metres (source: {m.operator_source_id})."
        )
    discrepancy = {
        "comparison_withheld": "Not shown. The satellite data licence does not allow volume "
        "estimates for the current and previous year.",
        "no_operator_figure": "Not shown. There is no operator figure to compare with.",
        "insufficient_data": "Not shown. Not enough data to compare.",
    }.get(m.discrepancy_level, m.discrepancy_level)
    baseline = (
        "None yet."
        if m.baseline_lo is None or m.baseline_hi is None
        else f"{_pct(m.baseline_lo)} to {_pct(m.baseline_hi)} of observable nights "
        "(previous months)."
    )
    return [
        ("Detected nights", f"{m.nights_detected} of {m.nights_observable_est} observable nights"),
        (
            "Share of observable nights",
            f"{_pct(m.rate)} (95% interval {_pct(m.rate_lo)} to {_pct(m.rate_hi)})",
        ),
        ("Site's own earlier range", baseline),
        ("Confidence", m.confidence + (f"; notes: {', '.join(m.caveats)}" if m.caveats else "")),
        ("Community reports", witness),
        ("Operator or regulator figure", operator),
        ("Satellite vs operator figure", discrepancy),
    ]


def _pdf(site: Site, m: SiteMonth, *, is_test: bool, params_sha: str, rerun: str) -> bytes:
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=A4, invariant=1, pageCompression=0)
    width, height = A4
    left, right = 48, width - 48
    y = height - 56

    def para(
        text: str, font: str = "Helvetica", size: float = 10, gap: float = 14, indent: float = 0
    ) -> None:
        nonlocal y
        c.setFont(font, size)
        for line in simpleSplit(text, font, size, right - left - indent):
            c.drawString(left + indent, y, line)
            y -= gap

    if is_test:  # diagonal TEST DATA watermark
        c.saveState()
        c.setFillGray(0.9)
        c.setFont("Helvetica-Bold", 72)
        c.translate(width / 2, height / 2)
        c.rotate(35)
        c.drawCentredString(0, 0, "TEST DATA")
        c.restoreState()

    para("FlareWitness evidence packet", "Helvetica-Bold", 18, 24)
    para(f"{_title(site)}   |   site code {site.site_id}   |   {site.state} State", size=11, gap=16)
    para(f"Month: {m.month}   |   model version {MODEL_VERSION}", size=11, gap=22)
    para("Satellite status", "Helvetica-Bold", 12, 17)
    para(STATUS_TEXT[_status(m)], gap=16)
    y -= 6
    for label, value in _lines(site, m, is_test):
        para(label, "Helvetica-Bold", 10, 13)
        para(value, indent=10, gap=13)
        y -= 4
    y -= 4
    para("How to read this", "Helvetica-Bold", 12, 17)
    para(
        "These figures are estimates and are not verified. A difference between sources is a "
        "question to ask, not evidence that anyone broke a rule. A satellite sees heat, not gas: "
        "a flare that has "
        "gone out and is venting gives no heat signal.",
        gap=13,
    )
    y -= 6
    para("Reproduce", "Helvetica-Bold", 12, 17)
    para(f"Parameters SHA-256: {params_sha}", "Helvetica", 8, 11)
    para(f"Re-run command: {rerun}", "Helvetica", 8, 11)
    para(
        "Open the zip for the data, parameters and a README with the steps to check this file.",
        size=9,
        gap=12,
    )

    c.setFont("Helvetica", 8)
    notice_y = 44
    for line in reversed(simpleSplit(notice_for(is_test), "Helvetica", 8, right - left)):
        c.drawString(left, notice_y, line)
        notice_y += 10
    c.showPage()
    c.save()
    return buf.getvalue()


def _readme(site: Site, month: str, is_test: bool) -> str:
    return f"""FlareWitness evidence packet
Site {site.site_id}, month {month}, model version {MODEL_VERSION}
{"THIS PACKET IS TEST DATA. It was made from synthetic input." if is_test else ""}

Files
  report.pdf              One-page summary.
  data/site-month.json    The monthly record this packet is about.
  data/site-series.json   The site's published monthly series.
  data/parameters.json    Every model setting used, with the model version.
  MANIFEST.json           SHA-256 of each file, the input file hashes and the re-run command.

Check this packet
  1. Compute the SHA-256 of this zip file and compare it with the public log on the Verify page.
  2. Check each file against the hashes in MANIFEST.json.
  3. To re-run the model you need the same input files (their hashes are in MANIFEST.json) and the
     re-run command in MANIFEST.json.

Limits
  Figures are monthly estimates and are not verified. Nightly data and raw satellite records are
  not part of any packet.

{notice_for(is_test)}
"""


def _zip(files: dict[str, bytes]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in sorted(files):
            info = zipfile.ZipInfo(name, date_time=_ZIP_TIME)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, files[name])
    return buf.getvalue()


def _json(data: object) -> bytes:
    return (json.dumps(data, sort_keys=True, indent=2) + "\n").encode("utf-8")


def build_packet(
    site: Site,
    series: SiteSeriesFile,
    month: SiteMonth,
    manifest: Manifest,
    params: Parameters,
) -> bytes:
    is_test = series.is_test_data
    site_month = _json(
        {"site": json.loads(site.model_dump_json()), "month": json.loads(month.model_dump_json())}
    )
    files: dict[str, bytes] = {
        "README.txt": _readme(site, month.month, is_test).encode("utf-8"),
        "report.pdf": _pdf(
            site,
            month,
            is_test=is_test,
            params_sha=manifest.parameters_sha256,
            rerun=manifest.rerun_command,
        ),
        "data/site-month.json": site_month,
        "data/site-series.json": _json(json.loads(series.model_dump_json())),
        "data/parameters.json": _json(
            {"model_version": MODEL_VERSION, "parameters": asdict(params)}
        ),
    }
    manifest_doc = {
        "packet_version": PACKET_VERSION,
        "site_id": site.site_id,
        "month": month.month,
        "model_version": MODEL_VERSION,
        "schema_version": series.schema_version,
        "is_test_data": is_test,
        "licence_notice": series.licence_notice,
        "parameters_sha256": manifest.parameters_sha256,
        "rerun_command": manifest.rerun_command,
        "input_files": [f.model_dump() for f in manifest.input_files],
        "files": {name: hashlib.sha256(data).hexdigest() for name, data in sorted(files.items())},
    }
    files["MANIFEST.json"] = _json(manifest_doc)
    return _zip(files)


def write_packets(published_dir: Path, params: Parameters) -> list[PacketInfo]:
    """Build one packet per site for the latest month; write ``packets/index.json``."""
    sites = SitesFile.model_validate_json(
        (published_dir / "sites.json").read_text(encoding="utf-8")
    )
    manifest = Manifest.model_validate_json(
        (published_dir / "manifest.json").read_text(encoding="utf-8")
    )
    out = published_dir / "packets"
    out.mkdir(exist_ok=True)
    infos: list[PacketInfo] = []
    for site in sites.sites:
        series = SiteSeriesFile.model_validate_json(
            (published_dir / "sites" / f"{site.site_id}.json").read_text(encoding="utf-8")
        )
        month = next((m for m in series.months if m.month == sites.as_of_month), None)
        if month is None:
            continue
        data = build_packet(site, series, month, manifest, params)
        rel = f"{site.site_id}/{month.month}.zip"
        (out / site.site_id).mkdir(exist_ok=True)
        (out / rel).write_bytes(data)
        infos.append(
            PacketInfo(site.site_id, month.month, rel, hashlib.sha256(data).hexdigest(), len(data))
        )
    index = {
        "model_version": MODEL_VERSION,
        "is_test_data": sites.is_test_data,
        "licence_notice": sites.licence_notice,
        "packets": [asdict(i) for i in infos],
    }
    (out / "index.json").write_text(
        json.dumps(index, sort_keys=True, indent=1) + "\n", encoding="utf-8"
    )
    return infos


def log_sql(index_path: Path) -> str:
    """SQL that appends every packet in ``index.json`` to the public hash log.

    The log is append only and chained in the database. Run this only for packets you intend to
    keep:
    a logged hash can never be removed. Rows already logged are skipped.
    """
    index = json.loads(index_path.read_text(encoding="utf-8"))
    is_test = "true" if index["is_test_data"] else "false"
    rows = ",\n".join(
        f"  ('{p['sha256']}', '{p['site_id']}', '{p['month']}', "
        f"'{index['model_version']}', {is_test})"
        for p in index["packets"]
    )
    return (
        "insert into public.hash_log (sha256, site_id, month, model_version, is_test)\n"
        f"values\n{rows}\n"
        "on conflict (sha256) do nothing;"
    )
