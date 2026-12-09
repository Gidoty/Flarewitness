"""Write the public JSON files. Every file is validated against the data contract first."""

from __future__ import annotations

import json
import shutil
from collections.abc import Mapping, Sequence
from datetime import datetime
from pathlib import Path

from pydantic import BaseModel

from flarewitness import MODEL_VERSION, SCHEMA_VERSION
from flarewitness.contract import (
    InputFile,
    Manifest,
    Site,
    SiteMonth,
    SiteSeriesFile,
    SitesFile,
    Source,
    SourcesFile,
)
from flarewitness.gazetteer import Nearest
from flarewitness.policy import notice_for
from flarewitness.sites.catalogue import CatalogueSite


class ExportError(RuntimeError):
    """The export was refused."""


def _write(path: Path, model: BaseModel) -> None:
    data = json.loads(model.model_dump_json())
    path.write_text(
        json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8"
    )


def export_all(
    out_dir: Path,
    *,
    sites: Sequence[CatalogueSite],
    series: Mapping[str, Sequence[SiteMonth]],
    sources: Sequence[Source],
    input_files: Sequence[InputFile],
    parameters_sha256: str,
    generated_at: datetime,
    is_test: bool,
    git_sha: str | None,
    rerun_command: str,
    primary_source_id: str,
    places: Mapping[str, Nearest] | None = None,
) -> list[Path]:
    if is_test and "published" in out_dir.resolve().parts and "demo" not in out_dir.resolve().parts:
        raise ExportError("test data must never be written to a published directory")
    months = sorted({m.month for ms in series.values() for m in ms})
    if not months:
        raise ExportError("no monthly results to export")

    envelope = {
        "schema_version": SCHEMA_VERSION,
        "model_version": MODEL_VERSION,
        "generated_at": generated_at,
        "as_of_month": months[-1],
        "is_test_data": is_test,
        "licence_notice": notice_for(is_test),
    }
    site_dir = out_dir / "sites"
    if site_dir.exists():
        shutil.rmtree(site_dir)
    site_dir.mkdir(parents=True)

    written: list[Path] = []
    for s in sites:
        ms = list(series.get(s.site_id, []))
        if not ms:
            continue
        path = site_dir / f"{s.site_id}.json"
        _write(path, SiteSeriesFile(**envelope, site_id=s.site_id, months=ms))
        written.append(path)

    place_of: Mapping[str, Nearest] = places or {}
    public_sites = [
        Site(
            site_id=s.site_id,
            lat=s.lat,
            lon=s.lon,
            state=s.state,
            nearest_place=place_of[s.site_id].place.name if s.site_id in place_of else None,
            nearest_place_source_id=(
                place_of[s.site_id].place.source_id if s.site_id in place_of else None
            ),
            nearest_place_km=round(place_of[s.site_id].km) if s.site_id in place_of else None,
            operator_name=None,
            facility_name=None,
            official_source_id=None,
            first_detected_month=f"{s.first_night:%Y-%m}",
            last_detected_month=f"{s.last_night:%Y-%m}",
            primary_source_id=primary_source_id,
        )
        for s in sites
        if series.get(s.site_id)
    ]
    for name, model in (
        ("sites.json", SitesFile(**envelope, sites=public_sites)),
        ("sources.json", SourcesFile(**envelope, sources=list(sources))),
        (
            "manifest.json",
            Manifest(
                **envelope,
                git_sha=git_sha,
                parameters_sha256=parameters_sha256,
                input_files=list(input_files),
                rerun_command=rerun_command,
            ),
        ),
    ):
        _write(out_dir / name, model)
        written.append(out_dir / name)
    return written
