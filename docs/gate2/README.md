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
