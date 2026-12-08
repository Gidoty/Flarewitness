# Fonts

Three self-hosted WOFF2 files, 50 KB in total (budget 60 KB), loaded with `next/font/local` in `web/app/[locale]/layout.tsx`.

Subset with fonttools (`pyftsubset`) from the `@fontsource/inter` and `@fontsource/source-serif-4` latin files:

```
--unicodes=U+0020-007E,U+00A0-00FF,U+00B7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2022,U+2026,U+2192,U+2212
--layout-features=kern,liga,calt,ccmp,locl,mark,mkmk,tnum,case --flavor=woff2 --no-hinting --desubroutinize
```

Characters outside this set (for example Yoruba or Igbo letters with dot-below marks in a place name) fall back to the system font.
If a site or place name needs more glyphs, widen the set and re-run. Both families are SIL OFL 1.1.

To regenerate: install `@fontsource/inter` and `@fontsource/source-serif-4` temporarily, run the command above with `pyftsubset` (`uv run --with fonttools --with brotli pyftsubset ...`) and copy the results to `web/app/fonts/`. The packages are not kept as dependencies, so no unused font files ship.
