"""Synthetic ezCSV-style files for tests and demos.

Everything produced here is invented and is labelled as test data in the file name. It exists
so the pipeline can be tested without publishing or committing real Nightfire records. The
column header mirrors the ASSUMED ezCSV layout in ``ingest/ezcsv.py``.
"""

from __future__ import annotations

import random
from datetime import date, timedelta
from pathlib import Path

from shapely.geometry import Point

from flarewitness.boundaries import Boundaries
from flarewitness.region import REGION_BBOX

HEADER = ["Date_Mscan", "Lat_GMTCO", "Lon_GMTCO", "Temp_BB", "Area_BB", "RH", "Cloud_Mask"]
FILE_PREFIX = "SYNTHETIC_TEST_DATA_"


def sample_points_in(
    boundaries: Boundaries, n: int, seed: int = 7, min_spacing_deg: float = 0.15
) -> list[tuple[float, float]]:
    """Invented site positions inside Rivers and Bayelsa, kept apart so they stay separate sites."""
    rng = random.Random(seed)
    names = boundaries.names
    points: list[tuple[float, float]] = []
    attempts = 0
    while len(points) < n and attempts < 20_000:
        attempts += 1
        geom = boundaries.geometry(rng.choice(names))
        min_lon, min_lat, max_lon, max_lat = geom.bounds
        lat, lon = rng.uniform(min_lat, max_lat), rng.uniform(min_lon, max_lon)
        if not geom.contains(Point(lon, lat)):
            continue
        if all(abs(lat - a) > min_spacing_deg or abs(lon - b) > min_spacing_deg for a, b in points):
            points.append((lat, lon))
    return points


def generate_synthetic_ezcsv(
    out_dir: Path,
    *,
    start: date = date(2025, 1, 1),
    nights: int = 120,
    n_sites: int = 12,
    quiet_site_last_nights: int = 30,
    quiet_sites: tuple[int, ...] = (0,),
    late_sites: tuple[int, ...] = (),
    late_site_nights: int = 60,
    cloudy_share: float = 0.3,
    seed: int = 7,
    site_points: list[tuple[float, float]] | None = None,
) -> list[Path]:
    """Write one file per night.

    Sites in ``quiet_sites`` stop burning for the last ``quiet_site_last_nights`` nights.

    Sites in ``late_sites`` only start burning ``late_site_nights`` nights before the end, so they
    have no baseline yet and show as "not enough data".

    On a "cloudy" night, no site is detected at all, which is what a real detections-only file
    looks like when the sky is covered.
    """
    rng = random.Random(seed)
    out_dir.mkdir(parents=True, exist_ok=True)
    points = site_points or [
        (
            rng.uniform(REGION_BBOX.min_lat + 0.2, REGION_BBOX.max_lat - 0.2),
            rng.uniform(REGION_BBOX.min_lon + 0.2, REGION_BBOX.max_lon - 0.2),
        )
        for _ in range(n_sites)
    ]
    sites = [(lat, lon, rng.uniform(1500.0, 1900.0), rng.uniform(5.0, 60.0)) for lat, lon in points]
    paths: list[Path] = []
    for night in range(nights):
        day = start + timedelta(days=night)
        cloudy = rng.random() < cloudy_share
        rows: list[list[str]] = []
        if not cloudy:
            for index, (lat, lon, temp, heat) in enumerate(sites):
                final_stretch = night >= nights - quiet_site_last_nights
                if index in quiet_sites and final_stretch:
                    continue
                if index in late_sites and night < nights - late_site_nights:
                    continue
                if rng.random() < 0.08:  # real flares are not seen on every clear night
                    continue
                rows.append(
                    [
                        f"{day.isoformat()} 00:{rng.randint(30, 59)}:{rng.randint(10, 59)}",
                        f"{lat + rng.gauss(0, 0.0015):.5f}",
                        f"{lon + rng.gauss(0, 0.0015):.5f}",
                        f"{temp + rng.gauss(0, 40):.0f}",
                        f"{rng.uniform(0.5, 4.0):.2f}",
                        f"{heat + rng.gauss(0, 3):.2f}",
                        "0",
                    ]
                )
            rows.append(
                [f"{day.isoformat()} 00:45:00", "9.0000", "3.0000", "1800", "1.0", "20", "0"]
            )
            rows.append(
                [f"{day.isoformat()} 00:46:00", "-999", "-999", "-999", "-999", "-999", "0"]
            )
        path = out_dir / f"{FILE_PREFIX}{day:%Y%m%d}.csv"
        lines = [",".join(HEADER), *(",".join(r) for r in rows)]
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        paths.append(path)
    return paths
