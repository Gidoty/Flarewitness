# FlareWitness engine

Python package that ingests satellite detections, runs the reconciliation and writes versioned JSON that the web app reads.

```
make -C .. setup      # install
make -C .. test       # pytest, ruff, mypy
uv run flarewitness schema      # write JSON Schemas to engine/schemas/
uv run flarewitness demo-data   # write SYNTHETIC ezCSV-style files (Test data) to data/demo/
```

Raw Nightfire files live in `data/raw/` (gitignored) and are never published. See `docs/PLAN.md` and `docs/DATA_SOURCES.md`.
