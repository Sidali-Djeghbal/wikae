# Changelog

## [2.11.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.10.2...v2.11.0) (2026-12-27)


### Features

* add progressive market media batches, random study ordering, and market cover fallback ([781209a](https://github.com/Sidali-Djeghbal/wikae/commit/781209a732b9c329e6e734065867afbbb2655cac))
* **core,cli,server:** add Khatma planner, Quran mastery APIs, and riwayah launch preferences ([28b9e44](https://github.com/Sidali-Djeghbal/wikae/commit/28b9e449b0a3e4272a27685fbc5cddb14089c212))
* **site:** add per-language pages, share images and structured data ([82e5120](https://github.com/Sidali-Djeghbal/wikae/commit/82e512052d4e336267fbed8a6bc6b4c54626272c))
* **site:** redesign the share images around the logo and the app ([5a1b0a4](https://github.com/Sidali-Djeghbal/wikae/commit/5a1b0a4082df5362706f1b6a75c5ad83d473d380))
* **site:** redesign the website with a new film, live cards and recitations ([8d3155b](https://github.com/Sidali-Djeghbal/wikae/commit/8d3155b1bc95f17efeb61fedcfd41148dee53746))
* **types,runtime:** add five Quran mastery card types and external reference support ([8434722](https://github.com/Sidali-Djeghbal/wikae/commit/8434722638a80be0b101b88d52609b914548fe1b))
* **web:** add Quran and Khatma workspace and per-launch riwayah selector ([16c22d7](https://github.com/Sidali-Djeghbal/wikae/commit/16c22d747d45a8d29d91f084f0cf6552f13de68b))


### Bug Fixes

* **browser:** add missing node shims for mobile build ([383b3e4](https://github.com/Sidali-Djeghbal/wikae/commit/383b3e405ab4497cf0fd0f0f1f6e73bf694cf74b))
* **khatma:** track rebalance baseline in progress ([e39fb29](https://github.com/Sidali-Djeghbal/wikae/commit/e39fb29ccb0b672b2a2bd5bab62e33beec0563cd))
* **khatma:** use local study day for today and streaks ([0fe7af0](https://github.com/Sidali-Djeghbal/wikae/commit/0fe7af0c2c021df9daf5b6e6277254f2f7241fe6))
* **quran:** show the daily portion in pages and lines ([ebd97d5](https://github.com/Sidali-Djeghbal/wikae/commit/ebd97d56901e52619d76acd573bc0a3bba63d78a))
* **showcase:** correct the Warsh readings of ad-Duha 4 ([6577903](https://github.com/Sidali-Djeghbal/wikae/commit/6577903351b4220d5d901548629df5090146229a))
* **sync:** sync khatma plans and exam history ([9b78cd3](https://github.com/Sidali-Djeghbal/wikae/commit/9b78cd3940500aa453e4f76b2e5a24628f853b8f))
* **web:** download packs through authenticated fetch ([d556547](https://github.com/Sidali-Djeghbal/wikae/commit/d556547dd1ce7b20621499a30d827e4168412d14))

## [2.10.2](https://github.com/Sidali-Djeghbal/wikae/compare/v2.10.1...v2.10.2) (2026-11-23)


### Bug Fixes

* allow headless Chrome DevTools websocket in CI ([80e9f53](https://github.com/Sidali-Djeghbal/wikae/commit/80e9f53f0696eaa1212d0d17d3c5b16953ea277d))
* bind Chrome DevTools to loopback in site checks ([2baad52](https://github.com/Sidali-Djeghbal/wikae/commit/2baad528cc518df5364add4bf688c76e56d9c4d7))

## [2.10.1](https://github.com/Sidali-Djeghbal/wikae/compare/v2.10.0...v2.10.1) (2026-11-23)


### Bug Fixes

* wait for a DevTools page target in site check ([9ff1a98](https://github.com/Sidali-Djeghbal/wikae/commit/9ff1a98271ec47260514b608bbf465f771957bb9))

## [2.10.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.9.0...v2.10.0) (2026-11-23)


### Features

* add promotional film assets and improve terminal text rendering ([488d8ca](https://github.com/Sidali-Djeghbal/wikae/commit/488d8cafbd5324934a65e492f2b30cc35c3277d7))
* rebrand to Wikae, complete audit fixes, and improve the website ([6ded382](https://github.com/Sidali-Djeghbal/wikae/commit/6ded382cbb5fc98b67768ec2d43fa7271a51e6c4))


### Bug Fixes

* enforce LTR direction and prevent translation on terminal elements ([a12fe1f](https://github.com/Sidali-Djeghbal/wikae/commit/a12fe1f9e4922da0e076746e6a42ff070339d755))
* find the market folder under its new name and publish to wikae-market ([7c9634f](https://github.com/Sidali-Djeghbal/wikae/commit/7c9634f09a017d3065c2dbb5d894fc07ed33296a))

## [2.9.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.8.0...v2.9.0) (2026-11-12)


### Features

* add animation timing variables and reveal variants to site styles ([9b42df5](https://github.com/Sidali-Djeghbal/wikae/commit/9b42df55fe3dae39464cdc3b443715d6bcb791fd))
* add auto-hiding navbar and improve RTL language support across runtime and site ([66fe9c1](https://github.com/Sidali-Djeghbal/wikae/commit/66fe9c1a4732244b248bf78579e98b214f021847))
* add live reload support and update terminal component styles ([e291acb](https://github.com/Sidali-Djeghbal/wikae/commit/e291acb56053b3aa8fe38730995b3dd2f2639c9a))
* add RTL support for hero underline animation and update feedback handling ([e1f866f](https://github.com/Sidali-Djeghbal/wikae/commit/e1f866f47f56ce850eccf3a336b0d4f507252673))


### Bug Fixes

* reverse slider gradient direction for RTL layouts ([4c54d30](https://github.com/Sidali-Djeghbal/wikae/commit/4c54d30a948ca5e7022da181c3f119e2c285c088))
* update heading text in index page ([a16a034](https://github.com/Sidali-Djeghbal/wikae/commit/a16a0349cbdcf7d9eec2f7e2c26cb57562c699bc))
* use CSS variable for border-radius in quran-mutashabihat style ([12ccd52](https://github.com/Sidali-Djeghbal/wikae/commit/12ccd524a9e7bf33d3120392af645fc3d54d83bf))

## [2.8.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.7.0...v2.8.0) (2026-11-12)


### Features

* add internationalization support and language toggle to site ([26381c4](https://github.com/Sidali-Djeghbal/wikae/commit/26381c49565fb26ba2c29f792dcb7354262e12af))
* enhance feedback generation for Arabic text by allowing unvocalized answers and providing educational references ([83d8d1d](https://github.com/Sidali-Djeghbal/wikae/commit/83d8d1d7d743429d021a338e52a8dc4ead13f596))
* inline media assets in market submissions and update market UI and hints ([7c4287b](https://github.com/Sidali-Djeghbal/wikae/commit/7c4287b4d42430f6514261c28c86cf7a9515e724))
* **market:** verify entry sha256 and byte count on install ([6bf24d9](https://github.com/Sidali-Djeghbal/wikae/commit/6bf24d97ee1f60881ed3413e6532c0e4e4c54278))
* update showcase content with Quranic examples and add logo assets ([3109899](https://github.com/Sidali-Djeghbal/wikae/commit/310989937b7b0f8992a9b7ccb10d20f51bdba2e6))


### Bug Fixes

* improve normalization function for name comparison ([ab1c6ab](https://github.com/Sidali-Djeghbal/wikae/commit/ab1c6abbb670aee930e8a744f1528297a7b5ed57))

## [2.7.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.6.0...v2.7.0) (2026-10-31)


### Features

* **site:** update branding to Wikae Islamic project with dark/light mode toggle ([c000dbf](https://github.com/Sidali-Djeghbal/wikae/commit/c000dbf677344101a8524f5c004d3f26d16b603d))

## [2.6.0](https://github.com/Sidali-Djeghbal/wikae/compare/v2.5.0...v2.6.0) (2026-10-31)


### Features

* add Arabic language and RTL support ([b9483fe](https://github.com/Sidali-Djeghbal/wikae/commit/b9483fe9a0495815df7ac84f883ab1e7b5e9ad35))
* add item generation command, UI support, and Groq integration ([650dd65](https://github.com/Sidali-Djeghbal/wikae/commit/650dd65981335ac2317c6a060b000c55a558ea88))
* add local fallback for market file reading and create islamic market build script ([a1b6772](https://github.com/Sidali-Djeghbal/wikae/commit/a1b6772adc99d4c0b0e45c648b2fed5d85c4c720))
* add local-only type folder defaults to exclude from sync outbox ([c3600c6](https://github.com/Sidali-Djeghbal/wikae/commit/c3600c6aeca57239d85f584926057baea32fbd44))
* add mutashabihat editor and model support ([1c20981](https://github.com/Sidali-Djeghbal/wikae/commit/1c20981daa88dd34d4d6bf235ffb4d4ccc95f732))
* add quran mutashabihat card type with arabic text normalization ([ae4620a](https://github.com/Sidali-Djeghbal/wikae/commit/ae4620aea2410866a584444f195687f91e6a043e))
* **ci:** add release-please workflow and update desktop release configuration ([cc4c282](https://github.com/Sidali-Djeghbal/wikae/commit/cc4c282692e74b4f15656a4de0b388f9eb27173b))
* **desktop:** configure standalone platform assets with Wikae branding ([945a605](https://github.com/Sidali-Djeghbal/wikae/commit/945a6059491d5a322a2f024797b6ca6a7230a723))
* update market data and UI components with new banner asset ([c53c25f](https://github.com/Sidali-Djeghbal/wikae/commit/c53c25f7e27b99bc0015f2862d7cc56cba6e8afc))


### Bug Fixes

* banner asset paths and dimensions ([77cd102](https://github.com/Sidali-Djeghbal/wikae/commit/77cd102fe612bba450e869fb31afbb6c9a6747f7))
* **ci:** remove invalid package-name input from release-please action ([7475966](https://github.com/Sidali-Djeghbal/wikae/commit/7475966fe894ad2a2d4189101bf0ca70bf9d1d01))
* **test:** use MARKET_REPO constant in market publish test ([5247831](https://github.com/Sidali-Djeghbal/wikae/commit/524783131c6dfda3abaeed7f4663086784be0306))

## 2.5.0

- **Etude for desktop**: a real app for Mac, Windows and Linux, with nothing else to install. Mac: a .dmg for Apple Silicon or Intel (the 2.4.0 and 2.4.1 Mac downloads didn't start; this replaces them). Windows: an installer that needs no administrator. Linux: .deb, .rpm or AppImage. The collection stays in `~/.etude`, shared with the `etude` command and agents; the app reuses an `etude serve` already running for the same collection, and the engine it starts answers only its own window. Windows and the AppImage update themselves (in the background, installing when you restart or quit); the Mac app and the .deb and .rpm show a link to the new version for now. Settings → Desktop app installs the `etude` command (the Linux packages install it as `/usr/bin/etude`), running the app's own engine. Thanks to Victor Bonato.
- Much faster with a big collection. Decks, Stats and Card types load several times faster, and Settings opens at once: Clean up checks when you press **Check now**. Sync no longer freezes the app every few minutes: it rebuilds the collection only when another device sent changes, and reads only media files that changed. Thanks to Victor Bonato.
- Windows fixes: the app's scripts, styles and card media load, folder sync writes its files (their names had colons, which Windows forbids; they now use `~` everywhere, so a device on 2.4 sees files from 2.5 only after updating), and a git install updates itself. Thanks to Victor Bonato.
- `etude serve --token` works on every screen (Sync, account and onboarding didn't send the token), and a server on localhost refuses foreign host names even with a token.
- In the desktop app, Sync's folder field has a **Choose…** button.

## 2.4.1

- Etude is now licensed under the GNU AGPL-3.0 (it was MIT up to 2.4.0). A commercial license is available at hello@etude.study; contributions are made under the CLA in CLA.md, and the name and logo follow TRADEMARK.md.
- First-run setup: choose how much you want to tinker, whether to use AI and which accounts you have (ChatGPT sign-in, OpenRouter or OpenAI key with a live test), how to sync, and a first deck. Existing collections skip it.
- Etude Sync signs in with a 6-digit code from the email (onboarding, Settings, CLI); the link in the email still works. Subscribing (yearly or monthly) happens inside the setup, and Etude moves on by itself once Sync is active.
- Sync waits out 429 Too Many Requests instead of failing, shows progress, transfers media in parallel, syncs media edits both ways, handles media names with spaces and accents, and Settings → Sync shows a single error.
- Decks: right-click a deck row for its menu (Move to, Rename, Archive, Delete).

## 2.4.0

- Etude Sync: end-to-end encrypted sync across your devices, as a subscription (US$5 a month or US$40 a year, 1 GB) bought on etude.study and handled by Polar. Settings → Account signs you in by email link; Settings → Sync sets up the vault (password and recovery key), pushes and pulls in the background, and merges changes from several devices without losing reviews. A shared folder works as a free transport, and the server is open source for self-hosting.
- Etude runs entirely in the browser (SQLite in WebAssembly, saved on the device) and as phone apps for iOS and Android.
- Score, a phone layout of its own: a floating tab bar with Ask Etude beside it, thumb-reach study controls, focus mode that gives the card the whole screen, and a + menu beside Check with a scratchpad you can draw on over the card, with pinch zoom.
- Adaptive decks (optional): card types can adapt each showing to the learner, with adaptive pace, levels, placement ("Find my level") and per-skill estimates, without confusing FSRS. Thanks to Victor Bonato.
- A grader can ask for another try with a hint instead of marking the answer wrong. Thanks to Victor Bonato.
- A card type can pick its own scheduler for decks that don't set one (a typing test runs as a drill anywhere). Thanks to Victor Bonato.
- Card preferences: card types can remember small settings per type (etude.prefs, etude.setPref). Thanks to Victor Bonato.
- Market product pages with a screenshot and video gallery; account, Library and Selling screens for the paid Market (opening later).
- Deck archive, confirmed deck deletion, daily new-card limits per face, deleting a type together with its items, and cleaning up leftover cards and unused media.
- Security: Markdown sanitized with DOMPurify, Content-Security-Policy on the app and card frames, foreign Host headers refused, Anki decompression capped, and Ask Etude can't redirect AI providers or write files.
- Faster saves (SQLite synchronous NORMAL with WAL).

## 2.3.0

- Image occlusion, a built-in card type. Drop, paste or pick an image (a diagram, a slide, an atlas page), drag boxes over the parts to hide and name them; every box, or group of boxes, becomes its own card. On the card you type the name under the image and the box opens with its name; small typos pass, another box's name never does (the feedback tells you which part you named), and an empty answer shows it. Pinch, Ctrl + scroll or double-click zooms big images. The editor has move, resize, duplicate, nudge, group, undo and redo, and works with touch. Boxes without a label are revealed and self-graded. Anki imports convert the built-in Image Occlusion notetype and the Image Occlusion Enhanced add-on (as self-graded boxes: Anki doesn't store names). CLI: `etude occlusion add <image> --box "x,y,w,h=Label" [--px]`; API: `POST /api/occlusion`. The Showcase gains a Gray's Anatomy heart.
- Packs can carry their own images: an item field holding a base64 `data:` URL is copied into media on import.
- Search that finds the card you meant. Lists show a readable title for every item (a type can pick it with **List title**, `titleField`), free text ignores case in every script (über finds Über) and skips markup, field names and media file names, `name:value` searches one field (`name:` alone finds it empty), and a new **Best match** order, now the default in Browse, the deck page and `etude search`, puts items whose title is the word first. Existing collections are indexed on first open. Thanks to Victor Bonato.
- Suspend while practicing, as in Anki: `@` suspends the current card, `!` its whole note, with Undo in the toast and a ⏸ menu in the header. Undo leaves cards that were already suspended alone. CLI: `etude card suspend|unsuspend --note`. Thanks to Victor Bonato.
- ← and → move between cards in Watch even when focus is inside the card.
- Fix: saving a type in the type editor no longer drops its demo, metrics, verdict setting or field languages.

## 2.2.0

- **Ask Etude**, an assistant inside the app. The round button in the bottom-right corner (or Ctrl/⌘+J) opens a chat on the right that can do anything the CLI can: make a deck from attached notes or PDFs, move and rename decks, switch or install themes, import Anki packages. It uses your configured AI (ChatGPT plan, OpenRouter or a custom endpoint) and you pick the model per chat. Deletes and other destructive commands wait for **Allow**, and every reply that changed something has **Undo these changes**. CLI: `etude agent ask|list|show|undo|delete|models`; API: `/api/agent/*`. See docs/agent.md.
- Pluggable schedulers. FSRS stays the default, and a deck can pick another scheduler in its Options (or `etude deck set "Deck" scheduler=drill`). **Drill** is for skills you train and measure: no rating buttons, the card comes back as many times a day as you set, **Go again** starts another run, and Stats charts every result (WPM, accuracy… from the type's new `metrics`). **Leitner boxes** ship too, and you can write your own as a small `schedule.js` that gets the grade's details and returns the next due date. Switching schedulers replays the review history. CLI: `etude scheduler list|show|export|import|validate|reset|delete`; API: `/api/schedulers`. See docs/schedulers.md.
- Updates have a clearer home. When this install is behind, an **Update Etude** button appears at the bottom of the sidebar (an icon with a dot when the sidebar is collapsed, a dot on Settings on phones) and opens the list of changes with **Update**. When it's current the corner stays empty. Settings now opens with **About**: version, update status, **Check for updates** and links. The corner pill from 2.1.0 is gone.
- Move a deck anywhere: drag it onto another deck or between rows, or use **Move to…**, **Move up a level** and **Make it a deck of its own** from its ⋯ menu; a toast offers Undo. CLI: `etude deck move <deck> <parent>|--top`; API: `POST /api/decks/move`.
- Card types can ship asset files (3D meshes, data) once with the type instead of inside every card: `assets/` in a type folder, `etude.asset(name)` in card code, served from `/type-assets/` with long caching. Packs, the Market and type export/import carry them.
- A card type can hide the verdict and feedback after an answer (Grader tab, **Show the verdict and feedback**), for skill cards like typing tests; the score is still recorded.
- Stats follow each deck's scheduler: retention and the forecast count FSRS cards, drill runs are counted apart, and a **By scheduler** panel summarises each one.
- Decks shows each deck's total card count, and **Study** is now **Practice** throughout.
- Fixes: an Anki template gated on a media-only field still makes its card; `etude market check` starts the sandbox before checking card types.

## 2.1.0

- Update from GitHub in one click. A small control in the bottom-right corner of Decks shows a check mark when Etude is current and a pink **N updates** when the repository has new commits; its popover lists them and **Update** pulls, reinstalls dependencies when they changed, rebuilds the app and restarts it. It refuses when the checkout has local changes or commits of its own. Installs that aren't a git checkout (the Mac app, npm) show the latest release with a link instead. CLI: `etude update`, `etude update --check`; API: `GET/POST /api/update`.
- Study ahead: a deck with nothing due gets **Ahead** on Decks and **Study ahead** on its page and on the All done screen. Every card in scope, soonest due first, no daily limits; ratings count as real reviews. CLI: `etude study next --ahead`; API: `?ahead=1`.
- Optimize FSRS weights from your own review history (optional `fsrs-rs` dependency).
- Bury with `=` and `-` during study, and undo works after you've moved to the next card.
- **Edit for me** and **Suggest changes**: describe a change and AI proposes the edited card for you to accept.
- Pasted media is copied into the collection, so cards keep working when the original file moves.
- A richer Stats page: recall against your target, a forgetting curve if you stopped today, memory strength, a study clock and card-state donuts.
- Drag decks by their grip to reorder them (mouse, touch or arrow keys). CLI: `etude deck reorder`.
- Market entries can have a cover picture.
- Dusk, a lighter slate dark theme for panels that crush near-black.
- Typing fields get focus before other controls; changing an item's type keeps its cards' history; AI features no longer use a sparkles icon.
- The Market: a new tab to browse and install themes, decks and card types other people shared, read from the public [etude-market](https://github.com/Zibhelina/etude-market) repository. Card types run live in their detail page before you install them; reinstalling updates in place and keeps your scheduling; entries with a newer version show Update. **Publish** opens a pull request with your GitHub CLI, forking the repository when needed; decks go without review history. CLI: `etude market list|show|install|installed|forget|publish|check|index`. See docs/market.md.
- Watch mode, for tour decks. A deck set to `mode: watch` shows a Watch button instead of Study and plays its cards in order: each card has **Show an answer**, which fills in an example answer and grades it the way a real one would be, then **Next card**. You can still try a card yourself; nothing is scheduled or recorded, and watch decks stay out of study queues. Example answers come from a type's new optional `demo.js` (every built-in and showcase type has one) or an item's `fields.demo`; AI-graded items can ship a recorded grade (`fields.demoGrade`). CLI: `etude study watch`.
- The Etude Showcase is now a tour of one card for each of the 27 card types, in six groups (Recall, Calculate, Arrange, Code, Play and listen, Draw and write), in watch mode. The website's repertoire keeps the extra variants in `site/variants.json`.
- Folders for card types. The Types page groups custom types in nested folders (`Courses::Networks::DNS`) that you can create, rename, move and delete, with drag and drop or a Move dialog that works on phones. Deleting a folder never deletes a type; its contents move up. A built-in can be filed too and stays unedited. A search box finds a type by name, id or description. CLI: `etude type move`, `etude type folder list|create|rename|delete`.

## 2.0.0

The first public release of Etude 2, a rewrite of the original Python app.

- Programmable card types: HTML, CSS and JavaScript in a sandboxed frame, with optional `prepare`, `grade` and generator scripts running in QuickJS. Built-in types: basic, typed answer, cloze, numeric, multiple choice, matching, ordering, free answer, math (graded by equivalence), code and drawing.
- FSRS-6 scheduling with presets that inherit down the deck tree, and exam deadlines that adapt intervals so cards are ready on the day.
- Optional AI grading: a decision model returns the verdict, a language model writes feedback, and images (drawings, photos) can be graded too. Providers are configurable.
- Search language over decks, tags, types, ids, states and review history.
- Packs: plain JSON files with decks, presets, types and items, imported idempotently.
- A command-line interface covering every action in the app, with JSON output, for scripts and agents.
- Web app with Decks, Browse, a card type editor, deck options, statistics with a review heatmap and a deadline forecast, themes, and a phone layout.
- Import from Anki: `.apkg` and `.colpkg` packages with their notetypes, decks, media, deck options and review history (`etude anki import`, or the Import button on Decks).
- Grade with your ChatGPT Plus or Pro plan through Sign in with ChatGPT, with no API key (Settings → AI grading, or `etude settings chatgpt login`).
- An embeddable study view (`/embed`).
