"""The data contract between the engine and the web app.

These models are the single source of truth. ``flarewitness schema`` exports them as JSON
Schema into ``engine/schemas/`` and the web app generates its TypeScript types from there.
Every published file validates against one of these models before it is written.
"""

from __future__ import annotations

from datetime import datetime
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
SatelliteFlag = Literal["none", "unusual_drop", "insufficient_data"]
Confidence = Literal["low", "medium", "high"]
DetailLevel = Literal["standard", "lower"]
Caveat = Literal["cloud_uncertain", "short_record", "fallback_source", "few_observable_nights"]


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Envelope(_Model):
    schema_version: str
    model_version: str
    generated_at: datetime
    as_of_month: str = Field(pattern=r"^\d{4}-\d{2}$")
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
    first_detected_month: str
    last_detected_month: str
    primary_source_id: str


class SitesFile(Envelope):
    sites: list[Site]


class Interval(_Model):
    lo: float
    mid: float
    hi: float


class WitnessSummary(_Model):
    reports: int = Field(ge=3)
    unlit: int
    smell: int
    black_smoke: int
    loud: int


class SiteMonth(_Model):
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    source_id: str
    nights_detected: int = Field(ge=0)
    nights_observable_est: int = Field(ge=0)
    rate: float = Field(ge=0, le=1)
    rate_lo: float = Field(ge=0, le=1)
    rate_hi: float = Field(ge=0, le=1)
    baseline_rate: float | None
    baseline_lo: float | None
    baseline_hi: float | None
    heat_estimate_mcm: Interval | None = Field(
        description="Flared gas volume. Null unless policy.volume_publishable() allows this year."
    )
    operator_reported_mcm: float | None
    operator_source_id: str | None
    ratio: Interval | None
    discrepancy_level: DiscrepancyLevel
    satellite_flag: SatelliteFlag
    witness: WitnessSummary | Literal["fewer_than_3"]
    corroborated_flag: bool
    confidence: Confidence
    caveats: list[Caveat]


class SiteSeriesFile(Envelope):
    site_id: str
    months: list[SiteMonth]

    @model_validator(mode="after")
    def _licence_rules(self) -> SiteSeriesFile:
        """Volume-based fields may appear only for years the licence allows (rule 1)."""
        as_of = self.generated_at.date()
        for month in self.months:
            volume_based = (
                month.heat_estimate_mcm is not None
                or month.ratio is not None
                or month.discrepancy_level in VOLUME_BASED_LEVELS
            )
            if volume_based and not volume_publishable(int(month.month[:4]), as_of=as_of):
                raise ValueError(
                    f"{month.month}: volume-based fields are not publishable for this year "
                    "under the VNF Academic Licence"
                )
        return self


class Manifest(Envelope):
    git_sha: str | None
    parameters_sha256: str
    input_files: list[InputFile]
    rerun_command: str


SCHEMA_MODELS: dict[str, type[_Model]] = {
    "sources": SourcesFile,
    "sites": SitesFile,
    "site-series": SiteSeriesFile,
    "manifest": Manifest,
}
