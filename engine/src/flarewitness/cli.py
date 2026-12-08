"""Command line entry point."""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict
from pathlib import Path

from flarewitness import MODEL_VERSION
from flarewitness.boundaries import Boundaries
from flarewitness.contract import SCHEMA_MODELS
from flarewitness.ingest.ezcsv import EzCsvFormatError, iter_ezcsv_dir
from flarewitness.outline import write_outline_ts
from flarewitness.params import Parameters
from flarewitness.pipeline import PipelineError, run
from flarewitness.policy import LICENCE_NOTICE, LICENCE_NOTICE_SHORT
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
        json.dumps({"full": LICENCE_NOTICE, "short": LICENCE_NOTICE_SHORT}, indent=2) + "\n",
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
                generate_synthetic_ezcsv(
                    demo_dir / "raw", nights=180, quiet_site_last_nights=29, site_points=points
                )
                summary = run(
                    demo_dir / "raw",
                    demo_dir / "published",
                    boundaries_path,
                    Parameters(),
                    is_test=True,
                    rerun_command="make data-demo",
                )
            else:
                summary = run(args.raw, args.out, boundaries_path, Parameters())
        except (PipelineError, EzCsvFormatError) as error:
            print(f"error: {error}")
            return 2
        print(
            f"{summary.files} files, {summary.nights} nights, {summary.sites} sites, "
            f"{summary.site_months} site-months, {summary.unusual_drop} unusual drops, "
            f"{summary.corroborated} corroborated. Wrote {summary.out_dir}"
        )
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
