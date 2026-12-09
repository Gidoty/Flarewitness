# FlareWitness: Project Brief for Claude Code

This file is the standing brief for every Claude Code session in this repository. Read all of it before doing anything.

## Status

- Phase: **build**. The plan in `docs/PLAN.md` was approved on 7 December 2026.
- Live deadline: 14 December 2026. Build in small steps; after each completed step, commit with a clear message and push directly to `main`.
- Show the owner the UI (screenshots) at each gate in `docs/PLAN.md` section 5.

## Owner decisions (7 December 2026)

- D1 to D6 approved as written in `docs/PLAN.md`. D5: the owner will ask EOG in writing about publishing derived data.
- D7 changed: use the Supabase **free tier** with a scheduled daily keep-alive (GitHub Actions). Upgrade only if needed later.
- Witness locations are never stored finer than site level. Site centroids snap to 0.01°.
- Satellite flag is the main map signal. "No operator figure published" is a neutral class. Never invent or estimate operator figures. The owner will send official sources.
- The privacy notice is labelled a **draft for legal review**. The site never claims NDPA compliance.
- Supabase and Vercel projects: free tiers only.
- Open question for the owner: whether the Academic Licence allows publishing derived monthly data under CC BY 4.0 (which permits commercial reuse). Monthly aggregates are no longer published (Amendment 3). Until answered, `DATA_LICENCE.md` says the licence of derived data is subject to the VNF Academic Licence.

## Amendment 1 (7 December 2026): data sources

These points override the brief below wherever they conflict.

1. **Primary satellite source: VIIRS Nightfire** from the Earth Observation Group (EOG), Payne Institute, Colorado School of Mines. Access is applied for. Until full access is approved, only the **ezCSV** files can be downloaded, so the data pipeline is designed for the ezCSV format first.
2. **Backup source: NASA VIIRS near-real-time active fire data** (free Earthdata Login). It is built to detect wildfires. It shows where and when a flare is burning, but it does not give flare temperature or gas volume. Use it only as a fallback, and label it clearly in the app as a **lower-detail source**.
3. **Publication limit.** Until EOG confirms that we may publish derived data, the app publishes **only our own derived scores and flags, never the raw Nightfire records**.

## Amendment 2 (8 December 2026): VIIRS Nightfire Academic Licence (26 January 2026)

These rules are licence conditions. They override the brief and the plan wherever they conflict. Code enforces them in `engine/src/flarewitness/policy.py`; do not work around that file.

1. **No volume or CO2 estimates for the current or previous year**, unless EOG has already published that year at https://eogdata.mines.edu/products/vnf/global_gas_flare.html. Public volume output is **disabled by default**. Show detection-based figures only. Because the discrepancy score compares a satellite volume estimate with an operator figure, it is volume-based and falls under this rule: it may be shown only for years that pass the same test.
2. ~~Never publish temporal profiles shorter than weekly; monthly only.~~ **Superseded by Amendment 3**: monthly aggregation is not allowed; nightly data only as server-rendered images.
3. **Never expose raw VNF records** in any machine-readable or bulk-downloadable form. Superseded by Amendment 3: no monthly aggregates; derived flags and images only.
4. **Every chart, map and packet carries this exact notice:** "This product was made utilizing VIIRS Nightfire (VNF) nightly data produced by the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines." Where space is tight, use: "Source: VIIRS Nightfire, Colorado School of Mines." The footer uses the full notice. The text is not translated.
5. **Never use the names of EOG or the Colorado School of Mines in a way that implies endorsement.**
6. **The About/Method page cites** Elvidge et al. (2013) Remote Sensing 5(9):4423-4449 and Elvidge et al. (2016) Energies 9(1):14.

## Amendment 3 (9 December 2026): EOG reply on monthly aggregation

EOG replied in writing on 9 December 2026: "Monthly aggregation is not allowed. Nightly data is okay to publish but in a non-downloadable format." These rules override Amendment 2 rules 2 and 3 and the brief wherever they conflict. Code enforces them in `engine/src/flarewitness/policy.py` (`MONTHLY_AGGREGATION_ALLOWED = False`, `EOG_REPLY_DATE`).

1. **No monthly (or weekly, or any multi-night) aggregates of VNF data** anywhere: site, data files, packets, docs. No monthly rates, intervals, charts or tables.
2. **Nightly data may be shown only as pictures.** Each night per site is `detected`, `not detected on an observable night`, or `not observable` (cloud or no pass). The timeline and the map status are drawn on the server and sent as PNG images. No JSON endpoint, file or script in the browser carries VNF-derived values.
3. **Flags come from runs of nights.** A site is flagged when it is not detected on N consecutive observable nights (N = `run_min_nights` = 7, documented in `docs/METHOD.md`) after a baseline of usual burning. Corroboration needs at least 2 witness reports of an unlit flare inside the run window.
4. **Two data trees.** `web/public/data` is public and holds the site catalogue, sources, manifest and packet zips. It never holds VNF-derived keys. `web/server-data` holds nightly states, is read only by server code and is never under `public/`. Real nightly files must not be committed to the public repository (`scripts/check-no-raw-data.sh` enforces this).
5. **Evidence packets.** Anything derived from VNF appears only in the PDF. The zip holds witness counts (by month, since those are not VNF data), method text, model version, parameters and hashes. Never VNF values.
6. **Witness counts may stay as data.** Counts under 3 are hidden.
7. The licence notice stays on every chart, map, image and packet. The footer keeps the full text.

