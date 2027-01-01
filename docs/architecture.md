# How D'thorga Companion is built

**A Svelte 5 window asks a Rust host; the host checks the request and runs the pinned phobos-modkit as a Python process; the
kit does the work and answers in one JSON shape.** The window never decides, and never touches a file.

The rules live in [`AGENTS.md`](../AGENTS.md); this page says how the code carries them out. When the two disagree, the rule wins:
fix this page in the change that finds it. Paths are from the repository's root. **A place in the code is given by its file and its
name, never a line number or a count**: search the file for the name.

## Read this first (gotchas)

- **The window only asks.** Every request goes through `ask` (`src/lib/shell/desktopClient.ts`), called from the
  pages' `desktopClient.ts` files. Nothing else imports `@tauri-apps/*`. A check the window makes is for the person's sake; the host
  makes it again.
- **Every Tauri command only delegates** in `src-tauri/src/lib.rs`, in a line or a few: it finds the data folder or unpacks what it was
  given, and hands the work to a worker thread through `blocking`, or `reading` for a slow reading whose answer is kept. The logic
  is in the page's own host module. Three (`save_picture`, `report_open`, `save_screen_note`) also unpack a raw body and headers
  there, because Tauri hands them the request.
- **The host runs the kit, never a game's tools by name.** A page finds its tool by the manifest's `surface` (`kit::offered`,
  in `src-tauri/core/src/kit.rs`), so another game's kit command can serve the same page.
- **Every change is checked against the kit's manifest at the moment of the press**, not when the page loaded:
  `allowed_by_manifest` for `writes` and `runs`, `allowed_on_press` for `owner-press`, and `reads_online` (all in `kit.rs`) before
  a report is passed its online flag. `owner-only` is never run.
- **Text from the window is always one argument**: `Args::given` writes `--option=value` (`src-tauri/core/src/args.rs`), so
  nothing typed can become an option. Values the host chose use `pair`.
- **The browser tests have no host.** `tests/accessibility/host.ts`'s `mockHost` answers each command by name. A new command
  needs an answer there in every spec that reaches it, or the page shows a failure.

## The shape of it

```mermaid
flowchart LR
  P[Person or dragon] --> W["Window<br/>Svelte 5, src/"]
  W -->|"ask(command, args)<br/>desktopClient.ts"| C["Tauri commands<br/>src-tauri/src/lib.rs"]
  C -->|"blocking(...)"| M["Page module<br/>src-tauri/src/*_page.rs"]
  M --> K["companion-core<br/>src-tauri/core"]
  K -->|"python -m phobos_modkit ... --json"| T["phobos-modkit<br/>external/, pinned"]
  T -->|"envelope on stdout<br/>progress on stderr"| K
  K -->|"Channel: progress lines"| W
  M -->|"own small files"| D[("Program's data folder")]
  T -->|"picks, decisions, settings..."| D
  T --> G["Games, mod lists,<br/>repositories, Steam"]
  A[Agent session] -->|same commands| T
```

**What each layer may do:**

| Layer | Holds | Never |
| --- | --- | --- |
| Window (`src/`) | What to show, in words from `locales/`, in the theme's colours | Decides what may run; reads a file |
| Tauri commands (`src-tauri/src/lib.rs`) | Thin delegation: unpack, hand to a module on a worker thread | Logic |
| Page modules (`src-tauri/src/*.rs`) | What one page is allowed to ask, and its checks | Code another page also needs |
| `companion-core` (`src-tauri/core`) | Everything shared: games list, kit runner, checks, failures, prefs | Anything Tauri |
| The kit (`external/phobos-modkit`) | The actual work, and the manifest saying what each report does | Knows about the window |

`companion-core` holds no Tauri so a second front end could use it whole (`docs/history/shared-code-audit.md`).

## Folder map

| Folder or file | What it is |
| --- | --- |
| `src/main.ts`, `src/App.svelte` | Starts the window; the App draws the page list, the page, the trail's dialogs |
| `src/app.css` | The styles every page shares: `h1`, `.lead`, `.how`, `.small`, pressed `.toggle` |
| `src/lib/<page>/` | One folder per page or shared part: see [Page anatomy](#page-anatomy) |
| `src/lib/shell/` | Shared window parts: `ask`, `BROWSER`, `Waiting`/`Pending`, `ProgressBar`, `Tabs`, `PageRail`, `dates.ts` |
| `src/lib/navigation/` | `PAGE_NAMES` (`place.ts`); the trail (`go`, `setFocus`, `here`, `openDialog`); `goto.ts` |
| `src/lib/shortcuts/` | Every shortcut (`actions.ts`), and `register` for a view's moves (`registry.ts`) |
| `src/lib/i18n/`, `locales/en-AU.json` | `t()` and every word the window shows (Fluent) |
| `src/lib/theme/`, `themes/*.json` | The program's own themes and the window side of themes |
| `src/lib/guide/`, `guide/*.md` | The Guide's entries (`page-`, `task-`, `term-`), read by `entries.ts` |
| `src/lib/charts/`, `atlas/`, `code/` | The one module each that imports ECharts, three.js and Shiki, on demand (Shiki in a worker, `highlight.worker.ts`) |
| `src-tauri/src/lib.rs` | The Tauri commands, `blocking`, `reading`, `hearing`, `data_folder`, and `run()` (setup, exit) |
| `src-tauri/src/*.rs` | The host modules: mostly `<page>_page.rs`, plus shared host parts (`viewable`, `pick`, `pictures`) |
| `src-tauri/src/tests/` | A Rust test file for nearly every host module, joined with `#[path = "tests/<module>.rs"]` |
| `src-tauri/core/src/` | `companion-core`'s modules: the kit's runs (`kit`, `serve`, `ready`, `watched`, `lanes`), the lists and checks (`games`, `checks`, `args`, `failure`, `prefs`), plugins (`plugin_*`), AI services (`ai*`) and more; each opens by saying what it holds. Their tests are in `tests/` there |
| `src-tauri/capabilities/` | The window's Tauri permissions: `core:default` only |
| `src-tauri/tauri.conf.json` | Identifier `org.phobosdthorga.companion`, the content security policy, and the browser arguments that turn the window engine's own network off (`npm run tauri dev` leaves them out, and keeps its window's data in `development-window`) |
| `tests/accessibility/` | The Playwright specs and `host.ts`, the stand-in host |
| `config/gate.json` | The gate's steps; `scripts/check-all.py` runs them |
| `config/decisions.json` | Questions agent sessions left for the owner |
| `scripts/` | `check-all.py`, `installer.mjs`, `with-target.mjs` (build output to `%LOCALAPPDATA%\phobos-modkit\target`) |
| `external/phobos-modkit` | The pinned kit: never edited here |

## Page anatomy

A page is a folder in the window and, usually, one module in the host.

| Part | Where | What it does |
| --- | --- | --- |
| The view | `src/lib/<page>/<Page>Page.svelte` and parts | Shows a reading; calls the client on a press; registers keys |
| The client | `src/lib/<page>/desktopClient.ts` | One function per command: `ask(command, args, ready)` |
| Presentation | `src/lib/<page>/presentation.ts` | Pure functions from a reading to what is shown; tested without a screen |
| Types | `src/lib/<page>/types.ts` | The shapes the host sends |
| The command | `src-tauri/src/lib.rs` | `#[tauri::command] async fn …` → `blocking(move \|\| page::fn(…))` |
| The host module | `src-tauri/src/<page>_page.rs` | Checks names, builds `Args`, checks the manifest, runs the kit |
| Host tests | `src-tauri/src/tests/<page>_page.rs` | Argument building, checks and refusals, with no kit run |
| Browser spec | `tests/accessibility/<page>.spec.ts` | The page drawn with `mockHost`, checked with axe and by keys |

A reading is a small union the view switches on: `{ state: "reading" }` (`Pending`), `"browser"` (`BROWSER`, outside the
desktop program), `"failed"` with the host's `Failure`, or `"ready"`/`"done"` with the answer (`src/lib/shell/types.ts`).

Not every page has a `_page.rs`:

- **Home** draws on `home.rs`, `pending.rs`, `open_work.rs`, `repo_status.rs`, `nightly.rs`, `kit_pins.rs`, `safe_copies.rs`,
  `records_backup.rs` and `crash_look.rs`.
- **The Atlas and the report viewer** share `reports.rs`.
- **The Guide** has no host part: `entries.ts` bundles `guide/*.md` into the window when it is built (`import.meta.glob`).

### Worked example: pressing Pick on the Picks page

The Picks page shows pictures and sounds the art tools offered; **Pick …**, or **Pick these …, in this order** for several, keeps the
owner's pick.

1. **The press.** The button, or **Ctrl + Enter** (`picks.choose` in `src/lib/shortcuts/actions.ts`, offered by
   `src/lib/picks/PicksPage.svelte` through `offerKeys`), calls the page's `keep(picks, words)`. It sets `busy`, so a second press
   does nothing meanwhile.
2. **The client.** `answerPick` (`src/lib/picks/desktopClient.ts`) calls
   `ask("answer_pick", { repository, id, picks, used, words }, …)`; `used` says whether the first of several ships, or all. `ask`
   puts the request on the activity strip, calls Tauri's `invoke`, and turns a thrown failure into `{ state: "failed", failure }`.
3. **The command.** `answer_pick` (`src-tauri/src/lib.rs`) is one line: `blocking(move || picks_page::answer(...))`.
4. **The host's checks** (`answer` in `src-tauri/src/picks_page.rs`), in order:
   - the repository is a plain name (`checks::plain_name`) and on the owner's list, or this program's own repository;
   - the kit's manifest still calls `picks answer` `writes` (`kit::allowed_by_manifest`; the kit declares it in
     `external/phobos-modkit/python/phobos_modkit/picks.py`);
   - the pick's id and each try's id have the kit's shape, there are at most 40 tries, and the words are at most 4,000 characters,
     made one line (`answer_arguments`); each goes as one `--id=…` argument (`Args::given`).
   Any failed check is `Failure::refused`, with the reason in words, and nothing runs.
5. **The kit runs.** `kit::run` (`src-tauri/core/src/kit.rs`) starts `python -m phobos_modkit picks answer --root <repo>
   --id=… --pick=… --json` from the kit's folder, with no console, no bytecode and UTF-8 throughout (`kit_command`). Each of several
   picks is a `--pick` of its own, best first, with `--use=top` or `--use=all`.
6. **The write.** The kit's `answer` (`picks.py`) appends one JSON line to `picks/<repository>.jsonl` in the program's data folder,
   and one more for each other card about the same file. Nothing in the repository changes: an agent session applies the pick later,
   and it is settled then, or by this page once the file is in the game.
7. **The answer.** The host checks the envelope is format 1 and from `picks` (`parse_envelope`), reads `Outcome`
   and returns `PickResult { ok, refusal }`.
8. **The window.** A refusal or failure shows `picks-failed` with the reason. Success shows `picks-done`, reads the list again,
   and opens the next waiting pick.

The same press is tested three ways: `src-tauri/src/tests/picks_page.rs` (ids, words, arguments), `src/lib/picks/
presentation.test.ts` (ordering and stepping), and `tests/accessibility/picks.spec.ts`, where `mockHost` answers `answer_pick`.

## Running the kit

**Every kit call is a process.** About 0.12 s to start on the owner's PC, against 0.2 to 2.7 s for the work itself. A reading's may be
begun beforehand (below). There is no long-lived Python that answers twice except the Explorer's.

**The kit's exit code does not decide.** A tool may exit 1 with a finding and still print its report. Only a missing or
unreadable envelope is a failure. A refusal is `data.ok: false` with `data.refusal` (`Outcome` in `kit.rs`).

| Way | Where | Used for |
| --- | --- | --- |
| `kit::run` | `kit.rs` | A quick answer with no progress (the Pick press above) |
| `kit::run_hearing` | `kit.rs` | Work that takes time: progress lines go to a listener while it runs |
| `kit::run_with_input` | `kit.rs` | What the two above go through; by itself, for text on standard input, never as an argument (a Workshop page on Publish) |
| `serve::Served` | `src-tauri/core/src/serve.rs` | A kit command that stays running, one request a line (the Explorer) |

**Where the kit is** (`kit::locate`), the first found. About shows which (`KitStatus.source`).

1. `PHOBOS_COMPANION_KIT` and `PHOBOS_COMPANION_PYTHON`, if set.
2. The build repository's `external/phobos-modkit/python`, with `python` on the PATH.
3. The installer's `runtime/kit` and its own `runtime/python/python.exe`.

**On the owner's PC, the kit and games list come from the repository the program was built from** (`from_build_folder`,
`src-tauri/core/src/lib.rs`): `external/phobos-modkit/python` and `.local/games.json`. An installed copy uses the installer's
Python and kit, and the games list its settings name (`companionGamesPath`) or `games.json` in its data folder.
**A version GitHub built is an installed copy on the owner's PC too.** `PHOBOS_COMPANION_BUNDLED=1` makes a build behave as
installed.

**Progress.** The line format is phobos-modkit `docs/manifest.md`, Progress.

- The window makes a channel (`progressChannel`, `src/lib/shell/desktopClient.ts`) and sends it as `onProgress`. The command
  wraps it with `hearing` (`lib.rs`).
- `run_hearing` sets `PHOBOS_MODKIT_PROGRESS=1` and reads standard error line by line. A line that opens `{"progress":` goes
  to the listener as `Progress { label, step, of, detail, waiting }`; anything else is kept for a failure's detail.
- Standard output is read on its own thread, so neither pipe can stall the other.
- `ProgressBar.svelte` draws it: filled when `of` is known, moving when not, always with words.

**A reading's time** (`watched.rs`, `at_work.rs`, `lanes::step_aside`).

- `run_with_input` asks the manifest whether a run only reads. If so, `at_work::HERE` lists it and `process::Tied` holds it to
  the program.
- `watched::follow` watches how long it has been silent and at work: past `Limits::aside` it gives its turn to one that
  waits; past `quiet` or `whole` it is ended (`took_too_long`).
