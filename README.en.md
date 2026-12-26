<div align="center">
  <img src="assets/banner.en.svg" alt="Wikae" width="100%">
  <h1>The bane of knowledge is forgetfulness and neglecting revision</h1>
  <p><strong>Wikae — Local-first spaced repetition for Quran, Mutashabihat, Hadith, and structured study</strong></p>
  <p><a href="README.md">العربية</a> · <strong>English</strong></p>
</div>

**Wikae** (*wikā'*, وِكَاء — the tie that keeps a vessel shut; from the Arabic saying *"revision is the tie of memory"*) is a local-first spaced-repetition app built for memorizing the Quran, distinguishing look-alike verses (*mutashabihat*), studying Hadith and classical texts (*mutun*), and learning general subjects.

Unlike traditional flashcard apps limited to a static front/back flip and self-rating, every card type in Wikae is a small sandboxed HTML/CSS/JS program with its own interaction and grading logic — exact or fuzzy script checks, Uthmani verse completion, ordering, math equivalence, or optional AI grading — scheduled with **FSRS-6**.

## Highlights

- **Local-first, no account required**: Your collection and media live on your machine in a single SQLite database (`~/.wikae/etude.db`). Core study and script grading work completely offline.
- **Quran & Khatma workspace**: Plan memorization, consolidation, and revision goals by Juz and quarter (*rub'*), choose **Hafs** or **Warsh** (*riwayah* + Warsh *badal* length policies), drill Surah groups, and run three-pillar Juz completion exams (memorization, tajweed, tadabbur).
- **Script or optional AI grading**: Most cards grade locally in milliseconds. When you want open-ended recitation or free-response feedback, connect Groq, OpenAI, OpenRouter, or a local server (Ollama, `llama.cpp`) to score answers against a reference and highlight missed or transposed words.
- **FSRS-6, deadlines, and pluggable schedulers**: FSRS-6 is the default scheduler, with optional target `deadline` dates (for an exam or Khatma) that pull reviews forward in time. Decks can also switch to `drill` (unrated daily practice), `leitner`, or custom JavaScript schedulers.
- **Web UI, desktop app, and JSON CLI**: Everything the UI can do is exposed through the `wikae` CLI with structured JSON output and `--dry-run` previews.
- **Anki import & encrypted sync**: Import `.apkg` and `.colpkg` files with decks, tags, media, and review history intact, and optionally sync across devices with end-to-end encryption via a shared folder or cloud server.

## Built-in Card Types

Wikae ships with 18 built-in card types. You can customize any of them or author new ones.

### Quran Mastery Types

- `quran-mutashabihat` — **Look-alike verses**: Complete the pivotal Uthmani phrase that distinguishes a verse from its look-alikes across Surahs, or identify the Surah, with mnemonic rules shown after answering.
- `quran-context` — **Flow & thematic context**: Recall the preceding and following verses, passage theme, and transitions between verses, with links to classical Tafsir references.
- `quran-qiraat` — **Qira'at & Tahrirat (Hafs & Warsh)**: Drill valid recitation combinations, Warsh *badal* lengths (*qasr*, *tawassut*, *tul*), and differences between Hafs 'an 'Asim and Warsh 'an Nafi'.
- `quran-stories` — **Quranic narratives across Surahs**: Compare how a prophet's story is told across different Surahs and what phrasing or detail is unique to each occurrence.
- `quran-surah-groups` — **Surah groups**: Classify and order related Surah families (*Hawamim*, *Alif-Lam-Ra*, *Musabbihat*, *Qul* Surahs).
- `quran-tadabbur` — **Tafsir & Tadabbur**: Test authentic meanings, verified occasions of revelation (*asbab al-nuzul*), and practical reflection.

### General Study Types

- `basic` — Front and back with Markdown, audio, images, and KaTeX math; self-rated.
- `cloze` — Fill-in-the-blank prompts (`{{answer}}`, `{{alt1|alt2}}`, `{{answer::hint}}`).
- `typed` — Short exact text answer checked by script against accepted variants.
- `mcq` — Single- or multi-answer multiple choice with shuffled options on every review.
- `match` — Pair items on the left with their counterparts on the right.
- `order` — Arrange blocks (verses, *isnad* chains, steps) in sequence, with partial credit for ordered runs.
- `free` — Open-ended Markdown/math/code response graded by AI against a private reference and rubric.
- `occlusion` — Mask regions on an image, Tajweed chart, or diagram; each box or group becomes its own card.
- `numeric` & `math` — Numerical answers checked within a relative tolerance, and symbolic LaTeX/plain math checked for algebraic equivalence.
- `draw` & `code` — Freehand canvas drawing (self-rated or vision-graded) and a syntax-highlighted code editor (sandboxed JS unit tests or AI rubric grading).

## Quick Start

### Run from Source

Wikae requires **Node.js 24 or newer** (Node runs the TypeScript backend directly with no server build step).

```sh
git clone https://github.com/Sidali-Djeghbal/wikae.git
cd wikae
npm install
npm run build   # build the web frontend into web/dist
npm start       # start the server at http://127.0.0.1:4610
```

Open `http://127.0.0.1:4610` in your browser. To launch the standalone Electron desktop app instead:

```sh
npm run desktop
```

### Command-Line Interface (`wikae`)

```sh
npm link                                                 # put `wikae` on your PATH
wikae study next                                         # fetch the next due card as JSON
wikae stats overview                                     # retention, counts, and review summary
wikae quran overview                                     # Khatma plans, Surah groups, and Juz exams
wikae quran plan --preset tathbeet_juz_amma              # create a Juz 'Amma consolidation plan
wikae pack import examples/quran-mutashabihat.pack.json  # import the sample Mutashabihat pack
```

See [`docs/cli.md`](docs/cli.md) for the full generated command reference, or run `wikae --help`.

### Study on a Phone over LAN

Bind the server to your local network with an authentication token:

```sh
wikae serve --host 0.0.0.0 --token "$(openssl rand -hex 16)"
```

Open `http://<your-computer-lan-ip>:4610/?token=<token>` on your phone and use **Add to Home Screen** if you want an app shell.

### Enable AI Grading (Optional)

In the web app, open **Settings → AI Grading**, pick a provider (`Groq`, `OpenRouter`, `OpenAI`, or a local OpenAI-compatible endpoint), and choose your model. You can also store an API key from the terminal via stdin:

```sh
printf %s "$GROQ_API_KEY" | wikae settings key set GROQ_API_KEY
```

Keys are written to `~/.wikae/.env` with `0600` permissions and are only sent directly to your configured provider.

## Configuration

| Flag / Environment Variable | Purpose |
|---|---|
| `WIKAE_HOME` | Data and configuration directory (default: `~/.wikae`). |
| `--db PATH` or `WIKAE_DB` | Path to the SQLite collection file (default: `~/.wikae/etude.db`). |
| `~/.wikae/.env` | Local secrets and API keys (never committed or synced). |
| `--port` or `WIKAE_PORT` | HTTP server port (default: `4610`). |
| `--host` or `WIKAE_HOST` | Bind address (default: `127.0.0.1`; non-loopback hosts require a token). |
| `--token` or `WIKAE_TOKEN` | Bearer/query token required when listening outside `localhost`. |

Legacy `ETUDE_*` environment variables and `~/.etude` are still recognized for compatibility with existing installations.

## Packs & Market

A **pack** is a single JSON file (`"etude": "pack/1"`) containing presets, decks, custom card types, and items. Pack imports are idempotent: items match by `id`, so re-importing an updated pack updates card content in place while preserving your review history and FSRS state.

```json
{
  "etude": "pack/1",
  "name": "Forty Hadith of An-Nawawi",
  "decks": [{ "name": "Hadith::Nawawi 40" }],
  "items": [
    {
      "id": "nawawi.01",
      "type": "cloze",
      "deck": "Hadith::Nawawi 40",
      "fields": {
        "text": "إِنَّمَا الأَعْمَالُ {{بِالنِّيَّاتِ}}، وَإِنَّمَا لِكُلِّ امْرِئٍ {{مَا نَوَى}}.",
        "explanation": "Agreed upon, narrated by 'Umar ibn al-Khattab."
      }
    }
  ]
}
```

```sh
wikae pack check my-deck.pack.json             # validate schema, types, and seeded generators
wikae pack import my-deck.pack.json --dry-run  # preview additions and updates without writing
wikae pack import my-deck.pack.json            # import into your collection
```

The built-in **Market** tab reads an open GitHub catalog ([`wikae-market`](https://github.com/Sidali-Djeghbal/wikae-market)) so you can preview and install shared Quran/Hadith/Mutun decks, custom card types, and themes without creating an account. See [`docs/packs.md`](docs/packs.md) and [`docs/market.md`](docs/market.md).

## Architecture & Security

Wikae keeps **what you study** (`Item`), **how a card behaves and grades** (`Card Type` + `Grader`), and **when it comes back** (`Scheduler`) separate:

```mermaid
flowchart TD
  deck["Deck"] --> item["Item<br/>fields, tags, source"]
  item --> card["Card<br/>scheduling state & due date"]
  card --> type
  subgraph type ["Card Type"]
    direction LR
    prepare["prepare.js"] --> template["Template (sandboxed iframe)"]
    template --> grader["Grader"]
  end
  type --> review["Score & Attempt"]
  review --> scheduler["Scheduler (FSRS-6 / Drill / Leitner)"]
  scheduler --> card
```

| Concept | Role |
|---|---|
| **Deck** | Node in a `::`-separated hierarchy (`Quran::Al-Baqarah`) holding items and inherited settings. |
| **Preset** | Named scheduling configuration (target retention, daily limits, deadline) shared across decks. |
| **Item** | One piece of study material: fields, tags, source, and notes (analogous to an Anki Note). |
| **Card** | One reviewable face of an item, holding its own FSRS stability, difficulty, and due date. |
| **Card Type** | Field schema, HTML/CSS/JS template, optional `prepare` script, and grader definition. |
| **Grader** | Produces a `0..1` score via self-rating (`self`), local JS (`script`), `ai`, or `hybrid`. |
| **Scheduler** | Computes the next due date (`fsrs` by default, `drill`, `leitner`, or a custom JS scheduler). |

**Sandboxing**: Card templates render inside an opaque-origin `iframe` (`sandbox="allow-scripts"`, without `allow-same-origin`) and private fields (such as answer keys and rubrics) remain on the server until an answer is submitted. Server-side `prepare`, `grade`, generator, and custom scheduler scripts execute inside **QuickJS** (WebAssembly) with a strict execution timeout and no filesystem or network access.

### Documentation

- [`docs/cli.md`](docs/cli.md) — Full `wikae` CLI command and flag reference.
- [`docs/packs.md`](docs/packs.md) — `pack/1` format, built-in type field schemas, and item generators.
- [`docs/types.md`](docs/types.md) — Authoring custom HTML/CSS/JS card types.
- [`docs/schedulers.md`](docs/schedulers.md) — Built-in schedulers and writing custom schedulers.
- [`docs/market.md`](docs/market.md) — Browsing, publishing to, or hosting a Market catalog.
- [`docs/sync.md`](docs/sync.md) — End-to-end encrypted folder and cloud sync architecture.
- [`docs/anki.md`](docs/anki.md) — Anki `.apkg` / `.colpkg` import mapping details.

## Credits & Related Repositories

Built on [Étude](https://github.com/Zibhelina/etude).

- **[wikae](https://github.com/Sidali-Djeghbal/wikae)** — Core engine, CLI, web app, and desktop app.
- **[wikae-market](https://github.com/Sidali-Djeghbal/wikae-market)** — Open catalog of Quran, Mutashabihat, Hadith, and Mutun packs, card types, and themes.
- **[Wikae Website](https://sidali-djeghbal.github.io/wikae/)** — Project landing page.

## License

Free and open-source software licensed under the [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`).
