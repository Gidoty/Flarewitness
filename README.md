# FlareWitness

Open-source public-interest software that lets people living beside gas flares in the Niger Delta check, site by site, what operators report about flaring and methane. It puts three kinds of evidence side by side: operator or regulator figures where public, satellite heat detections (VIIRS Nightfire), and reports from trained community witnesses.

**Every figure is an estimate, not verified.** FlareWitness never accuses anyone of wrongdoing. See `docs/PLAN.md` for the method, data model and build plan, and `CLAUDE.md` for the project brief.

**Live site:** https://flarewitness.vercel.app (demo mode: synthetic test data).

## Status

Prototype in active build for 14 December 2026. Gate 1 (design system and shell) is done. See `docs/PLAN.md` section 5.

## Quick start

Requires Node 22 with pnpm, Python 3.12+ with [uv](https://docs.astral.sh/uv/), and make.

```bash
make setup      # install engine and web dependencies
make test       # lint, type-check, engine and web tests
make web-dev    # run the site at http://localhost:3000
make help       # all targets
```

## Layout

| Path | What it is |
|---|---|
| `engine/` | Python package: ingest, model, packets. Writes versioned JSON. |
| `web/` | Next.js site (App Router, TypeScript, Tailwind). English and Nigerian Pidgin. |
| `supabase/` | Database migrations: witness reports, aggregate view, hash-chained append-only log. |
| `data/raw/` | Raw satellite files. **Gitignored. Never published.** |
| `data/published/` | Derived scores and flags only. |
| `docs/` | Plan, data sources, method. |

## Data policy

- Raw VIIRS Nightfire records are never committed or published. `scripts/check-no-raw-data.sh` enforces this in CI.
- We follow the VIIRS Nightfire Academic Licence: no monthly aggregates (EOG, 9 December 2026), nightly data only as server-rendered images, no flared-volume or CO2 estimates for the current or previous year, and the source notice on every chart, map and packet. Rules and code enforcement: `docs/DATA_SOURCES.md`, `engine/src/flarewitness/policy.py`.
- FlareWitness is independent. It is not endorsed by the Earth Observation Group or the Colorado School of Mines.
- Test fixtures are synthetic and labelled `SYNTHETIC_TEST_DATA`.
- Operator names appear only where an official public dataset names that exact site.

## Environment variables

All variables are listed with comments in `.env.example`. Never commit real values.

## Licences

Code: MIT (`LICENSE`). Data we create: CC BY 4.0, subject to source licences (`DATA_LICENCE.md`).