- While a page waits, for a turn or for a lock another run holds (the kit's `holder`), its progress carries `waiting`, and
  `ProgressBar.svelte` lists what is in the way with Stop it (`stop_reading`).
- A run that is more than a reading is followed with no limit.

**Runs begun beforehand** (`ready.rs`; phobos-modkit's `ready.py`). `python -m phobos_modkit --ready` starts, reads what most reports
use, and waits for one line of words; then it is the ordinary run, once.

- `ready::HERE` holds three, from the first `page_opened` or `page_put_aside` on. `run_with_input` gives one to a reading with no
  text of its own, never to the manifest, a plugin's command or anything that writes. The one taken is replaced on a thread.
- **Each has a key**: `kit::made_by` (the kit's files, the games' tools) and the program's environment. The key is taken before a run
  is begun and again before it is given its words; one whose key moved is ended, and so is one that waited an hour.
- One gone before it had its words is passed over, and an ordinary run starts when none is left. Three gone in a row stop new ones for
  ten minutes, or until the key moves. Any other failure is the reading's own, and is never tried twice.
- They are let go while under a tenth of the PC's memory is free. `before_exit` ends them and waits for their end, so the installer
  finds no Python in use; `updates::install_now` lets them back when nothing was installed.
- From its words on, `watched::follow`, Stop it and the timings treat one as any run.

**The kit's compiled files** go to `ready::compiled` by `-X pycache_prefix`. `PYTHONDONTWRITEBYTECODE` stays set, so what the kit
starts writes none; the kit allows its own.

**Pages kept in memory** (`src/lib/shell/keep.ts`, `keeping.svelte.ts`, `PageFrame.svelte`). The App draws one `PageFrame`
for the page in front and one for each page kept; a hidden one is out of the document and asleep (the page rules, `AGENTS.md`).

- **A page takes a look at what it reads as it opens, and another as it comes back.** `look_for_changes` (`changed_look.rs`, over
  `companion_core::changed`) gives one fingerprint for each part asked: `repositories` (the game's: a git run each, eight at once),
  `everywhere` (every listed repository), `installed` (the installed mods' folders), `workshop` (Steam's own list file of the
  game's subscriptions), `game` (its log, saves and mod list) and `own` (named files of this program's folder). It only reads and starts no tool. **None means it can't be told, and counts as changed.**
- **The same: nothing is read.** Different: only the readings that named that part run again, the page staying on screen, or the
  page is made afresh where it can't. A page holding something unsaved is only told, with **Read again now**.
- **Pages go** beyond the number chosen, when the game shown changes, when the games are read again, and while less than a tenth of
  the PC's memory is free. One that holds something stays; one whose reading failed, and a plugin's own, never do.
- **Look again** (`lookAgain` in `App.svelte`, then the front frame's; `pressed.ts`) reads the games, then everything the page reads,
  changed or not. Each ask made meanwhile carries `fresh`: the host skips the answer in memory and joins no reading begun before the
  press, but a later ask may join it. Its time is a row of its own on About, `again <page>`.
- **It can't see** a program starting or stopping, or anything online. The Mods page uses the same look when the window comes back.
- A return to a kept page is a capture marked `kept`, and counts in none of the usual figures.

**Last answers, and the same question asked twice** (`reading` in `lib.rs`, `kept_answers.rs`, and `held_answers.rs` and
`lanes.rs` in the core). **A panel beside the page** asks in a lane of its own (0.246.0): behind the page, before readings ahead, and
counted in no page's opening. A page's first reading goes through `reading`, which tries three things in this order:

1. **Memory.** For the readings `STEADY` names, a *print* is taken: the kit that would answer, the look above at each part it reads,
   this program's own files, and the day. The answer held under the same print is given without running the kit. Up to 32 MB of
   answers' text is held, the least recently used let go first, and all of it when under a tenth of the PC's memory is free.
2. **The same reading already running** is joined, unless `kit::changes()` or this program's own files moved after it began:
   then it is asked again.
3. **The kit**, in the queue. The answer is kept in `answers/` and, where it is steady, in memory.

**Meanwhile the window shows the last answer kept** (`readKept`, `toShowAtOnce`, `KeptNote.svelte`), when the middle one of its last
five readings took over a second. It says when it was read, and that another version of the tool kit made it when one did.
`lockWhile` holds the page's changing buttons. **Each answer has a layout number** in `config/kept-answers.json`;
`keptLayouts.test.ts` works out the shape of its types and fails when they changed and the file was not told.

**A page's opening, timed** (`page_times.rs` in the core, `src/lib/shell/openings.ts` in the window). A development build times
nothing.

- The App tells `openings` each place shown. A new page, or another game, begins an opening; `ask` counts what the page asks;
  it is over when every answer is in and drawn.
- The window sends `page_opening`, then `page_opened` (or `page_put_aside` when it was hidden).
- In the host, `blocking` hands the opening under way to the worker thread (`page_times::within`), so `kit::run_with_input` and
  `lanes` know which runs are the page's. Work moved to another thread takes `page_times::here()` with it.
- **When a kept answer was drawn** is told by `KeptNote.svelte` (`openings.showsKept`), so a page that shows one through it needs
  nothing of its own. It travels in `page_opened`, or in the next page's `page_opening` when the page was left early.
- **Phobos Scope's recorder writes the capture**, one for each opening; this program never writes its JSON.

**The window comes and goes; the program stays** (`src-tauri/src/by_the_clock.rs`, 0.246.0):

- `setup` makes the window from `tauri.conf.json` (`create: false` there), unless the start was told to be quiet. `open` makes it again.
- Closing it lets go of what only a window uses: the snapshot, the chat, the system's keys, answers in memory, ready runs.
- `RunEvent::ExitRequested` is held back while the choice is to stay. **Quit** ends it with a code, which is never held back.
- The updater installs from there once `alone` and `idle`; `note_by_mail.rs` looks every five minutes with or without a window.
- `tests/clock_trial.rs` closes and opens a real, hidden window by the same code.
- **Anything new that lives as long as the window** is let go in `let_go`; anything that must go on starts in `setup`, never in the window.

**The window opens where the person left it** (`src-tauri/core/src/unfinished.rs`, `src/lib/unfinished/`, 0.248.0):

- `main.ts` asks `reopening_open` before it draws: the page left, how the last window ended, and every half-written thing.
- The App tells each place (`placeIs`); a part tells what it holds (`keepEach`, `keepUnfinished`, `keepEdit`). `Keeper` writes both within
  half a second on its own thread, and `closed` at once as the window goes.
- **A page that stops the window is not opened twice**: the place is kept as `opening` until the window has answered for ten seconds.
  One that ended before that opens Home, and says which page it was.
- **An edit of something stored** (`keepEdit`) keeps what it started from. When that has changed since, the edit is set aside and
  `ChangedSince.svelte` shows both; nothing stored is written until the person saves.
- `LeftOff.svelte` is the line at the top; `ReopeningPanel.svelte` has the switches, and lists what is kept.
- `neverKept.test.ts` lists every part that takes words and keeps none, each with its reason. A part with a secret box may not
  import any of this. `core/tests/power_cut.rs` ends a writing process mid-write, twelve times, and reads what is left.

**The Explorer's long-running kit** (`serve.rs`; `src-tauri/src/explorer_page.rs`):

1. `Served::start` runs the game's `look-serve` (found by the `look-inside` surface, `runs`) with its input kept
   open. Its first line says whether it is ready.
2. Each question is one JSON line with an `id`; the line that repeats the `id` is its answer (`Served::ask`).
   `{"event": "released"}` means the kit let go by itself.
3. One snapshot is held at a time (`HELD`). It is let go on **Let it go**, on leaving the page, at
   `LIMIT_SECONDS` (600), and when the program exits (`RunEvent::Exit` in `lib.rs`).
4. Closing ends the whole process tree (`process::end_tree`, Windows' `taskkill /T`), so a
   helper the kit started never outlives it.

**The one write without a press.** `records_backup::start` (`src-tauri/src/records_backup.rs`) starts a thread at setup.
When the kit's `records status --every-hours 6` says a copy is due, it runs `records backup --automatic`, under the same manifest
check as the press.

## Where state lives

**The program's data folder** is Tauri's local app data for `org.phobosdthorga.companion`: on Windows
`%LOCALAPPDATA%\org.phobosdthorga.companion\`.

- **Two writers share it.** The host finds it with `data_folder` (`lib.rs`). The kit writes picks, decisions, central
  settings and mod-list backups there, finding it with its own `paths.companion_data`
  (`external/phobos-modkit/python/phobos_modkit/paths.py`). The table says which.
- **Small choice files are written whole**, through a `.tmp` file and a rename (`prefs::write_json`,
  `src-tauri/core/src/prefs.rs`), and the new file is on the disk before the rename (0.248.0): a power cut leaves the old one or the new one.
- **Answer files are appended**, one JSON line each, and the last line for a thing decides.

**One table for every place:** its rows down to `EBWebView/` are inside the data folder; the rows after it are elsewhere.

| File or folder | Written by | When | What guards it |
| --- | --- | --- | --- |
| `test-verdicts/<repo>.jsonl` | Host, `tests_page.rs` | **Pass**/**Fail** on a row | Repo of the game; each field checked |
| `test-key-decisions/<repo>.jsonl` | Host, `tests_page.rs` | "Make a row" / "No row needed" | As verdicts |
| `settings-seen/<repo>.jsonl` | Host, `settings_ledger.rs` | **Looked at** (Mods) | Repo of the game; 1 to 2,000 one-line ids |
| `reviews/<repo>.jsonl` | Kit, `reviews mark` | **I've read it**, **Undo** (Mods, Since you last played) | A row and build this run's update check named (`other_code_page::was_touched`); manifest `writes` |
| `screen-notes/<id>/` | Host, `screen_notes.rs` | The Something's off key | Written whole: `picture.png`, `note.json` |
| `screen-notes/<id>/resolved.json` | Kit, `screen-notes resolve` | A session deals with it | Not this program; never deleted |
| `shortcuts.json` | Host, `shortcuts.rs` | Save in the shortcuts dialog, or Keys on Settings → Look and keys (which set, usual or easier) | Whole and checked; `prefs` |
| `editor.json` | Core, `editors.rs` | Settings → Setup → **Your code editor** | An editor `config/editors.json` names, or none (the first found); `prefs` |
| `follow-along.json` | Core, `follow.rs` | Settings → Setup → **Follow along** | On or off (starts on); `prefs` |
| `editors/following.json`, `editors/open.json` | Kit, `lsp serve`, started by the person's editor | As the editor moves; **Open in D'thorga Companion** | This program only reads them: at most 64 KB, schema 1, every field checked (`companion_core::follow`) |
| `features.json` | Core, `plugins.rs` | Settings → Plugins | A plugin there is, one of the known choices; `prefs` |
| `plugins/installed.json` | Core, `plugin_store.rs` alone, one change at a time | Settings → Plugins: Install, Allow, Switch, Use … instead, Remove; a plugin's settings (`plugin_settings.rs`) and how often it works by itself (`plugin_itself.rs`). By itself: a newer version of a signed one, how its own work went, and a report's notes for Home | Ids and versions of the right shape, nothing naming a folder elsewhere; the version shown is the one in use; a value the setting may have, a folder only from the system's own dialog; notes read strictly (`plugin_facts.rs`); `prefs`. One that can't be read runs nothing and is not written over |
| `plugins/list.json` | Core, `plugin_list.rs` | Show the list; about once a day by itself while a plugin is installed | The public list as GitHub gave it, of a format this version reads; each line checked by itself when read |
| `plugins/files/<id>/<version>/`, `plugins/looked/` | Core, `plugin_store.rs` | Install; Look at; by itself for a newer version of a signed one | Every file as its list says, the list signed or the very one installed, plain names only; written beside and moved into place. One other version kept |
| `game-tools/installed.json`, `game-tools/files/<game>/`, `game-tools/in-use.json` | Core, `game_tools.rs` | By itself while the game's plugin is on; Try again; From a file | The one this version was made with, by its hash, or signed by a trusted key; for this kit; every file as its list says. Written beside and moved into place; the older one goes at the next start |
| `language.json` | Core, `plugin_adds.rs` | Settings → Look and keys → **Use** | A language a plugin that is on brings; `prefs`. Gone for English |
| `plugins/diary.json` | Core, `plugin_diary.rs` | Every press above, and each time a plugin worked by itself | The newest 300; never stops what was done |
| `plugins/jobs/jobs.json`, `plugins/jobs/<job>/` | Core, `plugin_jobs.rs` | **Yes, do this once**; **Yes, put them back** | A plan shown and not yet answered, from the same plugin file. `<job>/` holds what it makes, then the files it replaced, for the newest 20; `answers/`, what AI services answered; `paid.json`, the plan and those answers, until the job ended well |
| Files in a listed repository | Core, `plugin_jobs.rs` | The same two presses | Only the files of the plan shown, when the job ended well; plain paths, no link leading out, none changed since the plan. Written beside and moved in |
| `plugins/kept/<id>/` | The plugin's own tools | Its reports, when its folder was allowed | Removed only on Remove it and what it kept |
| `online.json` | Core, `online.rs` | Settings → Going online | A kind from `KINDS`; `prefs` |
| `closing.json` | Host, `by_the_clock.rs` | The first close's question; Settings → Games, When you close the window | Stays or not (starts at staying), and whether it was asked; `prefs` |
| `private-search.json` | The tool kit's `private-search switch`, for `search_page.rs` | Settings → Games, What Search may read of yours | Three switches, all starting off: agents' notes, past conversations, and whether agent sessions may search those that are on (0.253.0). Switching either source off deletes its index in the kit's cache |
| `reopening.json` | Core, `unfinished.rs` | Settings → Games, Open where you left off | Two switches, both starting on; `prefs` |
| `where-you-were.json` | Core, `unfinished.rs` | Each place shown, **without a press**; the window opening, answering, closing | One address, and how that window stands; within half a second, and at once on closing; gone while its switch is off |
| `unfinished/<hash of its key>.json` | Core, `unfinished.rs` | Words typed or changes made in a part that keeps them, **without a press** | One file for each half-written thing, ≤ 1 MB, at most 500; written whole. Removed when it is finished, or on **Let go**, never by its age. **Never what a secret box holds** |
| `back-by-the-clock` | Host, `by_the_clock.rs` | An update installs from the clock | Empty; read once and removed at the next start; one older than 30 minutes counts for nothing |
| `note-by-mail.json` | Core, `note_mail.rs` | Settings → Going online, A note by e-mail; each note sent or refused | Addresses, server, quiet hours and the last count. **Never the password**, which is in the key store |
| `publishing.json` | Host, `publish_page.rs` | Settings → Publishing | `prefs` |
| `reading-ahead.json` | Host, `kept_answers.rs` | Settings → Games, Read the slow pages ahead | On or off (starts on); `prefs` |
| `quiet-while-playing.json` | Core, `playing.rs` | Settings → Games, Go quietly while a game runs | On or off (starts on); `prefs` |
| `install-copies.json` | Host, `install_copies.rs` | Settings → Backups and space, Keep repeated files once | On or off (starts off); `prefs` |
| `Dthorga Companion records\Before installs\` in Documents | The installer, `windows/hooks.nsh`; folded and thinned by the kit, `records fold` and `thin` | Each install and uninstall; the timer, once folding is switched on; **Delete these copies** | The installer only adds. Folding reads every file back first. Thinning takes the plan shown and the number typed; manifest `writes` |
| `how-far.json` | Host, `what_next.rs` | Settings → Games, or the foot of What next: How far it goes | 0 or 1 (starts at 1); `prefs` |
| `notices.json` | Host, `notices.rs` | **Not now** on a notice; its switches and **Bring back what I put away** on Settings → Games | The kinds switched off, and the key and time of each put away, never a word of a conversation; `prefs` |
| `next-work.json` | Kit, `next-work mark` | **It is not ready**, **It is ready now**, **Put first**, a slice's files, on What next | The person's own words; manifest `owner-press` |
| `pages-kept.json` | Host, `kept_answers.rs` | Settings → Games, Pages kept in memory | 0, 1, 3 or 5 (starts at 1); `prefs` |
| `page-speed.json` | Core, `page_times.rs` | Each page opened, **without a press** | Written whole through `prefs`; one it can't read is never written over. A record: it cannot be made again |
| `<timings folder>/companion-speed/<version>/<time>-<page>.json` (outside the data folder: the setting `companionSpeedPath`, else the tools' cache) | Core, `page_times.rs`, by Phobos Scope's recorder | Each page opened, **without a press** | Never replaces a file; page names of small letters only. Clean up lists those of a version unused for two weeks |
| `<tools' cache>/companion-compiled/<version>/` (outside the data folder) | The kit's own Python, told by `kit_command` | Any run of the kit, **without a press** | Compiled copies of the kit's own files, never a record. Clean up lists those of a version unused for two weeks |
| `answers/tools.json` | Core, `kit.rs` | The tools' own list, asked for again | Used only under the same key: the kit's files, a game's tools, the Python and this version. Left out of the records' copies, and made again when lost |
| `answers/<command>/<key>.json` | Host, `kept_answers.rs` | After each slow reading `config/kept-answers.json` names, **without a press** | Only those commands, keys of plain names; with its layout, the kit that made it and how long its last five readings took; written whole and moved into place; never a record (the kit's `records` leaves it out) |
| `setup.json` | Host, `setup_page.rs` | Settings → Setup, I don't need it | Keys of programs the tools list, sorted, each once; `prefs` |
| `chat.json` | Host, `chat_page.rs` | Settings → AI, Chat with an agent | On or off (starts off); an agent from `config/chat-agents.json`; how its commands are handled (`refused`, `ask`, `automatic`; Ask when absent), sorted by `companion_core::commands` from `config/chat-commands.json` and run by `companion_core::terminals`; whether a screen note may be opened there (starts off); `prefs` |
| `ai.json` | Core, `ai.rs` | Settings → AI: a service, a model, a length, two switches | A service from `config/ai-services.json`; a model of one line; whether an AI may read mods' settings (`modSettings`, off unless `true`); `prefs` |
| `ai-usage.jsonl` | Core, `ai.rs` | Each answer to **Send**, and each one a plugin's job had asked | Appended: time, service, model, tokens, and what it came to; never the text |
| The system's key store | Core, `ai_keys.rs` | **Keep this key**, **Forget this key**; **Keep these**, **Remove** on the note by e-mail | Keys for AI services and the note's one password, under "D'thorga Companion"; never in a file |
| `themes/<id>.json`, `chosen.json` | Core, `themes.rs` | Keep, Import, Remove, Use | Shape, ≤ 32 KB, contrast on every surface |
| `themes/turning.kept` | Core, `theme_turns.rs` | **Change by itself**, a tick, **Surprise me**; and, where the person chose so, a new day or the window opening | When, an hour from 0 to 23, ticks of themes on offer, those that had their turn, the day it last changed; `prefs`. Not `.json`, since every such file there is a theme |
| `code-colours/<id>.json`, `chosen.json` | Core, `code_colours.rs` | **Bring in**, **Bring in a VS Code theme file…**, **Use these**, Remove | The file chosen or a theme VS Code lists, and the files it builds on in its own folder, ≤ 512 KB each, at most four; kept as selectors, `#RRGGBB` colours and four style words; checked again when read back |
| `opened-copies/` | Host, `changed_files.rs` | **Open with its own program** | A media kind the kit named, ≤ 64 MB |
| `report-drafts/report.md` | Host, `report_links.rs` | A report link to our repository | Overwritten each time |
| `games.json` (installed) | Core, `games.rs` | First steps; **Add** a game | Every field checked; `games.json.before-add` kept |
| `picks/<repo>.jsonl` | Kit, `picks answer` | **Pick**, **None of these** | Repo listed; ids; manifest `writes` |
| `decisions/<repo>.jsonl` | Kit, `decisions answer` | **Decide** | Manifest `writes` |
| `words/<repo>.jsonl` | Kit, `words judge` | **Keep and open the next**, **Nothing wrong with it**, **Take my answer back** | Repo the game's; id, answers and the hash of the words; manifest `writes` |
| `settings.json` (central) | Kit, `settings set` | Save, Use the default, a picker | A listed setting; manifest `writes` |
| `mod-list/<game>/` | Kit, `mod-list` | Each Mod list change; saved lists | Backup before each change; manifest `writes` |
| `history/` | The kit's tools as they work | Any tool run | Never written by this program |
| `claims.json` | Kit, `claims` | Agent sessions take or release | This program only reads it |
| `away.json` | Kit, `away` | **I'm off to sleep** or **I'm here** on Home; a question turned back; while a press stands, the newest key's time | Read here through `sessions show` |
| `claims-runs.jsonl` | Kit, `claims run` | A session's heavy run ended | Kept eight days, for The night's story |
| `claims-line.json` | Kit, `claims run` | A session's heavy run waits, runs or ends; **Put next** on Sessions sets its one mark | Read here through `sessions show` |
| `edit-notes/` | The kit's hook `note-edit.js` | A session edits a file | Path, session and time; kept seven days. Not read here yet |
| `safe-copies/last-run-all.json` | Kit, the daily run | The scheduled task | Owner set the time |
| `EBWebView/` | WebView2 | Always | Its own cache; left out of records copies |
| `.local/games.json` (build) | Core, `games.rs` | First steps; **Add** a game | As installed; never committed |
| `Pictures\D'thorga Companion\` | Host, `pictures.rs` | **Save a picture** | Its own folder; a cleaned name |
| A folder the owner chose | Host or kit | Save dialogs: file, list, theme | Only where the owner chose |
| The records copy folder | Kit, `records backup` | **Back up now**; every 6 h | Manifest `writes`; never deletes a copy |
| Safe copy destinations | Kit, `safe-copies` | **Copy now**, **Restore**, **Let go** | Manifest `writes`; a yes first for two |
| A Windows scheduled task | Kit, `safe-copies schedule` | The daily run's time | Manifest `writes`; a time of day |
| The kit's cache | Kit | Watches, decompiles, archive | Manifest `runs` or `writes` |
| A game's `Mods` folder | Kit, `installs` | Mods page moves, **Encode** | Manifest; confirmed; refused while the game runs |
| A game's active mod list | Kit, `mod-list` | Mod list changes | Manifest; backup; refused while game or RimSort runs |
| A repository's Workshop page | Kit, `steam-publish` | **Save the page**, **Prepare** | Manifest; a catalogued repo |
| The Steam Workshop | Kit, `steam-publish`, `mod-list` | Upload, update, subscribe | `owner-press` or `writes`; a yes |

**In memory, for one run only.** A restart forgets these, on purpose: **a press is refused for anything this run was not shown.**

- Files a kit answer named (`viewable::remember`).
- The Publish page's last mods and Workshop items, and the Mod list's last listing.
- The Explorer's held snapshot.
- Each game's last log faults (`logs_page::remember`) and last changelogs (`changes_page::remember`).
- Each repository's last update check (`other_code_page::remember_check`).
- The one question last prepared for an AI service (`ai_help.rs`).
- **Publish's Pictures tab**: each mod's card list, as its page reading named it, and the card names its last check named.
  Draw takes only that list, and Use the new pictures only those cards. The pictures it shows, current and previewed, join the
  screenshot whitelist. The previews are the kit's, in its cache.
- **Publish's gallery**: its last shown fingerprint per mod, consumed by a send. Screenshot paths from the kit and the Open
  dialog join the same whitelist.

Plans, copies, downloads and gallery receipts are the kit's local state, outside the repository, described in its
`docs/workshop-publishing.md`; the host writes none of those itself.

## The security gates

Each change passes every gate below that applies to it, in the host, at the moment it runs.

- **The window cannot reach the system.** Its only Tauri permission is `core:default`
  (`src-tauri/capabilities/main-window.json`), and the content security policy in `tauri.conf.json` keeps it to its own files.
- **The manifest's effect, read at the press.** `kit::allowed_by_manifest`, `allowed_on_press`, `reads_online` and `offered`
  (`src-tauri/core/src/kit.rs`) refuse a report that has come to do more than the page expects.
- **`owner-only` is never run.** `allowed_by_manifest` passes only `writes` and `runs`; `allowed_on_press` only `owner-press`.
- **The report viewer only reads.** `runnable` (`src-tauri/src/reports.rs`) offers only `reads` reports: a game's own, and
  game-free ones whose manifest `scope` is `machine` (they need no repository; others would read the kit's folder).
- **A reading the program starts by itself** (Home's note after a crash) passes `kit::reads_only` first, so a report that
  came to write or go online is never run unasked.
- **Names are checked before the kit sees them**: `companion_core::checks`, `games::named_repository` and each page's own
  shapes stop paths outside a repository, odd names and long text.
- **Typed text is one argument** (`Args::given`), never an option.
- **Only what this run named**: `viewable::remember`, Publish's `KNOWN_MODS` and `KNOWN_ITEMS`, the Mod list's last listing.
- **The online switches.** `online::is_on` (`src-tauri/core/src/online.rs`) is asked before every call of a kind, on a
  press or by itself. Calls the program makes by itself pass `--automatic`, so the kit keeps the hour's last keyless GitHub
  calls for a press.
- **One way to hand out an address**: `process::open_address` (`src-tauri/core/src/process.rs`). Callers build the address
  from what a tool named. **Opening a copy with its own program** (`changed_files.rs`) goes through it too.
- **Open in your editor** (`companion_core::editors`): only a file inside a listed repository once every link is followed; an
  editor `config/editors.json` names, started directly with its arguments (on Windows only a `.exe`); the system's own choice
  only for a text kind the table names.
- **The owner's press and yes.** The window shows the confirm card; the host takes only what a reading named.
- **The Workshop uploads setting** (`publishing.json`, `uploads_on` in `publish_page.rs`) is read before `upload` and
  `batch-run`; the same file keeps the two batch checks (`batch_checks`).
- **A setup fetch.** The window sends a program's key only.
  - `setup_page::fetch` reads `programs status` afresh and takes the command from it through
    `companion_core::setup::command_of`: the program is missing, the command starts one of `FETCHERS`, `winget` or `dotnet`, it
    is one line of plain words, and what it needs first is here.
  - It runs with `companion_core::terminals`: no shell, no input, its tree ended by Stop.
  - A web page opens only at the `https://` address the kit names (`setup::address_of`).
- **An AI service's gate**: `companion_core::ai::allowed` before every call to one, a question or **Read the models**.
  - A loopback service always. Any other only while AI services is on, and then with a key, or for a program the person logs
    in to (`docs/ai.md`, A4) only when it is on the search path.
  - A program is started by `companion_core::ai_programs` for one answer, with its tools off by its own arguments, in an empty
    folder of its own, without the variables its row names, and is asked only for a model its row names.
  - **Send** takes only the question `ai_help` built and showed, from what the page's last reading named.
  - The model's only tools are the kit's three read-only ones, each call run by the kit's `mcp call` behind its own checks. For
    an online model each report waits, shown whole, for the person's yes (`ai_help::answer_call`) before it is sent.

**The manifest check, step by step:**

1. Read `manifest --json` fresh.
2. Find the command and the named report (an empty name is a command's one unnamed report, as `cleanup` has).
3. Refuse unless its `effect` is one the press allows.

`offered` adds the game and the `surface`, so a page finds "the game's `look-inside` report", never a tool name, and is told in
words when there is none.

**The online kinds** (`companion_core::online::KINDS`), each kept on or off in `online.json`. Each starts on but
AI services, which starts off (`starts_on`):

| Kind | Contacts | Losing it | Used by |
| --- | --- | --- | --- |
| AI services | The AI service the person chose, or the service of the program they log in to | Small | Logs, `ai_help.rs`: **Explain this fault**, on **Send**; Settings, **Read the models** (for a program, its own login check) |
| Gate lights | api.github.com | Severe | Home, `repo_status.rs`: the kit's `repos status` |
| Nightly watch | raw.githubusercontent.com | Severe | Home, `nightly.rs`: `feeds read --root`, each `companion-results` branch |
| Community lists | raw.githubusercontent.com | Small | Mod list, `mod_list_databases.rs`: `mod-list databases --fetch`, the stale ones once a run and all on **Fetch them now** |
| Known problems | raw.githubusercontent.com | Severe | Mod list, `mod_list_page.rs`: `feeds read --from published` |
| Their reports | api.github.com | Small | Logs, `report_links.rs`: another author's issues, on a press |
| Plugins | The addresses each plugin names | Small | Reports, `plugin_tools.rs`: an added plugin's `reads-online` report, on a press, or as often as the person let it work by itself |
| The public list of plugins | raw.githubusercontent.com | Severe | Settings, `plugin_list_page.rs`: the kit's `plugins list` and `plugins fetch`, about once a day while a plugin is installed or a game's own tools are in use, and on **Show the list** or **Look at** |
| A game's own tools | github.com, raw.githubusercontent.com | Severe | Any page of the game, `game_tools_page.rs`: the kit's `game-tools release` and `game-tools fetch`, by itself while they are wanted and missing, or newer on the public list |
| Updates | github.com | Small | `updates.rs`: the latest release and a newer installer, once a start ([Updates](#updates)) |
| Workshop pages | api.steampowered.com, steamcommunity.com, store.steampowered.com | Small | Publish, `publish_page.rs`: **Read Steam back** (`pull --write`); Mod list, `mod_list_steam.rs`: **What players say** (`steam-workshop report`; the game and its DLCs, `steam-reviews`) |

### What each page's host checks

The mechanism behind each page's rule in `AGENTS.md`. Every change also passes the manifest check above.

- **Mods** (`installs_page.rs`): the repository is one of the game's and keeps `config/installs.json`; the move is `build`,
  `install`, `backup` or `restore`; every mod name is checked. Encoding finds the game's tool by the `textures` surface.
- **Mod list** (`mod_list_page.rs`, `mod_list_lists.rs`, `mod_list_steam.rs`):
  - The changes: `mod-list write --apply` (Save: every id one the last listing named, at most 5,000, none twice, sent on
    standard input), `fix --apply`, `undo --apply`, `sort`, `rules --apply`, `compare`, `load --apply`, `save`, `forget`,
    `export`, `subscribe --apply`, `unsubscribe --apply`.
  - A mod or a list must be one the last `mod-list mods`, `lists` or check named in this run; at most 500 mods in one change; a
    place from 1; a Workshop number well formed.
  - Known problems run `feeds read --root --from published`, best effort, then `mod-list check --known`, which reads only the
    kit's kept copies.
- **Publish** (`publish_page.rs`):
  - Upload and update pass `allowed_on_press`; public is `--update --visibility public --confirm-public`, sent only after the
    second yes. SteamCMD runs with `--new-console`.
  - **Save the page** is `page --write` with the text on standard input (at most 64 KB, `run_with_input`) and `--expect` the fingerprint the text was read with, so a file changed since is
    never written over; **Prepare** is
    `notes --write` then `prepare`.
  - A repository must keep `config/workshop-publishing.json`; a mod or item must be one the last reading named (`KNOWN_MODS`,
    `KNOWN_ITEMS`).
  - **Send several at once**: `batch-plan` passes `reads_only`, and the host keeps the plan it showed per repository
    (`SHOWN_PLANS`). `batch-run` passes `allowed_on_press`, only for the mods and the public choice of that plan, which the yes
    takes back, after a fresh `batch-plan` gives the same fingerprint, passed on as `--expect`.
- **Memory** (`memory_page.rs`): the tool by the `memory-watch` surface. The length is one offered, a label passes
  `checks::label`, a watch's name has the kit's shape, and a mark is one line under 200 characters, sent after `--`.
- **Performance** (`performance_page.rs`): the tool by the `performance` surface; `record` passes `allowed_by_manifest`
  and holds `RECORDING` while it runs. A length is one offered, a label passes `checks::label`, a recording's name
  `checks::stamped_name`, a method `checks::method_pattern`, a mod's name is one plain line; names are sent after `--`. The
  window links a report's refs through `src/lib/reports/refs.ts`, never by reading words.
  **Costs**: `costs` by the same surface, read once a game and kept for the run by `src/lib/performance/costs.svelte.ts`, which
  every page's cost tag reads.
- **Save explorer** (`save_explorer.rs`): `schema`, `search` and `thing` by the `save` surface, each `reads`. A save's
  name passes `save_name`, a part `place`, an ID `thing_id`, a search `checks::search_pattern`; typed words go after `--` or as
  one `--option=value` argument. The window links the kit's `thing` and `place` refs to the page's own focus keys.
- **Explorer** (`explorer_page.rs`): `look-serve` by the `look-inside` surface. A request's kind is from a fixed list; a type name
  passes `checks::type_name`, an address `checks::memory_address`, a filter is one line under 80 characters, and every number is
  held to its range (`MAX_SKIP`, `MAX_TAKE`, `MAX_HOLDERS`, `MAX_SAMPLE`).
  - **The checks with the game frozen**: `look-check` by the same surface, still `runs`, with fixed arguments
    (`--freeze --json`) and nothing from the window; any held snapshot is let go first. The kit's reader lets the game go at
    120 s and the kit thaws it if the reader stops first; if the program is closed mid-read, the kit's process runs on to its end.
  - **Browsing frozen** (`explorer_frozen_ask`): a checked request becomes one frozen run (`frozen_request`): the overview
    (`look`), a kind's first page (`look-kind`, its type, take, largest and filter as arguments) or the checks. Anything else is
    refused, since an address means nothing after its read.
- **Changes and the code viewer** (`changes_page.rs`, `changed_files.rs`): the repository is one of the game's and the changelog
  a plain path inside it (`checks::changelog_path`). A file's bytes are handed over only for a binary file the kit's last answer
  for that repository and commit named, read with git, at most 64 MB. **Open with its own program** copies into
  `opened-copies/` and opens only a kind the kit named as media.
- **Pictures and sounds elsewhere** (`viewable.rs`): only a file a kit answer named in this run (each changed file in every copy
  of a mod, each preview, each picture and encoded texture of a pair), of a kind the window draws or plays, at most 64 MB.
- **Picks** (`picks_page.rs`): see the worked example. Only repositories that keep `config/picks.json` are asked.
- **Timeline** (`history_page.rs`): the repository is one of the game's, the changelog a plain path inside it, the commit or
  moment plain text of the right shape (`checks::commit_hash`, `checks::moment`).
- **Settings** (`settings_page.rs`, `pick.rs`): `settings set`, for a key and value that pass `checks::setting_key` and
  `setting_value`. Windows' picker (`pick.rs`) only answers with a path; saving it is the same press as typing it.
- **Add a project's folder** (`games::add_folder`, 0.240.0): the folder must hold `.git`; its name makes the id, with a number where that is taken.
  Written as an added game is. A list begun this way takes the folder's parent as its root.
- **Add a game** (`companion_core::games::add`, `games_page.rs`): the id, the name, the Steam game, the data folder and every
  repository are checked again; the list as it was is kept in `games.json.before-add`; the new list is written beside and
  renamed over.
- **Their code** (`other_code_page.rs`): reports by the `other-code` and `updates` surfaces.
  - A name goes after `--` and must have the shape of a type or member; a kept file is a plain `.dll` name.
  - **Decompile** only for an assembly the kit's `holder` named in this run.
  - **Keep the new builds** is `rimworld-archive snapshot`, found by the `updates` surface.
  - **I've read it** is the kit's game-free `reviews mark --kind temporary-patch`, only for a row and build the repository's
    last update check in this run asked about (changed or removed, with its build), the row as one argument and the build
    hexadecimal.
- **Clean up** (`cleanup_page.rs`): `cleanup` lists; deleting passes each chosen group as its own `--group` argument.
- **Code map and How it connects** (`connections_page.rs`): the game (`games::valid_id`, named with every question), the
  repository, a thing's id (`checks::node_id`: a language's prefix, or `data:` for a thing a game's data files declare), a
  commit, and a search of one line (`checks::search_pattern`).
- **Plugins** (`companion_core::plugins`): each on by the person's choice, or by default where its signs in
  `config/plugins.json` are found.
  - One that is off has its commands taken out of what `kit::read_manifest` gives, so every check of a press refuses them and
    says which plugin to switch on.
  - **Those of plugins a person added are put in** (`plugin_store::Store::joined`) while each is on and allowed;
    `kit::run_with_input` hands their commands to `plugin_tools`, which checks everything again and is the only way one runs.
  - **A plugin's own page** asks by the name its opening was given; the host knows whose it is. Its limits: four at once, 64 KB
    of input and, for a report that goes online, a press just before.
- **Report links** (`report_links.rs`): the kit's `issue-links where` names each mod's repository; our new-issue text is kept
  first in `report-drafts/report.md`; listing their issues is `issue-links issues`, keyless, with Their reports on.
- **Records** (`records_backup.rs`): `records backup` into the folder the setting `recordsBackupPath` names.
- **Safe copies** (`safe_copies.rs`): `safe-copies run`, `verify`, `restore`, `let-go --apply`, `schedule`, `small` (large files kept small in place; `--apply` and `--off` on a press) and `pack` (a preview
  without `--apply`, for every list on the games list); set names and times of day are checked.
- **Settings in play** (`settings_play_page.rs`): the game's reader is found by its surface, `settings-in-play`; one mod at a time,
  since every value at once is some 28 MB. `put-back` runs only for a file and time the last answer offered, and writes only after
  a preview.
- **Tests** (`tests_page.rs`): a repository of the game that keeps a test list; the row, the verdict and the note checked,
  the note made one line. This repository keeps one of its own, [`test-list.md`](test-list.md).
- **What is known** (`known_page.rs`): the kit's `known`, which only reads. A page's lines, or one thing by its kind and key, each
  field checked. Both run in the Panel lane, so no page waits for them; only the lines are kept. The window's half is
  `src/lib/known`, and the thing is always the one in the address.
- **Decisions** (`decisions_page.rs`): as Picks: a plain repository name on the list, ids checked, words made one line.
- **Game files** (`game_files_page.rs`): `game-files report` only reads; Show in folder only for a file inside a folder the last
  report named, or something made that a list named (`game_extras_page.rs`, which also reads a crash only when the Timeline's list named it).

**Addresses** reach the system only through `open_address`: a mod's Workshop page in the Steam client or the browser for a
number a reading named, or the address its own files gave a listing (`links.rs`), a Workshop search for the game's own app id, a GitHub address for a repository the kit's `issue-links where`
named, or a way to give that `config/giving.json` holds an address for (`giving.rs`; none yet, so About shows none).

## How each part works

One table for each piece. The kit runner, progress, the state table, the gates and each page's host checks are above, and not
repeated here.

### Home ("where was I?")

**Three tabs** (`PAGE_TABS.home`): **Needs you**, **Recent work** and **Repositories**. Needs you is one list, each note a row
drawn with `src/lib/home/NoteRow.svelte`; the tab's mark counts the list. A note decides whether it shows.

| On the page | Where it comes from |
| --- | --- |
| Games, most recently worked on first | The newest commit across the game's repositories |
| The opening sentence and the last thing done | That newest commit |
| Left unfinished | `git status`: files changed but not committed |
| The latest work | The newest eight commits, across the game's repositories |
| Not released yet | Each changelog, the repository's own and one per mod in `mods/`: entries under Unreleased, and the newest version marked Draft |
| Open work | `docs/development/outstanding-work.md`, where a repository has one: tables with Item and Status columns, counting statuses that begin open, in progress, waits, waiting, blocked, proposed or done except |
| Couldn't be read | Any repository that is missing or has no history; the rest of the page still shows |

- `PHOBOS_COMPANION_GAMES` names a games list other than `.local/games.json`.
- A test proves a git read leaves the index unchanged.
- Dates read from a repository are drawn in the `observed` colour; "how long ago", worked out from them, in `comparison`.

### Reports and charts

| Part | How |
| --- | --- |
| Tables | Numbers sort as numbers, through the `values` the kit adds beside each table; a column that isn't all numbers in one unit sorts as words. **Show more** asks the tool for five times as many rows, up to 5,000 |
| Charts | A chart block in a kit report (`docs/manifest.md`): bars or a line, series and reference lines, each with a role, never a colour. `chartOptions.ts` turns it into ECharts options as plain data, tested without a browser. SVG, loaded only when a report has a chart; a failed load shows the numbers instead |
| Facts | A report's `facts` (label and value), drawn by `ReportView` as small cards above the opening lines |
| Look up | The page's second tab (`PAGE_TABS.reports`). `lookup.rs` finds the game's `definitions` reports by surface (rimworld-defs' `who`, `show`, `patched`), checks the name (`definition_name`: letters, digits, `_ . -`, `*` and `?`) and passes it after `--`. `LookUp.svelte` keeps the name and the look in the place's focus. The answer is `companion_core::kit::Answer`, shared with `other_code_page` |

### Atlas

| Part | How |
| --- | --- |
| Data | `rimworld-save atlas`: one globe block of tile positions, each tile's neighbours in order, one value per tile per layer, places, lines, tags and region labels; about 45 MB of JSON and 1.1 s for the owner's world once the save is indexed |
| Drawing | One texture holds every tile's colour, another the overlay, so a new view rewrites a texture, never the geometry. It draws only when something changes |
| Picking | The point under the pointer on the sphere, then a walk from tile to nearer neighbour |
| Colours | Biomes and hills bring the kit's own colours (`atlas-palette.json`); the other layers use ramps that serve light and dark alike |
| Moving | Every move has a button and a key; drag and the wheel are shortcuts |
| The game's look | `docs/design-record.md`, "The atlas as the game draws it". **Handedness**: a left-handed game's planet (`handedness`) sits in a mirrored `Group`, so every point the scene is told about stays in the planet's coordinates. **Seas**: a per-vertex `depth` (`planet.seaDepths`, 0 where land meets sea). **Rivers and roads**: `paths.buildRibbons`, the game's `GeneratePaths` with our own noise (`noise.ts`), each pass drawn lowest layer first. **Places**: a 2D canvas over the globe (`presentation.placeMarks`). **Light**: the kit's sun, on with **Day and night**. **The game's pictures**: the kit names a file for each in the globe's `textures`; `reports::run` hands them to `viewable`; the window reads them through `readViewable` and decodes DDS or PNG (`media/decode.ts`); `art.ts` stacks biome textures and hill sheets into array textures, marks each tile's layer and scatters the sprites |
| The page's top | The globe's description is the lead (`globeCaption={false}`). At 960 px wide or more the tile panel and the key stand beside the globe; narrower, beneath it |

### Tests

| Part | How |
| --- | --- |
| Reading | `test-pass report --all --json` for every repository of the game with `config/test-evidence.json`: the rows, the game's seen-in-play notes and the verdicts so far |
| Verdicts | Passed, Failed (with an optional note under 300 characters) and Take it back; one JSON line appended to `test-verdicts/<repository>.jsonl`. It keeps `versions`, `{product ID: version}` as installed then (the kit's `products installed`); left out when nothing can be read, and never a reason to refuse the verdict |
| Into the test list | Not by this program: the kit's `test-pass apply --apply`, run by an agent session or the owner |
| Joined to code (L3) | The kit's `test-pass code`: every string in the code that is a mapped key, or starts with a mapped prefix, placed in the thing holding it; a type watches what its members note. Waiting rows are shown by version, for the products `config/products.json` says how the rows write |

### Installer

| Part | How |
| --- | --- |
| The bundle | Tauri's NSIS target (`bundle.targets: ["nsis"]`), run by `npm run installer` with build output outside the repository; for the current user, no administrator. `productName` carries a curly apostrophe, since Tauri's NSIS script quotes the shortcut name with straight ones. The gate builds with `--no-bundle` |
| The runtime | `scripts/installer.mjs`: Python 3.14.10's portable build, pinned to python.org's SHA-256, unpacked with a `._pth` naming the kit beside it, and the plain kit: the submodule's without any game's own tools (the kit's `game-tools split`). All in the build folder, outside the repository |
| Into the installer | NSIS installer hooks copy it to `<install folder>\runtime`, after clearing the kit and tools of the version before, and remove it on uninstall. Not Tauri's resources: Tauri drops the drive letter from an absolute resource path, and a copy inside the repository would be synced |
| Tools still at work | `scripts/installer-wait.nsh`, in the same hooks: before it writes over the runtime, the installer waits until neither the installed Python nor a compiled tool is running. After ten seconds it asks whether to wait on or end them, and again each minute; a silent install ends them after a minute. Only what runs from `<install folder>\runtime` is ended. **The Companion ends its own readings as it closes** (`at_work.rs`), and Windows does when it crashes (`process::Tied`): what the kit's manifest says only reads, never a tool that builds, installs or writes |
| The compiled tools | The same `game-tools split` builds them (`programs bundle`) with this PC's cargo and .NET 10 SDK, into `<runtime>\tools`, and those only one game uses into its package; a failure stops the installer before anything is built. The installed kit's `native.bundled_dir` is `<install folder>\runtime\tools`, looked in first. The reader is framework-dependent (about 0.25 MB, needing the .NET 10 runtime) |
| On Linux | An AppImage, with the same runtime carried as its resources and copied beside the data folder by `carried.rs`: [linux.md](linux.md) |
| The games list | `games::list_path_from`: the same order as `kit::locate`; then the list the settings name (`companionGamesPath`), while it is there; else `games.json` in the person's own data folder. `games::start` begins an empty one |
| First steps | `FirstSteps.svelte`, on Home while no game is listed: `WithAgents.svelte` (the sessions' line and what waits, or a button to show those pages), the folder projects are kept in (or none), then Add a game from Steam, and `AddFolderPanel.svelte`. Every other page about a game shows `NoGameYet.svelte` then (0.240.0) |
| git | `git::available`, on Home's reading; a line above every page when it is missing |
| What else is needed | The kit's `programs status`, a read-only report with a question, so Reports lists it; About's "Which other programs do the tools use, and are they here?" opens it |

The window's content policy allows `blob:` pictures and sounds (`media-src 'self' blob:`).

### Mods

| Part | How |
| --- | --- |
| Reading | `installs status --json` for every repository of the game with `config/installs.json`; again when the window regains focus (after 15 s) or on Read again. Read unredacted, for the folders |
| Gains and losses | From the changelog each copy carries: an entry one has and the other lacks. Matched by text, so an Unreleased entry that later gets a version is neither |
| Moves | Install from the repository, Back up the installed copy, Go back to this, each confirmed on the card. Going back and installing wait for the game to close. Nothing is deleted: the replaced install becomes a backup |
| Before you play | Built from both readings: needs a build, changes not installed, mods never installed, textures stale or never encoded, the game running. Each line carries the button that does it |
| Build | `installs build` (the repository's `deploy.py --build-only`); writes only inside the repository, so no question, and allowed while the game runs |
| Install everything that changed | Mods whose changelog, files or build differ, one `installs install` per repository with every mod named: one run, one restart |
| Textures | The kit command for this game whose status has the `textures` surface (`rimworld-textures` today), with the settings file a repository names |
| A mod never installed | `presentation.newMods` and a `mods-pre-new` line in `preflight`, marked ● as worth knowing, not ◆ as left to do. Its button uses the same confirmation as Install everything that changed (`Asking` `all`, with `fresh`). Both installs of several mods warn, naming them, when any has uncommitted changes |
| Settings list at once | The last list read for a game is kept in the window's own storage (`ledgerMemory.ts`) and shown at once while the read checks it |

### Changes and the code viewer

| Part | How |
| --- | --- |
| Finding the code | The kit's `changes entry`: the oldest commit in which the entry's opening appears in its changelog (`git log -S`), then that commit's diff. Every entry has its commit from `git blame` by version, so one button stands for each run of entries one commit wrote |
| Order | Code, then data and definitions, then words, then other files; the viewer opens the code file with the most new lines, and the code before its tests |
| Rich text | `RichText.svelte` shows `**bold**` and `` `code` `` as such, never as markup |
| Rebuilds | The kit marks an assembly whose own sources are unchanged as only rebuilt, and names the sources when they did change: two states, Only rebuilt and Files differ |
| Code colours | Shiki 4.6.0 with VS Code's grammars and its JavaScript engine (no WebAssembly), in `shikiCore.ts`; each grammar a file of its own, fetched on first use. `highlightCore.ts` asks a worker (`highlight.worker.ts`); where none starts, the window reads it itself. Plain text shows first |
| Which colour a piece takes | `scopeRoles.json`: VS Code's Dark+ selectors, each under the role whose colour Dark+ gives it. Shiki matches a piece's scopes against them through a theme of stand-in colours, one a role, read back as the role |
| Lines lit | The kit's `at`: a thing's file and lines as declared at that commit. `linesOf` (tested without a screen): an unchanged or added line by its number as the code now stands; a removed line by the line before it. The viewer holds the chosen thing; the buttons over the lines, the buttons over the picture and recentring the picture (`onrecentre`) all set it. `askChanged` keeps each commit's answer for the run |
| Names to follow | The host's `connections` question `names` (a repository C# file, checked by `checks::repository_file`, and the commit) runs the kit's `connections names`: MSBuild lists the file's project and those it refers to without building, and the names reader (Roslyn) gives each name's kind, signature, documentation id and declaration, with its lines when it is this repository's. `askNames` keeps each file's answer for the run. `names.ts` (tested without a screen): `wrapNames` marks each name in a line's coloured HTML (an entity counts as one character; a mark closes at a colour's edge), `nodeIdOf` turns a documentation id into a connections id, `step` moves between names by key. `NameCard.svelte` shows the one pressed. About 4 to 7 s a file |
| Calls and rings | The host's `connections` question `calls` (a commit, `checks::commit_hash`; the game, `games::valid_id`) runs the kit's `connections calls --game`: the names reader reads the commit's C# files before and after, and the kit compares each method's calls and finds the rings holding a changed method, reading the game's own methods from its install when the game's adapter can. `askCalls` keeps each commit's answer for the run. `calls.ts` (tested without a screen): `methodsFor` chooses the methods for the thing in the middle, `callRows` makes rows for Before, After or The change (with moved to and from), `callsPicture` and `ringPicture` draw a method's calls and a ring round an ellipse, every arrowhead computed, so the drawing needs no ids. Both are sized from their text (a `Measure` with the page's own font; `estimate` in tests) and drawn at 1:1. `CommitCalls.svelte` sits under the picture in `CommitConnections.svelte`, for a commit that changed C# only. About 7 s a commit |
| Jumps between data and code | Every `connections` question carries `--game`, so the kit adds what the game's table (`games/<game>/data-names.json`, read by the kit's game-free `data_names`) says crosses between its data files and its code: translation keys and data objects as things of the graph, a `uses` connection from whatever holds a line that names one, and in `names` each rule's names. A name carries `rule` and `ruleWords`, `outside` when nothing in the repository has it, `their` for a class another author's code may hold, and, on a C# name read exactly, `also`: the data thing its declaration stands for (a DefOf field's Def). `names.ts`: `asAlso` makes that thing a name of its own; `sameDeclaration` rings two names of nothing here that one rule read alike. `NameCard.svelte` says the rule and shows the also-thing with its own How it connects; it keeps to half its pane (`50cqh`). A data file (`.json`) is asked for its names too; one no rule reads comes back empty. On phobos-rimworld: about 9,400 names by 10 rules, the first read about 17 s, then about 1 s a question |

### Updates

| Part | How |
| --- | --- |
| The updater | `updates.rs` in the host: once a start, when the `updates` kind is on and `plugins.updater.pubkey` in `tauri.conf.json` is set, Tauri's updater (`tauri-plugin-updater`, used from the host only; the window has no permission to call it) reads `latest.json` from the latest published GitHub release, fetches a newer installer, checks its signature and keeps it in memory. `RunEvent::Exit` installs it without reopening; `updates_install` at once, reopening, after `before_exit`. The window polls `updates_status` while it works (`src/lib/updates`). `.github/workflows/release.yml` builds each `v*` tag with `npm run installer` and the key from the secrets; `scripts/release-files.mjs` writes the draft's files (tested by `scripts/release-files.test.ts`) |

### System activity

| Part | How |
| --- | --- |
| The meters | `companion_core::activity`: a thread of the host reads the whole computer once a second with `sysinfo` (CPU, memory, disks, every network card but the loopback) and the Companion's family: its own process and every descendant, the list read every fifth second (about 16 ms a reading). The last 60 readings are kept; `ActivityMeters.svelte` in the status bar asks for them each second while the window is in view (`activity`) and draws each measure's value and a sparkline (`src/lib/activity/presentation.ts`, tested without a screen). Network has no share: no program's part of it can be told |
| Quiet while a game runs | `companion_core::playing` (0.253.0) is handed that same list of programs, so nothing more is read: a game on the person's list runs when a program has its name, or when Steam says it started it (`RunningAppID`). With no window the list is taken once a minute. While one runs, `lanes` gives readings ahead one turn with 15 seconds' rest after each, and the window's own looks are taken one time in three (`quiet.svelte.ts`, `lessOften`). Nothing a page asks or a person presses passes through either. `QuietMark.svelte` says so in the status bar |

### Setup

| Part | How |
| --- | --- |
| Programs | `setup_page.rs` reads the kit's `programs status` and shows the rows of every game's and the listed games' programs (`companion_core::setup::rows`). **Fetch** runs the kit's command for one missing program on the person's press (the gate "A setup fetch"); its output is kept, tidied (`setup::tidy`: a redrawn progress bar keeps its last drawing) and read by the window each second while it runs. When it ends, the host reads Windows' search path afresh from the registry (`setup::fresh_path`), so what was just installed is found without starting again. Home's line (`SetupNeeded.svelte`) reads once a run; git keeps its own line on every page |
| A page's line | `PageNeeds.svelte`, drawn by `App.svelte` above every page: the rows whose `pages` name it, from `config/setup-pages.json`, which the host embeds (`setup::checked_pages`) and a test holds to the page names. A program the kit adds joins that file when a page uses it |
| Starter files | Each listed repository's readiness (`setup_page::readiness`: found, kept with git, and each starter in `config/repository-starters.json` present or not, a changelog found as the kit's `changes` finds them) rides on the same reading; `setup_write_starters` writes the ticked ones through `companion_core::starters::write` (a plain path inside the repository, `create_new`, the folder checked to be the repository's after it is made) |

### Timeline and Settings

| Part | How |
| --- | --- |
| Facts from git | The kit's `history timeline` reads every commit that touched a changelog, back to the first, once, and keeps the facts in its cache (about 4 s the first time for phobos-rimworld, under a second after) |
| Facts from this PC | The history log, one JSON line a fact, one file a game, in this program's own folder by default; the kit's installs, deploy and texture encoding write it as they work |
| Day by day | Ten days at a time; each fact with up to eight entries. Mods installed, backed up or taken back together (one repository, one minute) are one row |
| The chart (0.242.0) | `rivers.ts` says where every river, day and mark lies and `sea.ts`, `scenery.ts` and `leviathan.ts` what is drawn about them, with no screen, so they are tested; `marks.ts` has one drawing for each kind of fact. `Chart.svelte` only draws, and its days and names are buttons. `partsOf` puts a day's facts in parts, each fact in one |
| As it stood | `history at`: the changelog at the fact's commit, or, for a fact from this PC, at its moment; each entry marked kept, reworded or taken out since, with the commit that wrote it then |
| What was I running then? (L4) | Every mod's installed version at the end of a day, from the history log |
| Merges (S3) | An ended lane says "(merged into X)", and **Follow it into X** shows X's lane |
| Screenshots | `game-files screenshots` lists the game's folder and Steam's without sizing the data folder (0.3 s for 330 pictures). `screenshot` hands one picture's bytes over raw, only for a file a list named in this run, under 64 MB. Small pictures are drawn in the window: decoded, shrunk to 360 pixels wide as a JPEG, kept for the run, two at a time, only once scrolled into view (`src/lib/gamefiles/shots.ts`). A `picture` dialog the App draws from the trail shows one whole |
| Crashes (0.253.0) | `game-files crashes`, asked beside the facts as screenshots and saves are, and made facts of the whole game in the window (`crashFacts`), so they have no river. **Read this crash** asks the kit's `crash-dump` for that very file |
| Settings | `settings list` names every repository on the owner's list, so a repository's own settings show; `settings set` writes only the central file. Each setting is one line that opens (the kit gives each a short `name`) |
| Pickers | `pick.rs` (Tauri's dialog plugin, host only) opens at the setting's value or the nearest folder above it and answers with a path |

### How code connects and the Code map

| Part | How |
| --- | --- |
| The facts | The kit's `connections`: C# exact from the built assemblies through the kit's assembly reader (calls, fields, inheritance, overrides, Harmony patches), placed in the source by its scanner; XML Defs, Lua and Python by their own rules; every connection marked exact or by name. .NET's own library is left out |
| The layouts | Around it (hubs by kind, up to 14 members fanned beyond each, the rest on a "more" node that opens the list), a flow of calls (columns from callers to callees, two steps each way), and a list |
| Drawing | SVG, from `layout.ts`. Dashed lines are by name, dashed circles outside the repository; rings mark what the commit changed |
| A thing's history (L2) | **Show its history**: the kit's `connections history`, git following its lines back; newest 25 commits |
| Patch badges (L5) | For the thing in the middle, each method it patches with the other active mods on it (the kit's `rimworld-patches targets`) and what the newest update changed in it (the last 30 days), found by the `patch-targets` surface. A red dotted ring marks a method three or more other mods patch, or one the last update changed |
| What is missing (0.228.0) | Every answer carries `limits` (kit 1.342.3): what could not be read, and why. Each part tells the page through `tellLimits`, and the page shows them once, above everything, with `LimitsNote`. Such an answer is kept nowhere: `askOnce`, `patchTargetsOf` and `kept_answers::lacks` let it go, and the page is not kept in memory |
| Their code | `kit::offered` finds the command by surface. The kit's `rimworld-code show` (public clones first, then `.local/decompiled`, then the kit's own decompiles; each line's own number kept), `holder` (the assembly and mod) and `decompile` (on a press, into the kit's cache). The panel stands above the Code map's results, under the focus key `their`; the first 400 lines are shown |
| Updates | `rimworld-archive list` and `compare`, optionally `--show` one declaration, under `update`, `owner` and `member` |

### Keyboard shortcuts

| Part | How |
| --- | --- |
| When a key acts | `registry.ts`: a view offers its moves while it is on screen; a press goes to the newest view offering it; never in a text box or in a part that takes keys itself (the globe), never when something else handled the press, and outside a dialog only while no dialog is open |
| Changing them | The Settings page's "Change keyboard shortcuts" dialog. A key another action has is refused in words; Tab, Enter, Space and Escape are kept |
| Keeping them | `shortcuts.json` holds only what differs from the defaults, and which set of keys is in use, so new defaults still arrive |
| Shared keys | `TOGETHER` in `actions.ts` says which scopes work at once, and the shortcut check refuses a shared key only between those. `keyOf` names Shift before a letter |

### Cross-links

| Part | How |
| --- | --- |
| Back and Forward (N1) | The trail keeps page, game and open dialog as one; the , and . keys and the mouse's side buttons walk it. A link to a dialog on another page arrives in two steps, so Back closes the dialog first. On the Code map each new thing in the middle is a step |
| Go to anything (N2) | The / key; the tools' existing searches asked together. Timeline facts are searched as versions written, released, installed or gone back to |
| Addresses (N3) | `dthorga://page/game?key=value`; the keys each page reads are in [cross-links.md](cross-links.md) |
| The log chain (L1) | The Logs page shows the kit's grouping (the 60 most serious kinds, the kit's `--brief`); **Find in the code** searches every repository of the game for a stack step's method; **backups from before this** opens the Mods page at that mod's newest backup from before the change |
| Tool kit pins (S2) | Home's panel per game, from the kit's `pins status` (the pin HEAD records, read against the kit's own changelog) |
| Home's links (S4) | A latest commit opens its code (the host sends each commit's hash); a mod not yet released opens Changes at its changelog (`product` in an address) |

### Make-up

| Part | How |
| --- | --- |
| The facts | The kit's `makeup` (now, growth, churn, census): committed files only, products from changelog folders and each C# project's `<ModFolder>`, kinds by extension and folder |
| The pictures | ECharts treemap, stacked bars and stacked area through `OptionChart.svelte`, the one component that talks to ECharts. One fixed colour a kind; heat is one blue ramp |

### Code health

| Part | How |
| --- | --- |
| The facts | The kit's `code guards --all` and `code repeats --top 0 --all`, by `code_health_page.rs`, each only while the manifest calls it `reads`; guards only where `config/code-guards.json` is |
| Speed | Both answers kept (`config/kept-answers.json`) by game and repository, and held in memory; the repeat finder keeps each file's reading in the kit's cache |

### Texts

| Part | How |
| --- | --- |
| The facts | The kit's `words list` by `texts_page.rs`, only while the manifest calls it `reads`: each text with its proof, what was said of it, and how all of them stand. A game with no table is told so in the kit's words |
| The window | `src/lib/texts/`: each reading has a number and only the newest is shown; an answer kept is shown in place, without another reading. Whole design: [texts.md](texts.md) |

### Open in your editor and Follow along

| Part | How |
| --- | --- |
| The editors | `config/editors.json`, read by `companion_core::editors`: how each is found on Windows, Linux and macOS (whole paths with `%NAME%` and one `*` for a version folder; names on the search path, and the program a launcher starts; Visual Studio's `vswhere`), and its arguments with `{file}`, `{line}` and `{column}` |
| The press | `open_in_editor` (`lib.rs`) → `editors::open`: the line and column from 1; the repository from the games list (`games::named_repository`); the file a plain relative path, still inside the repository once every link is followed (`editors::inside`); the choice in `editor.json`, else the first found. Started from the repository's folder, never through a shell. The system's own choice goes through `process::open_address`, only for `textKinds` |
| Follow along | `follow_along.rs`: a thread looks at `editors/following.json` and `open.json` every 750 ms by time and length, reads one only when it changed (`companion_core::follow`), and tells the window through the channel `watch_editors` gave: the place while Follow along is on, each new open request (never one there at the start). The window reads the address with `placeOf`, goes there, then asks `editor_come_forward`. `FollowAlong.svelte`, on the Code map, asks `connections around` and `history` once the editor has stayed on one thing 1.5 s |
| The window | `src/lib/editors/`: `OpenInEditor.svelte` is the one button, placed wherever a file and line are shown; `keyed` offers **Shift + E** (`editor.open`) for the one place a view is about. `EditorPanel.svelte` is the setting. Whole design: phobos-modkit `docs/editors.md`; [design record](design-record.md), "Open in your editor" |

### Features for agent sessions

| Part | How |
| --- | --- |
| Screen notes | The picture is drawn before the dialog opens, so it shows the page, not the dialog. The host writes `picture.png` and `note.json` whole, into a folder made beside its place and then moved; the id is the owner's local time (`20261119-101500`), the time inside is UTC. Sessions read them with the kit's `screen-notes list`; Home shows open notes and the newest five dealt with. A note may be a question, begun in the dialog or by a part's `AskSession.svelte`, which sends the part marked `data-ask` around it, its text too; saving copies a line naming the note's folder. **Ask the AI** in the same dialog sends the question to the AI service the person chose, without the picture, and keeps no note (`docs/ai.md`). **A page with an editor marks it with `edits`** (`src/lib/notes/editing.ts`): its source, unsaved changes too, goes with a note as `editing`, and the files it names may be ticked as `mayChange`. A saved note goes to Claude Code's panel in Visual Studio Code (`companion_core::session_panel`, an address from `config/editors.json`) or the Chat page (`note_session.rs`), filled in, never sent |
| Claims board | The kit's `claims`: one file (`claimsPath`), changed under a lock file and written whole; a thing is its words, ignoring case and spacing. Shown at the foot of Sessions, and read only |
| Sessions (0.236.0) | `sessions_page.rs` runs the kit's `sessions show` and, in the queue, `sessions checkouts`; its presses, `claims next ID` (a place's ID of twelve hexadecimal digits) and `away sleep` or `here`, run only while the manifest calls them `owner-press` (`kit::allowed_on_press`). The look for changes keeps these three files as a part of their own (`changed::SESSIONS`), so a claim taken no longer reads every page again |
| What next (0.250.0) | `what_next.rs` runs the kit's `next-work show`: with `--kept` at once, which sorts the last reading of the design lists with the sessions, claims and questions of now, and without it in the queue, which reads every list. `WhatNext.svelte` opens with the first and asks for the second where a list changed or the reading is half an hour old, at most every two minutes. The order, groups and turns are the kit's. Presses: `next-work mark`, and `designs_queue_add` with the person's words on standard input. `levelDragon.ts` works out each level's picture with no screen. [Design record](what-next.md) |
| Notices (0.251.0) | `notices.rs` runs the kit's `sessions notices` and takes out the kinds switched off and what was put away (two weeks). `notices.ts` makes three of a kind one line; `NoticesNote` shows them on Home, `LeftQuestions` and `WorthKnowing` on What next. `notice_open` asks the kit again for the session and its folder, and hands `session_panel::open_session` the editor's `resume` address from `config/editors.json`. A question's sentence is under `data-secret`, and kept nowhere |
| The family of sessions (0.251.0) | `sessions_family` runs the kit's `sessions family` for 1, 7 or 30 days, in the queue, on a press. `family.ts` hangs each leaf from its parent; `FamilyTree.svelte` draws it as nested lists |
| Several as one, and an AI's sorting (0.252.0) | `designs_queue_add` takes more slices in `with`, and a name. At level 2, `what_next::read` runs `next-work prepare` before each kept sorting, and says in `notPrepared` why it could not. `SortThese.svelte` asks through `AskAi` (`folded`: its words behind a press): `ai_prepare_sort` builds the question from `next-work sort-ask` and `prompts/sort-work.md`, with no reports offered, and `next_work_sort_check` holds the answer to the lists. Its faults are kept in memory, for asking again. Presses: `next_work_sort_use`, `next_work_sort_plain` |
| Unlisted ideas (0.252.0) | `ideas.rs` runs the kit's `ideas`: `list` with each sorting, `answered`, `keep` and `wave` on a press. `ai_prepare_idea` builds the question from `ideas ask` and `prompts/unlisted-idea.md`. `UnlistedIdeas.svelte` puts one in the person's own handoff form through `WaitingToStart.begin` |
| Waiting to start (0.244.0) | `handoff_queue.rs` runs the kit's `design-progress queue-page`, and `queue-beside` in the queue; its presses are `queue-write`, `queue-not-needed` and `handoff_open`. That one takes the words from the kit as it is pressed, never from the window, and hands them to `session_panel::open_in`: the project's folder is given to the editor first, the link once that start has ended (8 seconds at most), then `queue-opened` notes it. `WaitingToStart.svelte`, `WriteHandoff.svelte`, and `OpenHandoff.svelte`, which Designs has too |
| Messages (0.244.0) | `messages_page.rs` runs the kit's `messages list`, `leave` (words on standard input), `words` for one, and `take-back`. What is being written is kept in `drafts.svelte.ts`, so a reading of the page loses none. [Design record](starting-and-speaking.md) |
| Let your sessions work together (0.240.0) | `sessions_setup` runs the kit's `sessions setup`: which of its lines are in Claude Code's settings, and the lines for the rest with this PC's own paths. `SetUpPanel.svelte` shows them to copy; nothing here writes there. [Design record](first-run-with-agents.md) |
| Where work would clash (0.237.0) | `sessions_page.rs` runs the kit's `clashes show` in the queue; `clashes.ts` turns each place into a sentence, and `Clashes.svelte` draws them. Who changes theirs is the kit's answer; a reason of a newer kit is left out, never guessed |
| The night's story (0.237.0) | `night_story.rs` runs the kit's `story show` in the queue, with `--hours` 1 to 168 or `--night` and a moment shaped as the kit writes one; `src/lib/story/`. A session's key is only good for one answer, so a place names it by its name |
| Its last words (0.238.0) | `story_last_words` runs the kit's `story last-words` for a session's own ID, letters, digits, `-` and `_` only, up to the night's end. `LastWords.svelte` alone holds the answer, lets it go on a second press, in another night or as the page hides, and marks it `data-secret`; `ScreenNoteButton.svelte` covers such parts before it reads a page's text |
| The night sky | `src/lib/story/sky.ts` works out every lane, star and hill with no screen; `marks.ts` has one shape for each kind, used by the sky, the list and the key |
| The dragon | `src/lib/sessions/dragon.ts` works out where everything lies from `presentation.ts`' stretches and turns, with no screen, so it is tested; `Dragon.svelte` only draws. Colours are theme roles; the stark theme has bars in its place |
| The code behind a change (0.239.0) | `CodeViewer.svelte` holds which file and which way of reading; `change.ts` turns the kit's answer into numbers and names, files gathered by folder; `ChangePicture.svelte` gives that to one of `src/lib/code/pictures/`, whose geometry is worked out with no screen. A new picture is a component with the same `PictureProps` and a line in `kept.ts`. Sums that pictures share are in `src/lib/shell/drawing.ts` |
| The clutch on Changes (0.241.0) | `clutch.ts` says where every egg, nest and lantern stands, `clutchEgg.ts` cuts a shell into bands, `clutchMother.ts` draws the dragon round them and `clutchLooks.ts` gives each kind of entry its colour and pattern; none knows a screen, so all are tested. `Clutch.svelte` only draws, and its eggs and nests are buttons |
| Decisions | Each repository's `config/decisions.json`, read by the kit's `decisions list --at-work` over every repository on the list, this program's own and every one a session works in (0.240.0), a worktree's own questions under its repository's name; the last answer line decides, so an answer can change until an agent acts on it. One given to an earlier card under the same id is set aside by the kit, and the card stays open (0.232.0) |
| Shown or hidden | The plugin `agent-sessions` (below). `src/lib/agents/state.svelte.ts` only asks whether it is on |
| The Guide | `for: agents` marks an entry; it says so at its top with "Show them, in Settings" while they are hidden, and is listed last |
| Empty pages | `GuideLink.svelte`: Changes, Mods and Tests lead to "Make a repository ready for the Companion" |

### Plugins

The design and the owner's answers are in [plugins.md](plugins.md).

| Part | How |
| --- | --- |
| The list | `config/plugins.json`, read by the host (`plugins::all`) and the window (`src/lib/plugins/list.ts`), so they never disagree. Its description says what each field is for |
| On or off | `plugins::status`: the choice in `features.json` (`plugins`, by id; the older `agentFeatures` until that plugin is chosen again), else the row's `starts`. `found` is on when a sign is found: a file in a listed repository, something in the program's folder, or a game on the list |
| In the host | `kit::read_manifest` works the manifest out afresh each time and keeps the names of the commands it took out, so a refusal says which plugin. `plugins::is_on` is asked by what runs unasked for a plugin, as a game's own tools are fetched |
| In the window | `state.svelte.ts` keeps which are off, remembered between starts so nothing blinks. `hiddenPages` takes their pages from the page list, the keys and Go to anything; Home asks `pluginOn` around their notes; the shortcuts dialog leaves out their keys |
| **Added from a file** | `plugin_file.rs` reads one whole in memory and refuses anything unusual about the archive, its names, its list or its words; `plugin_store.rs` holds each step and what was allowed; `plugin_tools.rs` runs its tools. `plugins_page.rs` in the host opens the dialog, so the window names no file: it installs by the hash of what was looked at |
| **Who it is from** | `plugin_file::Proof::signer`: a key in `config/plugin-keys.json`, or an author whose card one of them signed. With neither, `Held::needs` holds `unsigned:` and the hash of its list, so `allow` refuses it without the person's yes to `OwnRiskDialog.svelte`, and that yes fits no other file |
| **The public list** | `plugin_list.rs` in the core reads and keeps it; `plugin_store` asks it at every step (`withdrawn`), and says what is offered and what may put itself in (`offers`, `updates`, `update`). `plugin_list_page.rs` in the host fetches through the kit. The window asks it to (`keepInstalledNew`), a little after the start and each hour, and the host decides whether anything is due |
| **A game's own tools** | `game_tools.rs` in the core knows from `runtime/game-tools.json` what the installer left out, what is here, whether it may be used, and where a newer one can come from. `kit_command` names the folders in use to every kit it runs, and `whole_manifest` is asked again when they change. `game_tools_page.rs` fetches through the kit. In the window, `gameTools.svelte.ts` asks for them and has the game's pages read again; `ToolsOfGame.svelte` says how they stand |
| **Its own pages** | `plugin_store::page` reads a page's files, each checked against the signed list, while its plugin is on and allowed. `plugin_frame.rs` serves them by the scheme `plugin-page` under a name made for that opening, with the locks on every answer. `PluginPage.svelte` shows the frame under the Companion's own heading, and `door.ts` speaks with the page over a message port. What it asks goes to `plugins_page::ask_for_page` and `plugin_tools::run_for_page`, which runs only that plugin's reports. [plugins.md](plugins.md) has the locks one by one |
| **Its jobs** | `plugin_plan.rs` reads a plan; `plugin_jobs.rs` keeps the one plan waiting, takes the yes, runs the job on a thread of its own, puts its files in place, offers its picks, and keeps the record. `jobs.svelte.ts` follows those at work, so the activity strip shows them on every page. `PlanDialog.svelte` is the plan, `JobsPanel.svelte` what they did, and `Unoffered.svelte` what they made to pick from and could not offer. [plugin-abilities.md](plugin-abilities.md) has the rules and why |
| **What its jobs ask AI services for** | `plugin_requests.rs` alone asks for a plugin: it settles who each request goes to, its pictures and the most it can cost, again at the yes, then asks them one at a time and keeps each answer at once. `ai_makers.rs` reads `config/ai-makers.json` and works out prices; `ai_make.rs` speaks to OpenAI, fal and ElevenLabs. Tests put their own `Services` and `Web` in, so nobody is asked. In the window, `PlanRequests.svelte` and `money.ts` |
| **What it joins** | `plugin_facts.rs` reads a report's `data.home` and `data.atlas` strictly. Notes for Home are kept by `plugin_tools::run_in` whenever such a report ran, and drawn by `PluginNotes.svelte`. The Atlas's come with the answer (`ReportResult.atlas`), and `atlas/layers.ts` puts them on a copy of the planet's places and lines; `MapLayers.svelte` has the buttons |
| **Its settings, and working by itself** | `plugin_settings.rs` checks and keeps them, and `PluginSettings.svelte` draws them. The window asks about every 5 minutes (`added.svelte.ts`) and `plugin_itself.rs` alone decides what is due. `PluginsGlance.svelte` is the one place for all. [plugin-abilities.md](plugin-abilities.md) has the rules and why |
| **What it adds as data** | `plugin_data.rs` reads `charts/`, `words/` and `games/` strictly, at the install and at each use. `plugin_adds.rs` hands them on: a chart as a command `<plugin's id>/=<file>` in the manifest, which `reports::run` has the kit work out (`plugins chart`); a game's places as `--known` to the kit's `game-files`. In the window, `main.ts` takes the language before it loads the rest (`i18n/opening.ts`, then `start.ts`), `i18n/words.ts` checks each message, `i18n/protected.ts` says which stay in English unsigned, and `LanguagePanel.svelte` is the choice |
| Whether the frame holds | `src-tauri/tests/frame_trial.rs`, with the gate's Rust tests: a hostile page in the real window engine, first with no locks and then with them, and an honest page beside it. About a minute and a half; Windows, and Linux with one run more ([linux.md](linux.md)) |
| Its card | `AddedPlugins.svelte`, `PublicList.svelte` and `PluginCard.svelte`, one card before installing and after. On Home, `PluginsNote.svelte`. Its Guide entries join in `added.ts` (`guideEntries`), with ids of their own and links only to its entries and the Companion's; its themes in `themes::status` |
| Reached anyway | `PluginOff.svelte`: a page opened by its address, a Settings panel or a game whose own tools are off says which plugin, with a button to it |

### Records backup

| Part | How |
| --- | --- |
| What is copied | The kit's `records`: everything in this program's folder but WebView2's cache (`EBWebView`, about 79 MB of the owner's 80), so a new kind of record is included without a change; any record a setting keeps elsewhere too |
| Where | A new folder named for the local time, inside `recordsBackupPath`, written whole with a `backup.json`; a folder inside the records is refused |
| By itself | `records_backup::start` looks every 10 minutes (20 s after start); `records_automatic` is the last attempt this run, which the Settings panel asks each minute while on screen and Home's note shows when it failed |
| Home | A note when there is no copy, or the newest is at least seven days old |
| Whose | The plain Companion's: no plugin switches it off |

### Game files

| Part | How |
| --- | --- |
| The facts | The kit's `game-files report`: Steam's app manifest and Workshop records, the game's saves and screenshots folders and Steam's, sizes by folder |
| Places | Guessed by the game's name; the games list may name `data`, `saves` and `screenshots`, and `steam_app_id` (`games::places_of`) |
| The page | Show in folder reaches at most two levels down (a group of saves) |
| What only some games have (0.253.0) | `game_extras_page.rs`: the kit's `game-files extras` gives how long the game takes to start (`starts`, with its chart) and what the person made in it (`made`), each null where the game has none, by the kit's own table of the game (`games/<game>/extras.json`). `tabsFor` gives the page a tab for each it has, `PAGE_TABS` marks them `sometimes`, and Go to anything leaves those out. A game whose plugin is off is passed over (`--without`) |
| The launch before last | `--since previous` while the game runs: Steam keeps only the latest launch, so the kit remembers each launch it sees (`game-files/launches-<id>.json` in its cache) |
| Add a game | `game-files steam-games`: each game with up to three `dataGuesses`, surest first. `games_page::listed_as` matches by Steam app ID, else by name. `games::unlisted_repositories`: folders under the list's root holding `.git` that no game names. `games::with_game` builds the new text with serde_json's `preserve_order`, so the list keeps its order. The window then reads Home again |

### Since you last played and the update check

| Part | How |
| --- | --- |
| Which are ours to check | The archive's kept files (`rimworld-archive list`), matched by name to the updated items: the mods our code ties into, and the game's own file when the game updated |
| What changed in what we patch | `rimworld-patches targets --updates`, each change with `newestKept`; counted only when kept since the moment compared with and from an update since (`src/lib/mods/sinceLastPlayed.ts`) |
| Not kept yet | A tied update whose newest kept build is older than that moment; Keep the new builds runs `rimworld-archive snapshot`, then checks again |
| The check | The kit's `rimworld-update-check`, found by its `update-check` surface; `other_code_page::update_check`, with `--since` the moment Since you last played compares with. What is ours: the repository's `config/update-check.json` and `config/temporary-patches.json`. `summariseCheck` decides what is shown; five updates before "and N smaller ones" |
| Shared reading | `src/lib/mods/sinceReading.ts`, asked by the Mods page and the page list's scan alike |

### After a crash

| Part | How |
| --- | --- |
| The tools | `crash-dump --list` (every dump kept, newest first, none opened, about 0.1 s) and `zeroed status` (Windows' last Kernel-Power 41 or EventLog 6008, and the kit's record of the last look, about 0.1 s); `zeroed check --days N` (about two minutes on the owner's PC) |
| The host | `crash_look.rs`: `status` runs both quick readings; `look` asks `status` afresh and refuses unless it says `due`, then runs the check with its `days` held to 3 to 30. Both pass `kit::reads_only`. **Put back**: `put_back` runs `zeroed restore --apply` with the look's days, only after `kit::allowed_by_manifest`, and answers the files written back and those a fresh look still finds |
| The window | `src/lib/crash/`: `latest.svelte.ts` reads the status at most every half hour and starts the look once per run when due, outside the page; `CrashNote.svelte` on Home; `newDumps` shows dumps after the newest seen, or the last week's before any was (`seenMemory.ts`, the window's own storage) |
| Reports | The kit's `scope: machine` puts crash-dump, windows-dumps and zeroed's questions on every game's Reports page; **Why did it crash?** opens it at `crash-dump` |

### Memory

| Part | How |
| --- | --- |
| Finding the watch | The `memory-watch` surface on `watch`, `watch-report`, `watch-status`, `watch-stop` and `watch-mark` (`memory_page.rs`) |
| Following it | The window reads `watch-status` (about 0.2 s) every 5 seconds while a watch runs. The request that started it lasts as long as the watch and carries its progress; it is kept outside the page (`watching.svelte.ts`), so changing page loses nothing. A watch started elsewhere is followed the same way, its bar counted from its own clock |
| Marks | B takes the moment when pressed, not when Enter is. The kit stores marks beside the samples |
| Kept watches | The twenty newest; choosing one shows its whole report (`ReportView`). They join Go to anything |

### Tools beside the games, and loading

| Part | How |
| --- | --- |
| Kind | An entry may carry `"kind": "tools"` (`GameKind` in `games.rs`, carried to the window on Home's answer). `GAME_ONLY_PAGES` (`src/lib/home/kinds.ts`: Atlas, Logs, Memory, Game files, Mods) show `NotForTools` instead of asking the host, and their buttons have a dashed edge |
| Loading | Every `ProgressBar` and `Placeholder` carries `data-picture-wait`, and so does the globe while it draws. Save a picture waits while any is on the page, looking every 250 ms, and takes the picture after two looks in a row find none. The Memory page's bar for a running watch passes `holdsPicture={false}` |
| Placeholders | Under each page's first reading: rows for the Code map, Reports, Settings and Tests; a `globe` shape for the Atlas |

### About

| Part | How |
| --- | --- |
| The version in sight | The status bar's version button, from `package.json` at build time (`__COMPANION_VERSION__` in `vite.config.ts`) |
| Build facts | `src-tauri/build.rs` records the commit, the moment and the build output folder, and runs again whenever the repository moves to another commit |
| The page | `about_page.rs` reads the running version, the repository's `package.json` version, its changelog (each version's number, date and opening paragraph), commits since the build, the remote as a web address, the installer for the repository's version (found by its name's ending, so no product name is in code) and the notices' "In the program" table. Whatever cannot be read is left out, never a failure |
| Where it stands | Newer version waiting, up to date with commits not yet in a version, or up to date (`src/lib/about/presentation.ts`) |

### Clean up

| Part | How |
| --- | --- |
| Listing | The kit's `cleanup` for every repository with `config/cleanup.json` (else the first on the list, for the kit's own leftovers), items merged by path, groups summed, largest first |
| Home | `CleanupNote` from 5 GB, from the latest listing shared with the panel (`latest.svelte.ts`), read at most every half hour. `formatSize` gives GB from 1 GB |

### Drive space

| Part | How |
| --- | --- |
| Asking | `drive_space_page.rs`: the kit's `drive-space` `drives` (quick, always fresh), `open` (from the kept look) and `look` (the whole drive, with its progress). The window names a drive by its id; the host puts in the root |
| Kept | By the kit, in its cache's `drive-space/`: the last looks of each drive, folders and files of 10 MB or more. Taking them away only means looking again |
| By itself | `start` asks 10 minutes after the start and every 30 after: a drive whose last look is a day old is read again in the background lane; one that failed waits 6 hours |
| A folder in an address | `places.ts` gives each folder opened a word (`f1`, `f2`), for this run only |
| Home | `DriveNote`, also in First steps. **Remind me in a week** is kept in the window's own storage (`putOff.ts`), and ends sooner if the drive gets worse |

### Themes

| Part | How |
| --- | --- |
| The format | `themes/*.json`: schema 1, an id, a name, an optional author, twenty roles, and twelve code colours, all or none. Built-ins' ids start `org.phobosdthorga.companion.`, which a person's may not |
| The checks | `companion_core::themes::usable` (the host's, the authority) and `src/lib/theme/presentation.ts`'s `problems` (the window's, for the maker's live list), the same rules, each tested on every theme file |
| Kept | `themes/<id>.json` and `chosen.json`; a theme with the same id is a revision, the same colours under another id are refused |
| Drawn | `applyTheme` sets only the roles, only as `#RRGGBB`; the window remembers the colours in its own storage so the next start draws in them at once, and the host's answer confirms them |
| Open and Save | Windows' own dialogs, opened by the host (`pick::open_file`, `pick::save_file`) |
| Changing by itself (0.254.0) | `companion_core::theme_turns`: drawn from a bag of the ticked themes. `inUse.svelte.ts` asks as the window opens (before the first page is drawn, for a second at most, and only where it may change) and `ThemeToday.svelte` when the person comes back to it. What draws with colours read from the page reads `painted()` too, so it is drawn again |
| Small surprises (0.256.0) | `src/lib/play/`: `secrets.ts` lists them, `PlayPart.svelte` fetches each only while **Play** is on, `found.svelte.ts` keeps which were found; both in the window's own storage |
| Making one | `ThemeMaker.svelte`: starts from any theme; each failing pair listed; Keep and use waits until all pass |
| Code colours from VS Code | `companion_core::code_colours::from_vscode`: reads `tokenColors` and `editor.foreground`; a see-through part is drawn solid and said so; semantic colours are left out. Files it builds on (`include`) followed from the same folder only, at most four, 512 KB each. `installed` lists the extension folders of VS Code, Insiders, VSCodium and Cursor, on Windows, Linux and macOS, with labels from each `package.nls.json`. A colour under 4.5:1 takes the theme's own code colour for its kind (the longest Dark+ selector its own starts with). The worker makes the set a Shiki theme of its own; each piece's colour is written into the HTML only when it is `#RRGGBB` |

### The Guide

| Part | How |
| --- | --- |
| Entries | `guide/*.md`, one file each ([guide-entries.md](guide-entries.md)), built into the window with Vite's `import.meta.glob` |
| Reading | `src/lib/guide/entries.ts`: header lines, then paragraphs, steps, bullets, small headings, **bold**, `code` and links; nothing else is markup |
| The page | `GuidePage.svelte`. Each entry opened is a step of the trail. The search weighs title over search words over text |
| F1 | `guide.here`: the Guide at `page-<page>` |
| Go to anything | `fromGuide`: every entry, by title and search words |

### Explorer

The tool is the game's own `look-serve`, found by the `look-inside` surface, so the page names no game and no tool. Only RimWorld has
one today, the kit's heap reader (`rimworld-perf`). [Running the kit](#running-the-kit) says how the program
holds it. Addresses are good within one snapshot only: a trail step back to an object from an earlier snapshot says it is gone and
offers the overview. Trail steps name an object by a token and the snapshot's number, never by its memory address.

### Safe copies

| Part | How |
| --- | --- |
| The tools | The kit's `safe-copies status`, `run` and `verify`, through `src-tauri/src/safe_copies.rs` |
| Which repositories | Those of the game with `config/safe-copies.json`, and any repository on the list keeping `config/safe-copies/<game>.json` (each request naming the list with `--game`) |
| No second yes on Copy now | It never deletes or replaces at the source (it lets go only older copies beyond the number a set keeps), and puts an earlier copy aside before replacing it |

### Mod list

| Part | How |
| --- | --- |
| The tools | The kit's `mod-list`: `check` (with `--online` when Ask Steam too is on), `fix`, `undo`; `mods`, `--move`, `--enable`; `sort`, `rules`; `lists`, `compare`, `load`, `save`, `forget`, `export`; `subscribe`, `unsubscribe` |
| Games | RimWorld and Project Zomboid (kit adapters); any other game is told in words its list is not read yet |
| Home | A note when a game's list has problems or warnings, read without Steam at most every half hour. The check is kept in `modlist/latest.svelte.ts`, so Home's note and the page see the same answer |
| Editing | `ModListBoard.svelte` over a pure draft (`draft.ts`: switch on before the first mod that needs it, else last; a block moved by steps or beside a mod; Undo; the marks each row shows from the mod's own files, as the draft stands), kept per game and list for the run (`drafts.svelte.ts`). Save is `mod-list write` with `{ids, was}` on standard input (`mod_list_page::write`, `kit::run_with_input`). Save and Undo are shortcuts in the `modlist` scope (Ctrl + S, Ctrl + Z); the lists' own keys are the board's |
| Sort | Loops are broken by strength (yours, own, needs, community), the weakest rule set aside and named. The full re-sort puts the game's own first, then by name. The first 60 moves are shown. What the tools could not read (`limits`, kit 1.344.1) is said above the moves and by the rules (0.229.0), and above the lists on What's wrong, whose check is then not kept (0.230.0) |
| Shades | 14 % of a role over the raised surface, worked out from each theme; both theme checks hold words to them |
| Saved lists | A game start is RimWorld's log's `Started:` line (else the Logs folder's time); the copy is kept only when the list is unchanged more than two minutes after the game last wrote its log. 8 lists shown per source |
| Steam | Subscribe and Unsubscribe borrow the game's own Steam library; downloads waited for up to 15 minutes; each call up to 30 s; success read back from Steam's own item state; at most 500 items a press |

### Pictures and sounds

| Part | How |
| --- | --- |
| The tools | The kit's `changes entry` names each binary file's `media` kind and its `sizeBefore` and `sizeAfter`; the kit never decodes anything. `installs` names each copy's folder; `changes commits` and `entry --commit` work with no changelog; `mod-list mods` names each mod's `preview`; `rimworld-textures pairs` (surface `texture-pairs`) pairs pictures with encoded textures and says they are stored upside down |
| The host | `changed_files.rs` reads a side's bytes with git (`git cat-file`, no lock) from the commit or its parent, or for changes in no commit yet, the last commit and the file on disk. `viewable.rs` hands over any other file a kit answer named |
| Pictures | The window decodes PNG, JPEG, GIF, WebP, BMP, ICO, AVIF and SVG (through an image element, so an SVG's scripts never run); `dds.ts` decodes DDS: BC1 to BC5, BC7 and plain 8-bit kinds; BC6H and the rest are named, not drawn. At most 8,192 pixels a side |
| DDS checks | Bit-exact with Pillow 12.3 on every kind; `dds.test.ts` holds known rows |
| Comparing | `pixels.ts`: two pixels both wholly see-through count as the same; pictures of different sizes are compared from their top-left corners. Tolerance (`TOLERANCES` in `viewing.ts`): Exact, 4, 16 or 64 levels |
| Fit | `fitScale` in `viewing.ts`: no taller than half the window, enlarged by a whole number when small so pixels stay square, shrunk when large |
| Sounds | The browser decodes OGG, Opus, WAV, MP3, FLAC, M4A and AAC at 48 kHz; `sound.ts` measures BS.1770 integrated loudness, sample peak, the band above 4 kHz, and the whine search (bands 4 to 20 kHz). The whine alone is made with Web Audio. The spectrogram is linear in frequency, 90 dB range |
| One compare everywhere | `src/lib/media/MediaCompare.svelte` takes two named sides and shows them as the code viewer does (`source.ts`); `ChangedFile`, `ModFileCompare`, `TexturePairs`, `ModPreview`, the screenshot viewer and `RepositoryCommits` each build one |
| Remembered | `viewSettings.svelte.ts`: view, zoom, ground, tolerance, side and marks, per place; kept between runs in the window's storage (`companion.viewSettings`), checked as read back (`viewSettingsKept.ts`). `MediaCompare` keeps the last pictures on screen while the next are read |
| Loose bits | `src/lib/media/edges.ts`, ported from phobos-rimworld's `edge_check.py`: specks, loose strokes, joined fringe and haze. Up to 1.7 s on the largest picture, so worked out only while the marks are on |

### Picks

| Part | How |
| --- | --- |
| The tools | The kit's `picks`: `list` (surface `picks`), `answer`, and `offer` and `settle` for the art tools |
| The host | `picks_page.rs` asks only repositories that keep `config/picks.json`, unredacted, and remembers every file a pick names (`viewable.rs`); the worked example above follows a press |
| The window | `src/lib/picks/`: waiting ones first (`presentation.ts`); `PickView.svelte` with every try small and `MediaCompare` against the one in use or any other try; `PicksNote.svelte` on Home; what a plugin's job could not offer, from `plugins/Unoffered.svelte`. Grounds: a picks file's own colours, after Checks, Dark and Light |

### Going online

| Part | How |
| --- | --- |
| Gate lights | `repo_status.rs` runs the kit's `repos status` for the game's repositories; `src/lib/online/GateLights.svelte` on Home, `OnlinePanel.svelte` in Settings (asks before switching off a severe one), `AboutOnline.svelte` on About |
| The nightly watch | phobos-rimworld's `.github/workflows/upstream-watch.yml` calls the kit's reusable `nightly-feed.yml` at a tag (`kit-ref`), which runs `rimworld-upstream pending --clone-into --feed` and commits to `companion-results` only when the answer changed. `nightly.rs` reads it with `feeds read --root`; the kit checks each file's size, hash and kind, and keeps the last good copy. `TheirCodeChanged.svelte` on Home. A next game needs its own `upstream` adapter and a caller workflow |

The design and the rest of the slices are in [online.md](online.md).

### The page list, tabs and scans

| Part | How |
| --- | --- |
| The page list | `src/lib/shell/PageRail.svelte`, one side at a time (0.253.0: Agents, Games or Code; `SIDES` in `pageGroups.ts`, which side in `pageList.svelte.ts`), with Home, Search and the program's own pages always there. Left out: a side with no page on, and a page the chosen game's tools have no `surface` for (`PAGE_SURFACES`, the host's `game_surfaces`); each page's key from `keyFor` (`src/lib/shortcuts/state.svelte.ts`); 224 px wide |
| The game picker | `src/lib/home/GamePicker.svelte`; Home's `GamesPanel.svelte` lists every game with its date and **Look at this** |
| Tabs | `Tabs.svelte` draws any page's row; `tabs.ts` holds `PAGE_TABS` and the rules: the place's `tab` focus key, else the tab holding an older `panel`, else one a focus key names. `goTab` (`navigation.svelte.ts`) makes each change a trail step. Keys `tab.previous` (;), `tab.next` ('), `tab.1` to `tab.9` (Alt + 1 to 9) |
| Counts | `waiting.svelte.ts`: each a reading a page already makes (`readModList` then a `sortModList` preview, never applied; `readInstalls`, `readTextures` and `preflight`; `readSince` and `readPatches`; `readAbout`; decisions and picks while agent features show; what Tests asks of you (the week's spot check, and at most ten looks); settings to look at; texts doubted or changed since, from the page's own opening question read ahead). A page's number is its parts added up (`waiting.ts`: `withPart`, `counted`); a part that could not be read adds nothing, so unknown shows nothing |
| When | For each game looked at, each Look again, a change of agent features, and the window's `focus` once the last scan is `SCAN_STALE_MS` old (five minutes). Each scan runs only where the game's page can serve (`pageServes`) |
| A mark, not a number | `waiting.marks`: About's diamond, its words the button's description |

### Publish

| Part | How |
| --- | --- |
| The preview | `src/lib/publish/bbcode.ts` parses the kit's tags into a tree, drawn by Svelte as elements and text, never `{@html}` |
| Home | `PublishNote.svelte`: the kit's `pending` per repository, at most every half hour |

The host's checks are under [What each page's host checks](#what-each-pages-host-checks); the design is
[publishing.md](publishing.md).

## Tests and the gate

**The gate is `python scripts/check-all.py`**, a thin caller for phobos-modkit's gate reading `config/gate.json`. It prints only
what failed, and exits 0 only when everything passed. It takes about 5 to 8 minutes and uses ports 4173 and
4174. On GitHub, **Verify** shares the same list between three machines (`.github/workflows/verify.yml`): `window`, `rust` and `desktop`; a fourth, `linux`, builds the window and runs the host's checks there.

| Stage | Step | What it runs |
| --- | --- | --- |
| Rules | shared rules | `phobos_modkit rules check`: `CLAUDE.md` imports and `AGENTS.md` names `every-session.md` |
| Rules | products | `phobos_modkit products check`: `config/products.json` |
| Rules | code guards | `phobos_modkit code guards`: no page reads the live place, runs a raw clock or offers its keys past `thisPage()` (`config/code-guards.json`; each exception says why) |
| Rules | doc budget | `phobos_modkit doc-budget check`: no page is over its words in `config/doc-budget.json` |
| Rules | own plugins | The unit tests of `own-plugins/`, in `own-plugins/tests/` |
| Web | web format | Prettier `--check .` (Markdown is left out by `.prettierignore`) |
| Web | web types | `svelte-check --fail-on-warnings` |
| Web | web tests | Vitest: every `*.test.ts` under `src/` |
| Web | web build | `vite build` |
| Web | web start size | `scripts/speed-budget.mjs start`: the script and style read at every start, against `config/speed-budget.json`; over it, the commit is refused (0.253.0) |
| Rust | rust format | `cargo fmt --all -- --check` |
| Rust | rust lints | `cargo clippy --locked --all-targets -- -D warnings` |
| Rust | rust tests | `cargo test --locked`: the host's tests, `companion-core`'s, and the frame trial |
| Window | window audit | Playwright: every spec in `tests/accessibility/`, Chromium, `vite preview` on 127.0.0.1:4173 |
| Window | page ready times | `scripts/speed-budget.mjs pages`: how soon `page-ready.spec.ts` found pages ready; a slow one is only noted, since that differs by machine |
| Window | desktop program | `tauri build --no-bundle` (no installer) |

**Tests that hold a rule:**

- `src/lib/i18n/words.test.ts`: every message of English fits its own check, so it can be translated, and the windows that ask
  for a yes use only words an unsigned translation can't change.
- `src/lib/i18n/catalogue.test.ts`: every key the code asks for is in `locales/en-AU.json`, no key is unused, none is twice.
- `src/lib/theme/contrast.test.ts`: each of the program's themes gives every role and meets the contrast rules.
- `src/lib/guide/entries.test.ts`: every page has an entry, links go to entries that exist, Take me there goes where a page can
  show, and every entry is reached from somewhere.
- `src/lib/shortcuts/shortcuts.test.ts`: keys that can work together differ; at most one of Shift, Ctrl, Alt.
- `src/lib/shell/tauriImports.test.ts`: only `desktopClient.ts` files import `@tauri-apps/*`.
- `src/lib/shell/presentation.test.ts`: the version in `package.json` and `src-tauri/Cargo.toml` match.
- `tests/accessibility/page-rules.spec.ts`: every page kept alive at once (`tests/kept/`, served by Vite on 127.0.0.1:4174 and
  never part of the program); a hidden one runs no clock, listener, request, chart or globe, and is not in the document.
- `tests/accessibility/*.spec.ts`: each page drawn with `mockHost`, checked with axe and by keyboard; `useInstalledPolicy` puts
  the installed program's CSP on the page so a picture it would refuse fails here too.
- Rust host tests: each module's checks and argument building, with no kit run and no window.

**Not checked by a test:** that every command stays thin.

## How to add a page

A checklist, in the order the work usually goes. Each item is something a test or the gate refuses, or a rule in `AGENTS.md`.

1. **The rule first.** If the page changes anything, its line in `AGENTS.md`'s "What the program may do": what it may change, on
   what press, and what guards it. Its design record section answers `rules/designs.md`'s questions.
2. **The kit.** The tool exists in phobos-modkit with a manifest entry (`effect`, and a `surface` if a game's tool serves it),
   speaks progress lines if it can take more than a moment, and is pinned here.
3. **The host module.** `src-tauri/src/<page>_page.rs`: check every name, build `Args` (window text through `given`), check the
   manifest for any change, run through `kit::run_hearing`, return `Outcome` or data. Shared parts go in `companion-core`.
   Tests in `src-tauri/src/tests/<page>_page.rs`.
4. **The commands.** In `src-tauri/src/lib.rs`: `mod <page>_page;`, one `#[tauri::command]` per request, only delegating, an
   `on_progress: Channel<kit::Progress>` where work takes time, and each name in `generate_handler!`.
5. **The window folder.** `src/lib/<page>/`: `desktopClient.ts` (`ask`, `progressChannel`), `presentation.ts` with its tests,
   `types.ts`, and the `.svelte` view, written to **the page rules** (`AGENTS.md`: `thisPage()` for its place, its clocks, its
   shortcuts and its unsaved work). Look in `src/lib/shell/` and `src/app.css` before writing a helper or a style.
6. **The page's name.** `PAGE_NAMES` (`src/lib/navigation/place.ts`), and its plugin's `pages` in `config/plugins.json` if not everyone needs it.
7. **The page list.** `PageRail.svelte`: its `page-<name>` words; `pageGroups.ts`: its side and group, and its surface in `PAGE_SURFACES` if only some games' tools serve it; `waiting.svelte.ts` if it counts what waits.
8. **The App.** `src/App.svelte`: import the view, add its `page.<name>` shortcut to the page map, its branch, its
   `source-body-<name>` line; and the same view in `tests/kept/Kept.svelte`, which checks it sleeps while hidden.
9. **Tabs**, if it is too long for one scroll: its row in `PAGE_TABS` (`src/lib/shell/tabs.ts`), at most nine.
10. **Shortcuts.** `src/lib/shortcuts/actions.ts`: `page.<name>`, its moves in a scope of its own (added to `SCOPES` and
    `TOGETHER`), `forAgents` where it applies; the view calls `offerKeys`. A single key first where one is free.
11. **Words.** Every key in `locales/en-AU.json`: the page's, its shortcuts' (`shortcut-…`), its scope's, its tabs'.
    A button with a longer spoken name (`aria-label`) starts it with the words it shows, then says which thing: "Move up: Boat".
12. **The Guide.** `guide/page-<name>.md` (`docs/guide-entries.md` gives the format), any How do I…? entry whose steps change,
    any new word as a `term-` entry; `for: agents` where it applies.
13. **Cross-links.** The focus keys it reads (and any `tab` values) in `docs/cross-links.md`; a new kind of thing joins
    `src/lib/navigation/goto.ts`.
14. **The browser spec.** `tests/accessibility/<page>.spec.ts` with `mockHost` answers for every command it reaches.
15. **More than one game.** Run the kit tool behind it on two games' repositories and say which in the changelog entry.
16. **The changelog.** One entry in `CHANGELOG.md`, in the same commit.

## Where to read more

- **The Guide** (`guide/`, F1 in the program): what each page does, for the person using it.
- **The design record** (`docs/design-record.md`): a decision log: what the owner asked for, what they chose, the agent's
  choices for them to revise, and the risks.
- **The kit's manifest and envelope** (`external/phobos-modkit/docs/manifest.md`): effects, surfaces, progress lines, blocks.
- **Cross-links** (`docs/cross-links.md`): the ids N1 to S5, the address form and every page's focus keys.
- **Going online** (`docs/online.md`), **Publishing** (`docs/publishing.md`), **Debugging** (`docs/debugging.md`): the designs
  behind the switches, the Publish page and the Explorer.
- **History** (`docs/history/`): finished plans and handoffs, such as the shared code audit (what moved into `companion-core`
  and `src/lib/shell/`, and why), the cross-links proposal and the Publish page's plan.
- **Release audit** (`docs/release-audit.md`): what stands between the program and another person.
