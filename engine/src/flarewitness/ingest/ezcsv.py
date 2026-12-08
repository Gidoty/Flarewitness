"""Adapter for EOG VIIRS Nightfire "ezCSV" files.

IMPORTANT: the column names below are an ASSUMED mapping. At the time of writing the project
has no sample ezCSV file and no data dictionary. The adapter therefore:

* matches columns case-insensitively against a list of aliases, per canonical field;
* requires only time, latitude and longitude, and treats everything else as optional;
* fails loudly, naming the columns it found, if a required column is missing.

When a real sample arrives, update ``ALIASES`` and ``docs/DATA_SOURCES.md`` and add a test
using a synthetic file that mirrors the real header. Never commit real Nightfire rows.
"""

from __future__ import annotations

import csv
import gzip
import hashlib
import io
import re
from collections.abc import Iterator
from datetime import UTC, date, datetime, time
from pathlib import Path
from typing import TextIO

from flarewitness.ingest.records import Detection, FileReport, SourceId
from flarewitness.region import REGION_BBOX, BBox

SOURCE_ID: SourceId = "eog_viirs_nightfire_ezcsv"

ALIASES: dict[str, tuple[str, ...]] = {
    "datetime": ("date_mscan", "datetime", "date_time", "acq_datetime", "timestamp"),
    "date": ("date", "acq_date", "date_utc"),
    "time": ("time", "acq_time", "time_utc"),
    "lat": ("lat_gmtco", "latitude", "lat"),
    "lon": ("lon_gmtco", "longitude", "lon", "long"),
    "temp_k": ("temp_bb", "temp_k", "temperature_k", "temperature"),
    "radiant_heat_mw": ("rh", "radiant_heat", "radiant_heat_mw"),
    "area_m2": ("area_bb", "area_m2", "area"),
    "cloud": ("cloud_mask", "cloud", "cloud_flag"),
}

# Values that satellite products commonly use for "no data".
_SENTINELS = {"", "-999", "-999.0", "-9999", "nan", "NaN", "null", "NULL", "None"}


class EzCsvFormatError(ValueError):
    """The file does not look like an ezCSV file the adapter can read."""


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


_DATE_IN_NAME = re.compile(r"(?<!\d)(20\d{2})-?(\d{2})-?(\d{2})(?!\d)")


def night_from_filename(name: str) -> date | None:
    """Find a YYYYMMDD or YYYY-MM-DD date in a file name (real VNF names contain dYYYYMMDD)."""
    match = _DATE_IN_NAME.search(name)
    if not match:
        return None
    try:
        return date(int(match[1]), int(match[2]), int(match[3]))
    except ValueError:
        return None


def _open_text(path: Path) -> TextIO:
    if path.suffix == ".gz":
        return io.TextIOWrapper(gzip.open(path, "rb"), encoding="utf-8", newline="")
    return path.open("r", encoding="utf-8", newline="")


def _resolve_columns(header: list[str], path: Path) -> dict[str, str]:
    lowered = {name.strip().lower(): name for name in header}
    found: dict[str, str] = {}
    for field, aliases in ALIASES.items():
        for alias in aliases:
            if alias in lowered:
                found[field] = lowered[alias]
                break
    has_time = "datetime" in found or ("date" in found and "time" in found)
    missing = [f for f in ("lat", "lon") if f not in found]
    if not has_time:
        missing.append("datetime (or date plus time)")
    if missing:
        raise EzCsvFormatError(
            f"{path.name}: missing required column(s) {missing}. "
            f"Columns found: {sorted(lowered)}. Update ALIASES in ingest/ezcsv.py."
        )
    return found


def _float(raw: str | None) -> float | None:
    if raw is None or raw.strip() in _SENTINELS:
        return None
    try:
        value = float(raw)
    except ValueError:
        return None
    return value if value == value and value > -990 else None  # drops NaN and -999 style values


def _parse_time(row: dict[str, str], cols: dict[str, str]) -> datetime | None:
    try:
        if "datetime" in cols:
            text = row[cols["datetime"]].strip().replace("T", " ").rstrip("Z")
            parsed = datetime.fromisoformat(text)
        else:
            d = date.fromisoformat(row[cols["date"]].strip())
            t = row[cols["time"]].strip().replace(":", "").zfill(4)[:4]
            parsed = datetime.combine(d, time(int(t[:2]), int(t[2:4])))
    except (ValueError, KeyError):
        return None
    return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed.astimezone(UTC)


def _cloud(raw: str | None) -> bool | None:
    if raw is None or raw.strip() in _SENTINELS:
        return None
    value = _float(raw)
    return None if value is None else value != 0


def read_ezcsv(path: Path, region: BBox = REGION_BBOX) -> tuple[list[Detection], FileReport]:
    """Read one ezCSV file. Returns detections inside ``region`` and a report on the file."""
    detections: list[Detection] = []
    rows_read = rows_invalid = rows_outside = 0
    with _open_text(path) as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames is None:
            raise EzCsvFormatError(f"{path.name}: file is empty or has no header row.")
        cols = _resolve_columns(list(reader.fieldnames), path)
        for row in reader:
            rows_read += 1
            when = _parse_time(row, cols)
            lat = _float(row.get(cols["lat"]))
            lon = _float(row.get(cols["lon"]))
            if when is None or lat is None or lon is None or abs(lat) > 90 or abs(lon) > 180:
                rows_invalid += 1
                continue
            if not region.contains(lat, lon):
                rows_outside += 1
                continue
            detections.append(
                Detection(
                    detected_at=when,
                    lat=lat,
                    lon=lon,
                    source_id=SOURCE_ID,
                    temp_k=_float(row.get(cols["temp_k"])) if "temp_k" in cols else None,
                    radiant_heat_mw=(
                        _float(row.get(cols["radiant_heat_mw"]))
                        if "radiant_heat_mw" in cols
                        else None
                    ),
                    area_m2=_float(row.get(cols["area_m2"])) if "area_m2" in cols else None,
                    cloud_flag=_cloud(row.get(cols["cloud"])) if "cloud" in cols else None,
                )
            )
    report = FileReport(
        name=path.name,
        sha256=sha256_file(path),
        rows_read=rows_read,
        rows_kept=len(detections),
        rows_outside_region=rows_outside,
        rows_invalid=rows_invalid,
        night=night_from_filename(path.name),
    )
    return detections, report


def iter_ezcsv_dir(
    directory: Path, region: BBox = REGION_BBOX
) -> Iterator[tuple[list[Detection], FileReport]]:
    """Read every ``*.csv`` and ``*.csv.gz`` file in a directory, in name order."""
    for path in sorted([*directory.glob("*.csv"), *directory.glob("*.csv.gz")]):
        yield read_ezcsv(path, region)
