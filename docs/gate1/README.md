# Gate 1: design system and shell (7 December 2026)

Screenshots are taken from a production build at 360 px (phone) and 1280 px (desktop), device scale factor 2.

| File | What it shows |
|---|---|
| `home-mobile-360.png`, `home-desktop-1280.png` | Home shell with the honest "not published yet" state |
| `home-mobile-360-menu-open.png` | Mobile menu with language switch |
| `home-pidgin-mobile-360.png` | Pidgin (draft wording, native review due by 11 December) |
| `design-mobile-360.png`, `design-desktop-1280.png` | Design reference: tokens, type, buttons, scales, notices, loading and empty states |

## Measured

- axe-core (WCAG 2.0, 2.1 and 2.2 A and AA rules): 0 violations on all pages above.
- No horizontal scroll at 360 px. No interactive target under 44 by 44 px. Escape closes the mobile menu.
- Home page transfer: 222 KB (JS 156 KB gzipped, CSS 5 KB, fonts 50 KB).
- Token contrast is checked in CI (`web/tests/contrast.test.ts`, 24 cases).
- Discrepancy and status colours pass the CVD separation check (worst pair ΔE 14.7 under deuteranopia) and every class also has a shape and a text label.

## Known and deliberate

- Nav links to Report, Verify and About lead to pages built later this week.
- `/design` is an internal reference, marked noindex, and will be removed or protected before release.

## Fixes applied on 8 December

1. JavaScript: 169 KB down to 156 KB by removing the i18n client runtime (links and labels render on the server). A blank Next.js 16 page ships 137 KB, so 120 KB is not reachable with this framework. Budget corrected to 160 KB in `docs/PLAN.md`.
2. Fonts: 70 KB down to 50 KB by subsetting to the characters the site uses (`docs/FONTS.md`).
3. Desktop hero: static outline of Rivers and Bayelsa from Natural Earth (public domain). No data points.
4. Colours: the corroborated status is now purple `#5e2a8c`. The discrepancy ramp keeps its warm colours ending in rust `#8a3a10`. A test fails if any two scale colours match.
