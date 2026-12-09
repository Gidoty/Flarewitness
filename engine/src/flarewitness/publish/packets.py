"""Evidence packets: one zip per site, for the latest night in the data.

What may go where (EOG's reply of 9 December 2026, see policy.py):

* ``report.pdf`` is the only file that carries anything derived from VNF: the nightly timeline and
  the flag. A PDF is a non-downloadable-data format, which is the form EOG accepts.
* Every other file in the zip is free of VNF values: witness counts, the method text, the model
  version, the parameters and the SHA-256 hashes. ``assert_zip_is_clean`` checks this.

The zip is deterministic: the same inputs always give the same bytes, so the same SHA-256. That hash
is what the public log records and what the verify page checks.
"""

from __future__ import annotations

import hashlib
import io
import json
import zipfile
from collections import defaultdict
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from pathlib import Path

from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

from flarewitness import MODEL_VERSION
from flarewitness.contract import (
    Manifest,
    Site,
    SiteNightsFile,
    SitesFile,
    WitnessNight,
)
from flarewitness.model.witness import WitnessCounts, public_summary
from flarewitness.params import Parameters
from flarewitness.policy import notice_for, vnf_keys_in

PACKET_VERSION = "2"
_ZIP_TIME = (1980, 1, 1, 0, 0, 0)
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


@dataclass(frozen=True, slots=True)
class PacketInfo:
    site_id: str
    packet_date: str  # ISO date of the latest night the packet covers
    path: str  # relative to the packets directory
    sha256: str
    bytes: int


def status_sentence(status: str, run_nights: int, run_since: date | None, n_min: int) -> str:
    since = f" since {run_since.day} {MONTHS[run_since.month - 1]}" if run_since else ""
    if status == "corroborated":
        return (
            f"Possible unlit flare or venting: not detected on {run_nights} observable nights in a "
            f"row{since}, and at least 2 witness reports during that run describe an unlit flare."
        )
    if status == "drop":
        return (
            f"Unusual drop in detections: not detected on {run_nights} observable nights in a "
            f"row{since}."
        )
    if status == "normal":
        return f"No flag: no run of {n_min} or more observable nights without a detection."
    return (
        "Not enough data: too few clear nights before now, or too short a record, to judge a run."
    )


def _title(site: Site) -> str:
    if site.nearest_place:
        return f"Near {site.nearest_place}"
    return f"{site.state} State, {site.lat:.2f}N {site.lon:.2f}E"


def _day(d: date) -> str:
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def witness_by_month(witness: list[WitnessNight], params: Parameters) -> list[dict[str, object]]:
    """Witness counts per calendar month, with the rule that a cell under 3 reports is not shown."""
    tally: dict[str, list[int]] = defaultdict(lambda: [0, 0, 0, 0, 0])
    for w in witness:
        t = tally[f"{w.night:%Y-%m}"]
        for i, v in enumerate((w.reports, w.unlit, w.smell, w.black_smoke, w.loud)):
            t[i] += v
    out: list[dict[str, object]] = []
    for month, t in sorted(tally.items()):
        summary = public_summary(WitnessCounts(*t), params)
        out.append(
            {
                "month": month,
                "witness": summary if isinstance(summary, str) else summary.model_dump(),
            }
        )
    return out


