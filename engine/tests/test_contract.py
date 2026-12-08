from __future__ import annotations

import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from flarewitness.cli import REPO_ROOT, write_schemas
from flarewitness.contract import SCHEMA_MODELS, WitnessSummary


def test_committed_schemas_are_current(tmp_path: Path) -> None:
    written = write_schemas(tmp_path)
    assert {p.name for p in written} == {f"{n}.schema.json" for n in SCHEMA_MODELS}
    for path in written:
        committed = REPO_ROOT / "engine" / "schemas" / path.name
        assert committed.exists(), f"run `uv run flarewitness schema` ({path.name})"
        assert json.loads(committed.read_text()) == json.loads(path.read_text())


def test_witness_counts_below_three_cannot_be_published() -> None:
    with pytest.raises(ValidationError):
        WitnessSummary(reports=2, unlit=1, smell=0, black_smoke=0, loud=0)


def test_licence_notice_file_matches_policy() -> None:
    from flarewitness.policy import LICENCE_NOTICE, LICENCE_NOTICE_SHORT

    committed = json.loads((REPO_ROOT / "engine" / "schemas" / "licence-notice.json").read_text())
    assert committed == {"full": LICENCE_NOTICE, "short": LICENCE_NOTICE_SHORT}
