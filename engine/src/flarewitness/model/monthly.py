"""Monthly site series: rate, baseline, flag, confidence and caveats.

Only monthly values leave this module (VNF licence rule 2). Nightly status stays inside the engine.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date

from flarewitness import policy
from flarewitness.contract import Caveat, Confidence, DiscrepancyLevel, SatelliteFlag, SiteMonth
from flarewitness.model.coverage import Status
from flarewitness.model.stats import wilson
from flarewitness.model.witness import WitnessCounts, is_corroborated, public_summary
from flarewitness.params import Parameters


@dataclass(frozen=True, slots=True)
class MonthCounts:
    month: str
    file_nights: int
    detected: int
    quiet: int
    unobserved: int

    @property
    def observable(self) -> int:
        return self.detected + self.quiet


def month_counts(status: Mapping[date, Status]) -> list[MonthCounts]:
    tally: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))
    for night, st in status.items():
        month = f"{night.year:04d}-{night.month:02d}"
        tally[month]["files"] += 1
        tally[month][st] += 1
    return [
        MonthCounts(m, t["files"], t["detected"], t["quiet"], t["unobserved"])
        for m, t in sorted(tally.items())
    ]


def discrepancy_level(
    month: str, operator_reported_mcm: float | None, as_of: date
) -> DiscrepancyLevel:
    """No volume is computed or published for blocked years (VNF licence rule 1).

    With an operator figure but no publishable volume the comparison is withheld. Where a volume
    would be allowed, the volume model is not built yet, so the honest answer is insufficient data.
    """
    if operator_reported_mcm is None:
        return "no_operator_figure"
    if not policy.volume_publishable(int(month[:4]), as_of=as_of):
        return "comparison_withheld"
    return "insufficient_data"


def build_months(
    counts: list[MonthCounts],
    params: Parameters,
    source_id: str,
    as_of: date,
    witness: Mapping[str, WitnessCounts] | None = None,
) -> list[SiteMonth]:
    witness = witness or {}
    usable = [c for c in counts if c.file_nights >= params.min_file_nights_per_month]
    out: list[SiteMonth] = []
    for i, c in enumerate(usable):
        trailing = usable[max(0, i - params.baseline_months) : i]
        base_k = sum(t.detected for t in trailing)
        base_n = sum(t.observable for t in trailing)
        has_baseline = base_n >= params.baseline_min_observable_nights
        rate, lo, hi = wilson(c.detected, c.observable, params.ci_z)
        b_rate, b_lo, _b_hi = wilson(base_k, base_n, params.ci_z)

        flag: SatelliteFlag
        if c.observable < params.min_observable_nights or not has_baseline:
            flag = "insufficient_data"
        elif hi < b_lo:
            flag = "unusual_drop"
        else:
            flag = "none"

        caveats: list[Caveat] = []
        if c.observable < params.min_observable_nights:
            caveats.append("few_observable_nights")
        if not has_baseline:
            caveats.append("short_record")
        if c.file_nights and c.unobserved / c.file_nights > 0.5:
            caveats.append("cloud_uncertain")
        if source_id == "nasa_firms_viirs_nrt":
            caveats.append("fallback_source")

        confidence: Confidence
        if flag == "insufficient_data" or "fallback_source" in caveats or c.observable < 12:
            confidence = "low"
        elif c.observable >= 20 and base_n >= 150 and "cloud_uncertain" not in caveats:
            confidence = "high"
        else:
            confidence = "medium"

        w = witness.get(c.month)
        out.append(
            SiteMonth(
                month=c.month,
                source_id=source_id,
                nights_detected=c.detected,
                nights_observable_est=c.observable,
                rate=rate,
                rate_lo=lo,
                rate_hi=hi,
                baseline_rate=b_rate if has_baseline else None,
                baseline_lo=b_lo if has_baseline else None,
                baseline_hi=wilson(base_k, base_n, params.ci_z)[2] if has_baseline else None,
                heat_estimate_mcm=None,
                operator_reported_mcm=None,
                operator_source_id=None,
                ratio=None,
                discrepancy_level=discrepancy_level(c.month, None, as_of),
                satellite_flag=flag,
                witness=public_summary(w, params),
                corroborated_flag=is_corroborated(flag, w, params),
                confidence=confidence,
                caveats=caveats,
            )
        )
    return out