def _draw_timeline(c: Canvas, data: SiteNightsFile, x: float, top: float, cell: float) -> float:
    """Calendar grid, one cell per night, weeks as rows (Monday first). Returns the bottom y."""
    states = {e.night: e.state for e in data.nights}
    witness = {w.night: w for w in data.witness}
    first = data.window_start - timedelta(days=data.window_start.weekday())
    last = data.as_of
    rows = (last - first).days // 7 + 1
    label_w = 52
    c.setFont("Helvetica", 7)
    for i, name in enumerate("MTWTFSS"):
        c.setFillGray(0.3)
        c.drawCentredString(x + label_w + i * cell + cell / 2, top, name)
    run_start = data.run_since
    for r in range(rows):
        week = first + timedelta(days=7 * r)
        y = top - 6 - (r + 1) * cell
        c.setFillGray(0.3)
        c.setFont("Helvetica", 7)
        c.drawString(x, y + cell / 2 - 2, f"{week.day} {MONTHS[week.month - 1]}")
        for i in range(7):
            day = week + timedelta(days=i)
            state = states.get(day)
            if state is None:
                continue
            cx = x + label_w + i * cell
            pad = 1.2
            w = cell - 2 * pad
            if state == "detected":
                c.setFillColorRGB(0.95, 0.55, 0.16)
                c.setStrokeColorRGB(0.66, 0.34, 0.04)
                c.setLineWidth(0.7)
                c.rect(cx + pad, y + pad, w, w, stroke=1, fill=1)
            elif state == "not_detected":
                c.setFillColorRGB(1, 1, 1)
                c.setStrokeColorRGB(0.11, 0.14, 0.19)
                c.setLineWidth(1.4)
                c.rect(cx + pad, y + pad, w, w, stroke=1, fill=1)
                c.line(cx + pad + 3, y + pad + 3, cx + pad + w - 3, y + pad + w - 3)
                c.line(cx + pad + 3, y + pad + w - 3, cx + pad + w - 3, y + pad + 3)
            else:
                c.saveState()
                p = c.beginPath()
                p.rect(cx + pad, y + pad, w, w)
                c.clipPath(p, stroke=0, fill=0)
                c.setFillGray(0.93)
                c.rect(cx + pad, y + pad, w, w, stroke=0, fill=1)
                c.setStrokeGray(0.6)
                c.setLineWidth(0.7)
                for k in range(-3, 4):
                    c.line(cx + pad + k * 5, y + pad, cx + pad + k * 5 + w, y + pad + w)
                c.restoreState()
            if run_start is not None and run_start <= day <= last:
                c.setStrokeColorRGB(0.37, 0.16, 0.55)
                c.setLineWidth(2)
                c.rect(cx + 0.4, y + 0.4, cell - 0.8, cell - 0.8, stroke=1, fill=0)
            if day in witness:
                c.setFillColorRGB(0.04, 0.33, 0.38)
                c.setStrokeColorRGB(1, 1, 1)
                c.setLineWidth(0.9)
                px, py = cx + cell - 6.5, y + 6.5
                if witness[day].unlit:
                    path = c.beginPath()
                    path.moveTo(px, py + 4.2)
                    path.lineTo(px + 4.2, py)
                    path.lineTo(px, py - 4.2)
                    path.lineTo(px - 4.2, py)
                    path.close()
                    c.drawPath(path, stroke=1, fill=1)
                else:
                    c.circle(px, py, 3.2, stroke=1, fill=1)
    return top - 6 - rows * cell


