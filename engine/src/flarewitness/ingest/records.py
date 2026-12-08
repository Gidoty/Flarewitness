"""Canonical in-memory records produced by every ingest adapter.

These records hold raw satellite detections. They are used inside the engine only and are
never written to any published output.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal

SourceId = Literal["eog_viirs_nightfire_ezcsv", "nasa_firms_viirs_nrt"]


@dataclass(frozen=True, slots=True)
class Detection:
    detected_at: datetime  # timezone-aware, UTC
    lat: float
    lon: float
    source_id: SourceId
    temp_k: float | None = None  # blackbody temperature, if the source provides it
    radiant_heat_mw: float | None = None  # if the source provides it
    area_m2: float | None = None
    cloud_flag: bool | None = None  # True when the source marks the detection as cloud-affected


@dataclass(frozen=True, slots=True)
class FileReport:
    name: str
    sha256: str
    rows_read: int
    rows_kept: int
    rows_outside_region: int
    rows_invalid: int
    night: date | None = None  # the night this file covers, from its name or its rows