## The original brief (text unchanged)

### What we are building

FlareWitness is open-source public-interest software that lets people living beside oil-field gas flares in the Niger Delta check, site by site, what operators report about flaring and methane. It combines three sources of evidence:

1. Operator or regulator figures, where they are public.
2. Satellite heat detections from VIIRS Nightfire.
3. Reports from trained community witnesses, collected on low-cost phones.

The key new idea: a flare that goes out and vents raw methane gives off no heat, so satellites record it as an improvement. Residents see, smell and hear it. FlareWitness captures that and flags it.

This prototype supports an application to the Mozilla Foundation Fellowship 2027–2028 (Independent track, Hard infrastructure). Reviewers will open the live link. It must look and work like a finished public product.

### Who it is for

- Primary users: residents of host communities in Rivers and Bayelsa States, many on low-end Android phones, slow or no data, some who prefer voice to typing.
- Secondary users: journalists, civil society groups, lawyers, regulators (NUPRC, NOSDRA), researchers.

### Prototype scope (live by 14 December 2026)

1. **Community map (home).** Flare sites in Rivers and Bayelsa from VIIRS Nightfire data, coloured by discrepancy level. Filter for "possible unlit flare / venting". Clear "estimate, not verified" labelling.
2. **Site report card.** Nightly satellite timeline (image), operator-reported figure where public, witness reports, discrepancy score, and a download button for the evidence packet.
3. **Witness report (mobile).** Offline-first. English and Nigerian Pidgin. Fields: flare lit or unlit, smoke colour, smell, noise, time, optional photo, optional voice note. Anonymous by default. Queued offline and synced later.
4. **Evidence packet.** One-page PDF plus a zip with the data, model version, parameters and a re-run command.
5. **Verify page.** Anyone uploads a packet; the browser computes its SHA-256 hash and checks it against the public append-only log.
6. **About / Method page.** Plain-language method, every assumption listed, data sources credited, limits stated honestly.

### Suggested stack (propose changes if you see better options)

- Frontend: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, MapLibre GL (open source maps, no Google Maps).
- Engine: Python package (`engine/`) that ingests data, runs the reconciliation, and writes versioned JSON outputs the frontend reads.
- Storage: Supabase (Postgres) for witness reports and the hash log.
- Offline: service worker with a local submission queue.
- Hosting: Vercel. Repository on GitHub with CI (lint, type-check, tests).
- Licences: MIT for code; CC BY 4.0 for data we create, subject to source-data licences.

### Non-negotiable standards

**Quality.** Global standard in every detail. Nothing may look unfinished, careless or templated. Use a consistent design system: type scale, spacing scale, colour tokens, one icon set. Use real empty, loading and error states. No placeholder lorem ipsum anywhere.

**Design direction.** Calm, credible and journalistic, at the level of Global Forest Watch or Our World in Data. Use a colour-blind-safe discrepancy scale, and keep red sparing. Mobile-first. Must work on a low-end Android phone over a slow connection: small bundles, lazy-loaded map, images compressed.

**Accessibility.** WCAG 2.2 AA. Keyboard navigable. Screen-reader labels. Minimum 44px touch targets.

**Data honesty.**

- Never invent data.
- Demo or test witness reports must be visibly labelled "Test data".
- Every estimate shows its uncertainty.
- Every number links to its source.

**Legal and safety.**

- Discrepancies are estimates, never accusations; no language implying wrongdoing by a named company.
- Operator names appear only as they appear in official public data.
- Witness identities are never published.
- Displayed locations are coarsened to roughly 1 km.
- Show a consent screen and a privacy notice compliant with the Nigeria Data Protection Act 2023.

**Engineering.** Typed code, tests for the engine, clear README, reproducible pipeline (`make data`, `make test`), no secrets in the repo, environment variables documented.

### Out of scope

- No blockchain, tokens or cryptocurrency. The public log is a simple append-only table of SHA-256 hashes.
- Do not import code or text from any other project of mine. FlareWitness is a new, standalone codebase.
- No user accounts for witnesses.

### How to start

1. Read this brief.
2. Propose the repository structure, data model, page map and a day-by-day build plan to 14 December.
3. Wait for my approval before writing code.
4. Then build in small, reviewed steps, and show me the UI at each stage.