def _pdf(
    site: Site, data: SiteNightsFile, *, params: Parameters, params_sha: str, rerun: str
) -> bytes:
    buf = io.BytesIO()
    c = Canvas(buf, pagesize=A4, invariant=1, pageCompression=0)
    width, height = A4
    left, right = 48.0, width - 48.0
    is_test = data.is_test_data

    if is_test:
        c.saveState()
        c.setFillGray(0.9)
        c.setFont("Helvetica-Bold", 72)
        c.translate(width / 2, height / 2)
        c.rotate(35)
        c.drawCentredString(0, 0, "TEST DATA")
        c.restoreState()

    y = height - 56

    def para(
        text: str,
        font: str = "Helvetica",
        size: float = 10,
        gap: float = 13,
        x: float = left,
        w: float = right - left,
    ) -> None:
        nonlocal y
        c.setFillGray(0)
        c.setFont(font, size)
        for line in simpleSplit(text, font, size, w):
            c.drawString(x, y, line)
            y -= gap

    para("FlareWitness evidence packet", "Helvetica-Bold", 18, 24)
    where = f"   |   {site.state} State" if site.nearest_place else ""
    para(f"{_title(site)}   |   site code {site.site_id}{where}", size=11, gap=16)
    para(
        f"Nights {_day(data.window_start)} to {_day(data.as_of)}   |   "
        f"model version {MODEL_VERSION}",
        size=10,
        gap=22,
    )
    para("Satellite status", "Helvetica-Bold", 12, 17)
    para(
        status_sentence(data.status, data.run_nights, data.run_since, params.run_min_nights), gap=14
    )
    y -= 8

    top = y
    cell = 21.0
    bottom = _draw_timeline(c, data, left, top, cell)
    # Legend and witness text to the right of the timeline
    rx = left + 52 + 7 * cell + 22
    ry = top
    c.setFont("Helvetica-Bold", 10)
    c.setFillGray(0)
    c.drawString(rx, ry, "Each square is one night")
    ry -= 18
    for label, kind in (
        ("Detected", "detected"),
        ("Not detected, night was observable", "not_detected"),
        ("Not observable (cloud or no pass)", "none"),
    ):
        if kind == "detected":
            c.setFillColorRGB(0.95, 0.55, 0.16)
            c.setStrokeColorRGB(0.66, 0.34, 0.04)
            c.setLineWidth(0.7)
            c.rect(rx, ry - 3, 11, 11, stroke=1, fill=1)
        elif kind == "not_detected":
            c.setFillColorRGB(1, 1, 1)
            c.setStrokeColorRGB(0.11, 0.14, 0.19)
            c.setLineWidth(1.2)
            c.rect(rx, ry - 3, 11, 11, stroke=1, fill=1)
            c.line(rx + 2.5, ry - 0.5, rx + 8.5, ry + 5.5)
            c.line(rx + 2.5, ry + 5.5, rx + 8.5, ry - 0.5)
        else:
            c.setFillGray(0.93)
            c.setStrokeGray(0.6)
            c.setLineWidth(0.7)
            c.rect(rx, ry - 3, 11, 11, stroke=1, fill=1)
        c.setFillGray(0)
        c.setFont("Helvetica", 8.5)
        c.drawString(rx + 17, ry, label)
        ry -= 16
    c.setFillColorRGB(0.04, 0.33, 0.38)
    c.setStrokeColorRGB(0.04, 0.33, 0.38)
    c.setLineWidth(0.8)
    c.circle(rx + 5.5, ry + 2.5, 3.2, stroke=1, fill=1)
    c.setFillGray(0)
    c.drawString(rx + 17, ry, "Witness report(s) that night")
    ry -= 16
    p = c.beginPath()
    p.moveTo(rx + 5.5, ry + 6.7)
    p.lineTo(rx + 9.7, ry + 2.5)
    p.lineTo(rx + 5.5, ry - 1.7)
    p.lineTo(rx + 1.3, ry + 2.5)
    p.close()
    c.setFillColorRGB(0.04, 0.33, 0.38)
    c.drawPath(p, stroke=1, fill=1)
    c.setFillGray(0)
    c.drawString(rx + 17, ry, "Witness reports an unlit flare")
    ry -= 16
    c.setStrokeColorRGB(0.37, 0.16, 0.55)
    c.setLineWidth(2)
    c.rect(rx, ry - 3, 11, 11, stroke=1, fill=0)
    c.setFillGray(0)
    c.drawString(rx + 17, ry, "Current run of nights")
    ry -= 26

    shown = data.witness
    w_total = sum(w.reports for w in shown)
    witness_text = (
        "Fewer than 3 reports in this period. Reports are not shown."
        if not shown
        else f"{w_total} reports in this period" + (", synthetic test reports." if is_test else ".")
    )
    c.setFont("Helvetica-Bold", 10)
    c.drawString(rx, ry, "Community reports")
    ry -= 14
    for line in simpleSplit(witness_text, "Helvetica", 9, right - rx):
        c.setFont("Helvetica", 9)
        c.drawString(rx, ry, line)
        ry -= 12
    ry -= 8
    c.setFont("Helvetica-Bold", 10)
    c.drawString(rx, ry, "Operator or regulator figure")
    ry -= 14
    operator = (
        "No operator figure published. We do not estimate one."
        if data.operator_reported_mcm is None
        else f"{data.operator_reported_mcm} million cubic metres ({data.operator_source_id})."
    )
    for line in simpleSplit(operator, "Helvetica", 9, right - rx):
        c.setFont("Helvetica", 9)
        c.drawString(rx, ry, line)
        ry -= 12
    ry -= 8
    c.setFont("Helvetica-Bold", 10)
    c.drawString(rx, ry, "Satellite vs operator figure")
    ry -= 14
    for line in simpleSplit(
        "Not shown. The satellite data licence does not allow volume estimates for the current "
        "and previous year.",
        "Helvetica",
        9,
        right - rx,
    ):
        c.setFont("Helvetica", 9)
        c.drawString(rx, ry, line)
        ry -= 12

    y = min(bottom, ry) - 18
    para("How to read this", "Helvetica-Bold", 12, 17)
    para(
        "These are estimates and are not verified. A night is called observable when enough nearby "
        "sites were seen that night, which is a model and not a measurement. A run of nights "
        "without "
        "a detection is a question to ask, not evidence that anyone broke a rule. A satellite sees "
        "heat, not gas: a flare that has gone out and is venting gives no heat signal.",
        gap=12.5,
    )
    y -= 6
    para("Reproduce", "Helvetica-Bold", 12, 17)
    para(f"Parameters SHA-256: {params_sha}", "Helvetica", 8, 11)
    para(f"Re-run command: {rerun}", "Helvetica", 8, 11)
    para(
        "The zip holds the method text, parameters, witness counts and hashes, and no satellite "
        "values.",
        size=9,
        gap=12,
    )

    c.setFont("Helvetica", 8)
    c.setFillGray(0)
    notice_y = 44.0
    for line in reversed(simpleSplit(notice_for(is_test), "Helvetica", 8, right - left)):
        c.drawString(left, notice_y, line)
        notice_y += 10
    c.showPage()
    c.save()
    return buf.getvalue()


