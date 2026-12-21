# site/vendor — third-party files served by the site itself

Vendored on 2026-12-21 so the site never waits on another host (and works where a CDN is slow or blocked).
Files are byte-for-byte as published; the version is in the folder name, so a new version is a new folder
(and a new URL: no cache-busting needed).

| folder | what | from | licence |
|---|---|---|---|
| `three-0.170.0/build/three.module.js` | three.js r170 | npm `three@0.170.0` via cdn.jsdelivr.net | MIT (`three-0.170.0/LICENSE`) |
| `three-0.170.0/examples/jsm/…` | only the addons the pages import, and their own imports | same package | MIT |
| `lenis-1.1.13/lenis.min.js` | Lenis smooth scroll (UMD, `window.Lenis`) | npm `lenis@1.1.13` `dist/` | MIT (`lenis-1.1.13/LICENSE`) |
| `fonts/` | Inter Tight 300–600, Instrument Serif regular + italic, JetBrains Mono 400/500, Vazirmatn 300–700 (variable woff2) | Google Fonts css2, `display=swap` | SIL Open Font License 1.1 |

Fonts: only the `latin`, `latin-ext` and `arabic` subsets are kept (the site has no Cyrillic, Greek or
Vietnamese text); `fonts/fonts.css` is Google's stylesheet with the other subsets dropped and local `src` URLs.
The browser fetches a subset file only when the page shows a character in its `unicode-range`.

Adding a three.js addon: copy `examples/jsm/<path>` from the same version, check its `import` lines for files
not here yet, and add it to the `modulepreload` list in `site/index.html` if the hero needs it at load.
