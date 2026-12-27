# Website

The Wikae website: a homepage, a developers page, a download page and the sync, support, terms and privacy pages, built into `site/dist` as plain static files for GitHub Pages.

Only the demo types listed in `public-content.ts` may ship in `decks/` and `src/type-assets/`. The build rejects other demos and assets before copying files. Keep local backups outside the public repository.

```sh
npm run build        # the web app; the site copies its card runtime and editor kit
npm run site         # builds site/dist
npm run site:serve   # http://127.0.0.1:4620/wikae/, served the way GitHub Pages serves it
```

The homepage and the developers page run real card types from `types/` and `examples/showcase/`: `build.ts` turns each type into a frame document with the same `cardFrame()` the server uses, and the page runs the type's `prepare` and `grade` scripts with the sandbox's own prelude (`std`, seeded `rng`). The review chart runs the real scheduler (ts-fsrs) with Wikae's deadline rule. Daily portions are always given in whole pages and lines, fifteen lines to a page, never as decimals. The khatma planner's arithmetic lives in `src/assets/plan.js`, and the build fails if it disagrees with `src/core/khatma.ts`.

The download buttons ask GitHub for the latest release. When it has no installers, the pages lead with the install from source; once installers are attached, they switch by themselves.

| | |
|---|---|
| `src/` | pages, styles and scripts; `{{VERSION}}` is filled from package.json |
| `pages/` | the shared header and footer, and the pages that are filled into `layout.html` |
| `build.ts` | copies `src/`, the card runtime and vendor files, writes the card frames and `data.js` |
| `tools/capture.sh` | regenerates the app screenshots from a demo collection (`tools/demo-db.ts`, `tools/shots.json`) |
| `tools/shots-quran-*.json` | the Quran and khatma screenshots, light and dark, taken with `tools/shoot.mjs` |
| `film/` | the film: `film.html` draws it on a canvas, `node site/film/render.mjs` renders the wide and tall cuts in both languages with the sound from `sound.mjs`: the nasheed in `film/nasheed.m4a` (or a synthesized hum when that file is absent), the effects in `film/sfx` (Pixabay Content License); neither is in the repository, so add `chime`, `click-soft`, `pop`, `whoosh-cinematic` and `whoosh-short` (`.mp3`) to `film/sfx` before mixing, and recitations from everyayah.com. The nasheed and the effects stay off while the Quran is recited. Drawing and sound read the same timetable in `film.html`, so move an event there and its sound follows. `--sound` replaces only the sound (needs ffmpeg and a connection) |
| `tools/listen.mjs` | downloads the recitation clips from everyayah.com, with word timings from quran.com, and writes `listen.json` and `readings.json` with their waveforms |
| `tools/packs.mjs` | takes the shelf's lines from the Market packs into `packs.json` (needs a checkout of the Market repository) |
| `tools/terminal.sh` | records the agent session and the AI-grading sample with real commands (needs an AI key) |
| `seo.ts` | titles, descriptions, share tags, structured data and the sitemap for every page. Bilingual pages are built twice, `download.html` and `download.en.html`, so previews and search engines get the right language |
| `tools/og/og.html` | the share images (`?lang=en` for the English one) and the PNG icons, rendered with `node site/tools/shoot.mjs file://$PWD/site/tools/og/ site/src/assets site/tools/og/shots.json` |
| `tools/check.mjs` | loads a page in headless Chromium, scrolls it, reports errors and overflow, saves screenshots |
| `tools/interact.mjs` | plays the hero field, the film and its sound, the six card types, the recitation clips, the planner, the app tour, the shelf and the developers gallery with real clicks |

The tools need Chromium (`CHROME` overrides the binary) and ImageMagick.

## Styles

The site is black and white like the app, using its Midnight and Daylight themes; colour only marks right, wrong and late. `core.css` holds the fonts, colors, header, footer and buttons for every page. `home.css` is only for the homepage; the other pages also load `site.css`.

## Checking a change

Build the site, then run `tools/check.mjs` on `index.html` at 320, 390 and 1440, `download.html` at 1440 and `sync.html` at 390, as the Pages workflow does. Also answer each card type, move the planner and exam sliders, and switch language and theme. Full-page captures stretch anything sized by the window height, so judge spacing at a real window size.