def _method_text(params: Parameters) -> str:
    return f"""FlareWitness method, model version {MODEL_VERSION}

Satellite heat detections come from VIIRS Nightfire. For each flare site and each night the
model records one of three states: detected, not detected on an observable night, or not
observable (cloud or no satellite pass).

A night is called observable when the site was detected, or when at least
{int(params.neighbour_detect_share * 100)}% of the nearby sites were detected that night.
This is a model.

A flag is based on a run of nights, never on a monthly or other average:
  Unusual drop: not detected on {params.run_min_nights} or more observable nights in a row, at a
  site that was usually burning in the {params.baseline_nights} nights before the run.
  Possible unlit flare or venting: an unusual drop, and at least
  {params.corroboration_min_unlit_reports} witness reports of an unlit flare during the run.
  Not enough data: too few observable nights before the run, or none lately.

Witness counts are shown only for a site with at least {params.public_min_cell} reports in
the period.
Figures are estimates, not verified. Differences are questions to ask, not accusations.
Full method: docs/METHOD.md in the project repository.
"""


def _readme(site: Site, data: SiteNightsFile) -> str:
    return f"""FlareWitness evidence packet
Site {site.site_id}, nights up to {data.as_of}, model version {MODEL_VERSION}
{"THIS PACKET IS TEST DATA. It was made from synthetic input." if data.is_test_data else ""}

Files
  report.pdf              One-page summary with the nightly timeline. The only file that
                          shows anything derived from satellite data.
  METHOD.txt              The method in plain language.
  data/witness.json       Witness report counts by month (cells under 3 are not shown).
  data/parameters.json    Every model setting used, with the model version.
  MANIFEST.json           SHA-256 of each file, the input file hashes and the re-run command.

Check this packet
  1. Compute the SHA-256 of this zip and compare it on the Verify page.
  2. Check each file against the hashes in MANIFEST.json.
  3. To re-run the model you need the input files (hashes in MANIFEST.json) and the re-run command.

Limits
  Nightly satellite values are not part of this zip and are not published as data.

{notice_for(data.is_test_data)}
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


def assert_zip_is_clean(data: bytes) -> None:
    """Every JSON file in a packet must be free of VNF-derived keys."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for name in z.namelist():
            if name.endswith(".json"):
                bad = vnf_keys_in(json.loads(z.read(name)))
                if bad:
                    raise ValueError(f"{name} carries VNF-derived keys: {bad[:3]}")


