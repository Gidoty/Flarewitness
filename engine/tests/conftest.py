from __future__ import annotations

from pathlib import Path

import pytest

from flarewitness.boundaries import Boundaries
from flarewitness.cli import BOUNDARIES
from flarewitness.synthetic import generate_synthetic_ezcsv, sample_points_in


@pytest.fixture(scope="session")
def boundaries() -> Boundaries:
    return Boundaries.load(BOUNDARIES)


@pytest.fixture(scope="session")
def points(boundaries: Boundaries) -> list[tuple[float, float]]:
    return sample_points_in(boundaries, 12)


@pytest.fixture(scope="session")
def raw_dir(tmp_path_factory: pytest.TempPathFactory, points: list[tuple[float, float]]) -> Path:
    """180 synthetic nights from 2025-01-01. Site 0 stops burning for the last 29 nights."""
    out = tmp_path_factory.mktemp("synthetic_raw")
    generate_synthetic_ezcsv(out, nights=180, quiet_site_last_nights=29, site_points=points)
    return out
