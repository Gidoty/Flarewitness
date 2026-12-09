"""Write the data files. Every file is validated against the data contract first.

Two trees, kept apart on purpose (EOG's reply of 9 December 2026, see policy.py):

* the public tree (``out_dir``): site catalogue, sources, manifest, packets. It carries no
  VNF-derived value of any kind. ``assert_public_is_clean`` checks this after every write.
* the private tree (``private_dir``): nightly states, flags and witness nights. The web server reads
  it to draw images. It is never copied into anything a browser can fetch.
"""

from __future__ import annotations

import json
import shutil
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path

from pydantic import BaseModel

from flarewitness import MODEL_VERSION, SCHEMA_VERSION
from flarewitness.contract import (
    InputFile,
    Manifest,
    NightEntry,
    Site,
    SiteNightsFile,
    SitesFile,
    SiteStatusEntry,
    Source,
    SourcesFile,
    StatusFile,
    WitnessNight,
)
from flarewitness.gazetteer import Nearest
from flarewitness.model.discrepancy import discrepancy_level
from flarewitness.model.nightly import Assessment, NightState
from flarewitness.model.witness import WitnessCounts
from flarewitness.params import Parameters
from flarewitness.policy import notice_for, vnf_keys_in
from flarewitness.sites.catalogue import CatalogueSite


class ExportError(RuntimeError):
    """The export was refused."""


@dataclass(frozen=True, slots=True)
class SiteResult:
    site: CatalogueSite
    assessment: Assessment
    nights: list[tuple[date, NightState]]
    witness: Mapping[date, WitnessCounts]  # raw counts per night, before the display rule


def _write(path: Path, model: BaseModel) -> None:
    data = json.loads(model.model_dump_json())
    path.write_text(
        json.dumps(data, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8"
    )


def shown_witness(
    witness: Mapping[date, WitnessCounts], window_start: date, as_of: date, params: Parameters
) -> list[WitnessNight]:
    """Witness nights that may be shown: only when the window holds at least ``public_min_cell``
    reports for the site, so one person's report is never singled out."""
    inside = {d: w for d, w in witness.items() if window_start <= d <= as_of and w.reports > 0}
    if sum(w.reports for w in inside.values()) < params.public_min_cell:
        return []
    return [
        WitnessNight(
            night=d,
            reports=w.reports,
            unlit=w.unlit,
            smell=w.smell,
            black_smoke=w.black_smoke,
            loud=w.loud,
        )
        for d, w in sorted(inside.items())
    ]


def assert_public_is_clean(public_dir: Path) -> None:
    """Fail if any public JSON file carries a VNF-derived key."""
    for path in sorted(public_dir.rglob("*.json")):
        found = vnf_keys_in(json.loads(path.read_text(encoding="utf-8")))
        if found:
            raise ExportError(f"{path.name} carries VNF-derived keys: {', '.join(found[:5])}")


def export_all(
    out_dir: Path,
    private_dir: Path,
    *,
    results: Sequence[SiteResult],
    sources: Sequence[Source],
    input_files: Sequence[InputFile],
    params: Parameters,
    as_of: date,
    generated_at: datetime,
    is_test: bool,
    git_sha: str | None,
    rerun_command: str,
    primary_source_id: str,
    places: Mapping[str, Nearest] | None = None,
) -> list[Path]:
    resolved = out_dir.resolve().parts
    if is_test and "published" in resolved and "demo" not in resolved:
        raise ExportError("test data must never be written to a published directory")
    pub, priv = out_dir.resolve(), private_dir.resolve()
    if pub == priv or pub in priv.parents or priv in pub.parents:
        raise ExportError("the private tree must be a separate directory from the public one")
    if not results:
        raise ExportError("no sites to export")

    envelope = {
        "schema_version": SCHEMA_VERSION,
        "model_version": MODEL_VERSION,
        "generated_at": generated_at,
        "is_test_data": is_test,
        "licence_notice": notice_for(is_test),
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    legacy = out_dir / "sites"
    if legacy.exists():
        shutil.rmtree(legacy)  # per-site files from before 9 December carried monthly values
    site_dir = private_dir / "sites"
    if site_dir.exists():
        shutil.rmtree(site_dir)
    site_dir.mkdir(parents=True)

    written: list[Path] = []
    window_start = as_of - timedelta(days=params.timeline_nights - 1)
    for r in results:
        path = site_dir / f"{r.site.site_id}.json"
        _write(
            path,
            SiteNightsFile(
                **envelope,
                as_of=as_of,
                site_id=r.site.site_id,
                status=r.assessment.status,
                run_nights=r.assessment.run_nights,
                run_since=r.assessment.run_since,
                window_start=window_start,
                nights=[NightEntry(night=d, state=s) for d, s in r.nights],
                witness=shown_witness(r.witness, window_start, as_of, params),
                operator_reported_mcm=None,
                operator_source_id=None,
                discrepancy_level=discrepancy_level(as_of.year, None, generated_at.date()),
            ),
        )
        written.append(path)
    _write(
        private_dir / "status.json",
        StatusFile(
            **envelope,
            as_of=as_of,
            sites=[
                SiteStatusEntry(
                    site_id=r.site.site_id,
                    status=r.assessment.status,
                    run_nights=r.assessment.run_nights,
                    run_since=r.assessment.run_since,
                )
                for r in results
            ],
        ),
    )
    written.append(private_dir / "status.json")

    place_of: Mapping[str, Nearest] = places or {}
    public_sites = [
        Site(
            site_id=r.site.site_id,
            lat=r.site.lat,
            lon=r.site.lon,
            state=r.site.state,
            nearest_place=place_of[r.site.site_id].place.name
            if r.site.site_id in place_of
            else None,
            nearest_place_source_id=(
                place_of[r.site.site_id].place.source_id if r.site.site_id in place_of else None
            ),
            nearest_place_km=(
                round(place_of[r.site.site_id].km) if r.site.site_id in place_of else None
            ),
            operator_name=None,
            facility_name=None,
            official_source_id=None,
            primary_source_id=primary_source_id,
        )
        for r in results
    ]
    for name, model in (
        ("sites.json", SitesFile(**envelope, sites=public_sites)),
        ("sources.json", SourcesFile(**envelope, sources=list(sources))),
        (
            "manifest.json",
            Manifest(
                **envelope,
                git_sha=git_sha,
                parameters_sha256=params.sha256(),
                input_files=list(input_files),
                rerun_command=rerun_command,
            ),
        ),
    ):
        _write(out_dir / name, model)
        written.append(out_dir / name)
    assert_public_is_clean(out_dir)
    return written