def build_packet(site: Site, data: SiteNightsFile, manifest: Manifest, params: Parameters) -> bytes:
    files: dict[str, bytes] = {
        "README.txt": _readme(site, data).encode("utf-8"),
        "METHOD.txt": _method_text(params).encode("utf-8"),
        "report.pdf": _pdf(
            site,
            data,
            params=params,
            params_sha=manifest.parameters_sha256,
            rerun=manifest.rerun_command,
        ),
        "data/witness.json": _json(
            {
                "site_id": site.site_id,
                "period_start": data.window_start.isoformat(),
                "period_end": data.as_of.isoformat(),
                "by_month": witness_by_month(data.witness, params),
                "note": "Months with fewer than 3 reports are not shown.",
            }
        ),
        "data/parameters.json": _json(
            {"model_version": MODEL_VERSION, "parameters": asdict(params)}
        ),
    }
    manifest_doc = {
        "packet_version": PACKET_VERSION,
        "site_id": site.site_id,
        "packet_date": data.as_of.isoformat(),
        "model_version": MODEL_VERSION,
        "schema_version": data.schema_version,
        "is_test_data": data.is_test_data,
        "licence_notice": data.licence_notice,
        "parameters_sha256": manifest.parameters_sha256,
        "rerun_command": manifest.rerun_command,
        "input_files": [f.model_dump() for f in manifest.input_files],
        "files": {name: hashlib.sha256(b).hexdigest() for name, b in sorted(files.items())},
    }
    files["MANIFEST.json"] = _json(manifest_doc)
    packet = _zip(files)
    assert_zip_is_clean(packet)
    return packet


def write_packets(published_dir: Path, private_dir: Path, params: Parameters) -> list[PacketInfo]:
    """Build one packet per site and write ``packets/index.json`` (no VNF-derived keys in it)."""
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
        data = SiteNightsFile.model_validate_json(
            (private_dir / "sites" / f"{site.site_id}.json").read_text(encoding="utf-8")
        )
        packet = build_packet(site, data, manifest, params)
        rel = f"{site.site_id}/{data.as_of.isoformat()}.zip"
        (out / site.site_id).mkdir(exist_ok=True)
        (out / rel).write_bytes(packet)
        infos.append(
            PacketInfo(
                site.site_id,
                data.as_of.isoformat(),
                rel,
                hashlib.sha256(packet).hexdigest(),
                len(packet),
            )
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
    keep: a logged hash can never be removed. Rows already logged are skipped. The log's month
    column holds the month of the packet date.
    """
    index = json.loads(index_path.read_text(encoding="utf-8"))
    is_test = "true" if index["is_test_data"] else "false"
    rows = ",\n".join(
        f"  ('{p['sha256']}', '{p['site_id']}', '{p['packet_date'][:7]}', "
        f"'{index['model_version']}', {is_test})"
        for p in index["packets"]
    )
    return (
        "insert into public.hash_log (sha256, site_id, month, model_version, is_test)\n"
        f"values\n{rows}\n"
        "on conflict (sha256) do nothing;"
    )
