.PHONY: help setup test lint inspect-raw schema demo-data data data-demo web-dev web-build guard

help:
	@echo "setup        install engine and web dependencies"
	@echo "test         engine tests, lint and type-check, web tests"
	@echo "lint         lint and type-check only"
	@echo "schema       regenerate JSON Schemas and web types"
	@echo "inspect-raw  check the ezCSV files in data/raw"
	@echo "demo-data    write SYNTHETIC ezCSV-style files to data/demo (Test data)"
	@echo "web-dev      run the web app locally"
	@echo "guard        fail if raw satellite data could be published"
	@echo "data         run the pipeline on data/raw and write data/published"
	@echo "data-demo    run the pipeline on SYNTHETIC data into data/demo (Test data)"

setup:
	cd engine && uv sync
	cd web && pnpm install

guard:
	./scripts/check-no-raw-data.sh

lint: guard
	cd engine && uv run ruff check . && uv run ruff format --check . && uv run mypy
	cd web && pnpm lint && pnpm typecheck

test: lint
	cd engine && uv run pytest
	cd web && pnpm test

schema:
	cd engine && uv run flarewitness schema && uv run flarewitness outline
	cd web && pnpm gen:types

inspect-raw:
	cd engine && uv run flarewitness inspect ../data/raw

demo-data:
	cd engine && uv run flarewitness demo-data

web-dev:
	cd web && pnpm dev

web-build:
	cd web && pnpm build

data:
	cd engine && uv run flarewitness run --raw ../data/raw --out ../data/published

data-demo:
	cd engine && uv run flarewitness demo-run

# Copy a published data folder into the web app. Default is the synthetic demo run (Test data).
# After a real run, use: make web-data DATA_DIR=data/published
DATA_DIR ?= data/demo/published
web-data:
	rm -rf web/public/data && mkdir -p web/public/data
	cp -r $(DATA_DIR)/. web/public/data/
	cp data/reference/boundaries/rivers_bayelsa.geojson web/public/data/boundaries.json
