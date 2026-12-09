"""The data contract between the engine and the web app.

These models are the single source of truth. ``flarewitness schema`` exports them as JSON
Schema into ``engine/schemas/`` and the web app generates its TypeScript types from there.
Every published file validates against one of these models before it is written.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from flarewitness.policy import VOLUME_BASED_LEVELS, notice_for, volume_publishable

DiscrepancyLevel = Literal[
    "no_operator_figure",
    "comparison_withheld",
    "insufficient_data",
    "consistent",
    "satellite_above_small",
    "satellite_above_moderate",
    "satellite_above_large",
    "satellite_below",
]
NightState = Literal["detected", "not_detected", "not_observable"]
SiteStatus = Literal["normal", "drop", "corroborated", "none"]
DetailLevel = Literal["standard", "lower"]


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Envelope(_Model):
    schema_version: str
    model_version: str
    generated_at: datetime
    is_test_data: bool = Field(description="True for any output built from synthetic input.")
    licence_notice: Literal[
        "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the "
        "Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines.",
        "Synthetic test data. Not derived from satellite observations.",
    ] = Field(
        description=(
            "Exact notice required by the VNF Academic Licence on every product made from real VNF "
            "data. Synthetic output carries the synthetic notice instead, never the licence notice."
        )
    )

    @model_validator(mode="after")
    def _notice_matches_data_mode(self) -> Envelope:
        if self.licence_notice != notice_for(self.is_test_data):
            raise ValueError(
                "the notice must match the data mode (licence notice for real data only)"
            )
        return self


class InputFile(_Model):
    name: str
    sha256: str = Field(pattern=r"^[0-9a-f]{64}$")


class Source(_Model):
    id: str
    name: str
    publisher: str
    url: str
    licence: str
    detail_level: DetailLevel
    retrieved_at: datetime | None
    input_files: list[InputFile]


class SourcesFile(Envelope):
    sources: list[Source]


class Site(_Model):
    site_id: str
    lat: float
    lon: float
    state: Literal["Rivers", "Bayelsa"]
    nearest_place: str | None
    nearest_place_source_id: str | None
    nearest_place_km: int | None = Field(
        default=None, description="Distance to the named place, rounded to whole kilometres."
    )
    operator_name: str | None = Field(
        description="Only where an official public dataset names this exact site."
    )
    facility_name: str | None
    official_source_id: str | None
    primary_source_id: str


class SitesFile(Envelope):
    sites: list[Site]


class WitnessSummary(_Model):
    reports: int = Field(ge=3)
    unlit: int
    smell: int
    black_smoke: int
    loud: int


class WitnessNight(_Model):
    """Accepted witness reports on one night. Present only when the site has at least 3 reports in
    the window, so a lone report is never shown."""

    night: date
    reports: int = Field(ge=1)
    unlit: int
    smell: int
    black_smoke: int
    loud: int


class NightEntry(_Model):
    night: date
    state: NightState


class PrivateEnvelope(Envelope):
    """VNF-derived files. Only the web server reads them; a browser never gets them as data."""

    as_of: date = Field(description="The latest night in the data.")
    visibility: Literal["server_only"] = "server_only"


class SiteStatusEntry(_Model):
    site_id: str
    status: SiteStatus
    run_nights: int = Field(ge=0, description="Consecutive observable nights not detected.")
    run_since: date | None


class StatusFile(PrivateEnvelope):
    sites: list[SiteStatusEntry]


class SiteNightsFile(PrivateEnvelope):
    site_id: str
    status: SiteStatus
    run_nights: int = Field(ge=0)
    run_since: date | None
    window_start: date
    nights: list[NightEntry]
    witness: list[WitnessNight]
    operator_reported_mcm: float | None
    operator_source_id: str | None
    discrepancy_level: DiscrepancyLevel

    @model_validator(mode="after")
    def _licence_rules(self) -> SiteNightsFile:
        """Volume-based levels may appear only for years the licence allows (rule 1)."""
        if self.discrepancy_level in VOLUME_BASED_LEVELS and not volume_publishable(
            self.as_of.year, as_of=self.generated_at.date()
        ):
            raise ValueError("volume-based fields are not publishable for this year")
        return self


class Manifest(Envelope):
    git_sha: str | None
    parameters_sha256: str
    input_files: list[InputFile]
    rerun_command: str


SCHEMA_MODELS: dict[str, type[_Model]] = {
    "sources": SourcesFile,
    "sites": SitesFile,
    "status": StatusFile,
    "site-nights": SiteNightsFile,
    "manifest": Manifest,
}
