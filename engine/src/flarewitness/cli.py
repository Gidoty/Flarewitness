"""Command line entry point."""

from __future__ import annotations

import argparse
import json
from collections.abc import Sequence
from dataclasses import asdict
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from flarewitness import MODEL_VERSION
from flarewitness.boundaries import Boundaries
from flarewitness.contract import SCHEMA_MODELS
from flarewitness.ingest.ezcsv import EzCsvFormatError, iter_ezcsv_dir
from flarewitness.model.witness import WitnessCounts
from flarewitness.outline import write_outline_ts
from flarewitness.params import Parameters
from flarewitness.pipeline import PipelineError, run
from flarewitness.policy import LICENCE_NOTICE, LICENCE_NOTICE_SHORT, SYNTHETIC_NOTICE
from flarewitness.publish.packets import log_sql
from flarewitness.sites.catalogue import CatalogueSite
from flarewitness.synthetic import generate_synthetic_ezcsv, sample_points_in

REPO_ROOT = Path(__file__).resolve().parents[3]
BOUNDARIES = REPO_ROOT / "data" / "reference" / "boundaries" / "rivers_bayelsa.geojson"


def write_schemas(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for name, model in SCHEMA_MODELS.items():
        path = out_dir / f"{name}.schema.json"
        path.write_text(
            json.dumps(model.model_json_schema(), indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )
        written.append(path)
    notice = out_dir / "licence-notice.json"
    notice.write_text(
        json.dumps(
            {"full": LICENCE_NOTICE, "short": LICENCE_NOTICE_SHORT, "synthetic": SYNTHETIC_NOTICE},
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    params = out_dir / "parameters.json"
    params.write_text(
        json.dumps(
            {"model_version": MODEL_VERSION, "parameters": asdict(Parameters())},
            indent=2,
            sort_keys=True,
        )
        + "\n",
        encoding="utf-8",
    )
    return written


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="flarewitness")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("schema", help="Write JSON Schemas to engine/schemas/")
    sub.add_parser("outline", help="Write the home page outline SVG data for the web app")
    demo = sub.add_parser("demo-data", help="Write SYNTHETIC ezCSV-style files (test data)")
    demo.add_argument("--out", type=Path, default=REPO_ROOT / "data" / "demo")
    runp = sub.add_parser("run", help="Ingest raw ezCSV files and write public JSON")
    runp.add_argument("--raw", type=Path, default=REPO_ROOT / "data" / "raw")
    runp.add_argument("--out", type=Path, default=REPO_ROOT / "data" / "published")
    logp = sub.add_parser("log-sql", help="Print SQL that appends packet hashes to the public log")
    logp.add_argument("index", type=Path, help="Path to packets/index.json")
    sub.add_parser("demo-run", help="Run the whole pipeline on SYNTHETIC data (Test data)")
    inspect = sub.add_parser("inspect", help="Read ezCSV files and print a per-file report")
    inspect.add_argument("directory", type=Path)
    args = parser.parse_args(argv)

    if args.command == "schema":
        for path in write_schemas(REPO_ROOT / "engine" / "schemas"):
            print(f"wrote {path.relative_to(REPO_ROOT)}")
    elif args.command == "outline":
        write_outline_ts(
            REPO_ROOT / "data" / "reference" / "boundaries" / "rivers_bayelsa.geojson",
            REPO_ROOT / "web" / "lib" / "generated" / "outline.ts",
        )
        print("wrote web/lib/generated/outline.ts")
    elif args.command == "demo-data":
        paths = generate_synthetic_ezcsv(args.out)
        print(f"wrote {len(paths)} synthetic files to {args.out} (Test data, never published)")
    elif args.command in ("run", "demo-run"):
        boundaries_path = BOUNDARIES
        try:
            if args.command == "demo-run":
                demo_dir = REPO_ROOT / "data" / "demo"
                points = sample_points_in(Boundaries.load(boundaries_path), 12)
                demo_nights = 180
                generate_synthetic_ezcsv(
                    demo_dir / "raw",
                    nights=demo_nights,
                    quiet_site_last_nights=29,
                    # Site 0: unusual drop. Site 1: drop plus synthetic test witness reports.
                    quiet_sites=(0, 1),
                    # Site 8 starts 24 nights before the end, so it has no baseline yet.
                    late_sites=(8,),
                    late_site_nights=24,
                    site_points=points,
                )
                last_night = date(2025, 1, 1) + timedelta(days=demo_nights - 1)

                def demo_witness(
                    sites: Sequence[CatalogueSite],
                ) -> dict[str, dict[date, WitnessCounts]]:
                    # SYNTHETIC test reports for the site nearest to demo point 1. Test data only.
                    lat, lon = points[1]
                    nearest = min(sites, key=lambda s: (s.lat - lat) ** 2 + (s.lon - lon) ** 2)

                    def day(delta: timedelta) -> date:
                        return last_night - delta

                    return {
                        nearest.site_id: {
                            day(timedelta(days=40)): WitnessCounts(1, 0, 1, 0, 0),
                            day(timedelta(days=12)): WitnessCounts(1, 1, 1, 0, 0),
                            day(timedelta(days=9)): WitnessCounts(1, 1, 0, 0, 1),
                            day(timedelta(days=5)): WitnessCounts(1, 1, 1, 1, 1),
                            day(timedelta(days=2)): WitnessCounts(1, 1, 0, 0, 0),
                        }
                    }

                summary = run(
                    demo_dir / "raw",
                    demo_dir / "published",
                    boundaries_path,
                    Parameters(),
                    is_test=True,
                    generated_at=datetime(
                        2026, 12, 9, 12, 0, tzinfo=UTC
                    ),  # fixed, so demo packets keep their hash
                    witness_for=demo_witness,
                    rerun_command="make data-demo",
                )
            else:
                summary = run(args.raw, args.out, boundaries_path, Parameters())
        except (PipelineError, EzCsvFormatError) as error:
            print(f"error: {error}")
            return 2
        print(
            f"{summary.files} files, {summary.nights} nights, {summary.sites} sites, "
            f"{summary.unusual_drop} flagged ({summary.corroborated} with witness reports). "
            f"Wrote {summary.out_dir} (public) and {summary.private_dir} (server only)"
        )
    elif args.command == "log-sql":
        print(log_sql(args.index))
    elif args.command == "inspect":
        try:
            count = 0
            for _, report in iter_ezcsv_dir(args.directory):
                count += 1
                print(
                    f"{report.name}: read {report.rows_read}, kept {report.rows_kept}, "
                    f"outside region {report.rows_outside_region}, invalid {report.rows_invalid}, "
                    f"sha256 {report.sha256[:12]}"
                )
        except EzCsvFormatError as error:
            print(f"error: {error}")
            return 2
        if count == 0:
            print(f"error: no .csv or .csv.gz files in {args.directory}")
            return 2
    return 0
