.PHONY: help setup test lint inspect-raw schema demo-data web-dev web-build guard

help:
	@echo "setup        install engine and web dependencies"
	@echo "test         engine tests, lint and type-check, web tests"
	@echo "lint         lint and type-check only"
	@echo "schema       regenerate JSON Schemas and web types"
	@echo "inspect-raw  check the ezCSV files in data/raw"
	@echo "demo-data    write SYNTHETIC ezCSV-style files to data/demo (Test data)"
	@echo "web-dev      run the web app locally"
	@echo "guard        fail if raw satellite data could be published"
	@echo "(make data arrives with the model, planned for 9 December)"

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
