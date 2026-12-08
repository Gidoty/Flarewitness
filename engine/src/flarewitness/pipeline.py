"""End to end run: ezCSV files in, versioned public JSON out."""

from __future__ import annotations

import subprocess
from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime
from pathlib import Path

from flarewitness.boundaries import Boundaries
from flarewitness.contract import InputFile, Source
from flarewitness.ingest.ezcsv import SOURCE_ID, iter_ezcsv_dir
from flarewitness.ingest.records import Detection
from flarewitness.model.coverage import night_status
from flarewitness.model.monthly import build_months, month_counts
from flarewitness.model.witness import WitnessCounts
from flarewitness.params import Parameters
from flarewitness.publish.export import export_all
from flarewitness.sites.catalogue import build_catalogue, detected_sites_by_night


class PipelineError(RuntimeError):
    """The run cannot continue. The message says what to fix."""


@dataclass(frozen=True, slots=True)
class RunSummary:
    files: int
    nights: int
    sites: int
    site_months: int
    unusual_drop: int
    corroborated: int
    out_dir: Path


def _git_sha() -> str | None:
    try:
        out = subprocess.run(
            ["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=True, timeout=5
        )
        return out.stdout.strip() or None
    except (OSError, subprocess.SubprocessError):
        return None


def run(
    raw_dir: Path,
    out_dir: Path,
    boundaries_path: Path,
    params: Parameters | None = None,
    *,
    is_test: bool = False,
    generated_at: datetime | None = None,
    as_of: date | None = None,
    witness: Mapping[str, Mapping[str, WitnessCounts]] | None = None,
    rerun_command: str = "make data",
) -> RunSummary:
    params = params or Parameters()
    generated_at = generated_at or datetime.now(UTC)
    as_of = as_of or generated_at.date()
    boundaries = Boundaries.load(boundaries_path, params.boundary_tolerance_deg)

    detections: dict[date, list[Detection]] = defaultdict(list)
    inputs: list[InputFile] = []
    files = 0
    for rows, report in iter_ezcsv_dir(raw_dir):
        files += 1
        night = report.night or (rows[0].detected_at.date() if rows else None)
        if night is None:
            raise PipelineError(
                f"{report.name}: no date in the file name and no detections to take it from. "
                "Rename the file to include YYYYMMDD."
            )
        detections[night].extend(rows)
        inputs.append(InputFile(name=report.name, sha256=report.sha256))
    if not files:
        raise PipelineError(f"no .csv or .csv.gz files in {raw_dir}")

    sites, cell_to_site = build_catalogue(detections, boundaries, params)
    if not sites:
        raise PipelineError("no flare sites found in Rivers or Bayelsa. Check the input files.")
    detected = detected_sites_by_night(detections, cell_to_site, params)
    status = night_status(sites, detections.keys(), detected, params)

    series = {
        s.site_id: build_months(
            month_counts(status[s.site_id]),
            params,
            SOURCE_ID,
            as_of,
            (witness or {}).get(s.site_id),
        )
        for s in sites
    }
    source = Source(
        id=SOURCE_ID,
        name="VIIRS Nightfire, ezCSV nightly files" + (" (SYNTHETIC TEST DATA)" if is_test else ""),
        publisher=(
            "Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines"
        ),
        url="https://eogdata.mines.edu/products/vnf/",
        licence="VIIRS Nightfire Academic Licence (26 January 2026)",
        detail_level="standard",
        retrieved_at=None,
        input_files=inputs,
    )
    export_all(
        out_dir,
        sites=sites,
        series=series,
        sources=[source],
        input_files=inputs,
        parameters_sha256=params.sha256(),
        generated_at=generated_at,
        is_test=is_test,
        git_sha=_git_sha(),
        rerun_command=rerun_command,
        primary_source_id=SOURCE_ID,
    )
    all_months = [m for ms in series.values() for m in ms]
    return RunSummary(
        files=files,
        nights=len(detections),
        sites=len(sites),
        site_months=len(all_months),
        unusual_drop=sum(m.satellite_flag == "unusual_drop" for m in all_months),
        corroborated=sum(m.corroborated_flag for m in all_months),
        out_dir=out_dir,
    )
