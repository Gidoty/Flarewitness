# Gate 2: map, site report card, monthly chart (9 Dec build, done 8 Dec)

All figures on these screens come from the synthetic demo run and are labelled "Test data" on the page.
Real results replace them when `make web-data DATA_DIR=data/published` is run after the first real data run.

| Screen | Mobile 360 | Desktop 1280 |
|---|---|---|
| Home with map | `map-mobile-360.png` | `map-desktop-1280.png`, `map-desktop-selected.png` |
| Site report card | `site-mobile-360.png` | `site-desktop-1280.png` |
| Monthly chart | `chart-mobile-360.png` | `chart-desktop-1280.png` |

Checks (Playwright + axe, WCAG 2.2 AA tags): 0 violations on home and site pages in English and Pidgin, no horizontal
overflow at 360 px, no console errors. Map markers and zoom buttons are 44 px; markers closer than 44 px merge into a
numbered cluster so targets never overlap.

Budgets:
- First-load JS for the home page: about 162 kB gzipped (budget 160). The 6 kB growth is the filter, list and map loader.
- Map chunk (MapLibre, loaded after the page): 304 kB gzipped (budget 300), plus a 151 kB web worker. Loaded lazily.
- No third-party requests. The map background is the state boundary file, so there are no tile servers.

Not in this gate: evidence packet download (Saturday), witness data (Friday), operator figures (Friday).
Pidgin: map and site strings are English placeholders in `pcm.json` until the native reviewer sends wording.

## Changes after Gate 2 approval (8 Dec)

- The VNF licence notice shows only for real data. Synthetic data shows "Synthetic test data. Not derived from satellite observations." (engine `policy.notice_for`, enforced by the data contract).
- Demo run shows all four statuses: 9 burning as usual, 1 unusual drop, 1 possible unlit flare or venting (synthetic test witness reports), 1 not enough data.
- Diagonal TEST DATA watermark on the map and every site page while data is synthetic.
- Sites are named "Near <town>" when a gazetteer town lies within 25 km, with the site code beneath. The interim gazetteer is Natural Earth (68 Nigerian towns, 8 inside the region), so most sites still show their code. Village names need GeoNames `NG.txt` (blocked from the build machine; see `data/reference/gazetteer/README.md`).
- Engine fix: months before a site's first detection are no longer published, and no longer feed the baseline.
