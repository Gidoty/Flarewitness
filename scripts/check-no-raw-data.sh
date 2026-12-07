#!/usr/bin/env bash
# Fails if raw satellite data could reach the repository or the published site.
# Runs in CI and can be installed as a pre-commit hook: ln -s ../../scripts/check-no-raw-data.sh .git/hooks/pre-commit
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
fail=0

# 1. Nothing under data/raw may be tracked, except the .gitkeep placeholder.
tracked_raw=$(git ls-files data/raw | grep -v '^data/raw/.gitkeep$' || true)
if [ -n "$tracked_raw" ]; then
  echo "ERROR: tracked files under data/raw:"; echo "$tracked_raw"; fail=1
fi

# 2. No tracked CSV or JSON may carry Nightfire column names, except synthetic test files and this script.
pattern='(Lat_GMTCO|Lon_GMTCO|Temp_BB|Date_Mscan|Cloud_Mask)'
hits=$(git ls-files -- '*.csv' '*.csv.gz' 'data/published/**' 'web/public/**' \
  | grep -v 'SYNTHETIC_TEST_DATA_' | while read -r f; do
      [ -f "$f" ] && case "$f" in *.gz) zcat "$f" | head -c 4096 | grep -Eq "$pattern" && echo "$f";;
        *) head -c 4096 "$f" | grep -Eq "$pattern" && echo "$f";; esac
    done || true)
if [ -n "$hits" ]; then
  echo "ERROR: files that look like raw Nightfire records:"; echo "$hits"; fail=1
fi

[ "$fail" -eq 0 ] && echo "raw-data guard: ok"
exit "$fail"
