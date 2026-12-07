# Handoff: Search, overview first (6 Dec 2026)

From a phobos-rimworld session, for the next session that builds it. **Nothing below is built.** The design is
[search.md](../search.md) (21 Nov 2026); this file says where to start. Once built, it moves to `docs/history/` whole.

**The owner's word** (6 Dec 2026): "Go ahead with Search in a fresh session". It is the third of three picks on their card about
third-party libraries, in the order "Mermaid, flame, Search", each its own Companion version. Mermaid is built in 0.154.0 and flame
graphs in 0.155.0 (kit 1.204.0). The record is phobos-rimworld's `docs/development/third-party-libraries-2026-12-06.md`; move its order
table's row 5 to "Search built" when done.

## Read this first (gotchas)

- **Every source is in the first version** (the owner's card of 21 Nov 2026): Go to anything's own sources, Defs as patched, the
  save, the log, mod settings and the Explorer snapshot. Kit releases may come in slices; **the Companion ships Search once, with all
  of them**. A source a game's tools lack is said in words in its row, never left out silently.
- **The page key is Shift + S** (the owner's choice, on the Decisions page). **`/` is already taken**: action `search` in
  `src/lib/shortcuts/actions.ts` (about line 251) is Go to anything, and `filter` (Ctrl + F) filters a page's list. Give the new
  page a new action ID; never rename `search`, which people may have rebound.
- **Go to anything stays** and gains one top row, **Everything about "…"**, which opens Search with the same words.
- **Overview first**: counts by source, then by mod, before any single match. **Instant while typing** (asked 250 ms after the last
  key), so it reads indexes built ahead, never raw files per key. Each index is rebuilt when what it was built from changes, and
  says how old it is.
- **FTS5 is in the SQLite that Python carries** (checked: 3.50.4). Use a `unicode61` table for **Whole words** and a `trigram` table
  for **Any letters** (three letters at least: say so when fewer are typed). Rank with `bm25` weighted name, then label, then
  description, as the design says.
- **The kit's cache convention**: one SQLite file per source and game in the kit's cache, with a `meta` table of provenance keys
  (`cache.py`: `file_stamp`, `write_meta`, `is_current`), built under `cache.one_builder` so two runs never build one file at once.
- **The snapshot is searched only while the Explorer holds one** (ten minutes at most), and only by kind names and descriptions
  already read. That needs a new request in the heap reader (`dotnet/PhobosModKit.Heap`, called through `heap_reader.py`'s
  `Session`): every type name that matches a word. The Explorer's own "find a kind by name" gains the same.
- **It only reads.** The host checks the words (one line, a sane length), the context and the filters against fixed lists, and a
  chosen save against Game files' list, before the kit sees them. Text from the window goes to the kit as `--option=value` (`Args::given`).
- **Matches are words, never markup**: show the matched words in place with the page's own marks, never through `{@html}`.
- **Credit Needle** (ZIPender) on the page's Guide entry and in the changelog, for the filters and building the index ahead, as
  `search.md` does. No code of theirs is used or read.
- **The Companion's rules**: check on two games before calling it done (RimWorld has every source; Farming Simulator 25 shows which
  it lacks, in words); written for strangers, no tool names on the page; the Guide (the page, "Find everything about a word", and
  the words Context and Whole words) in the same change; the changelog entry in the same commit; take a claim on each version;
  gate-chained commits of named paths; **not tested on screen until the owner says so**.

## Where things are

| What | Where |
| --- | --- |
| The design | [search.md](../search.md): sources, contexts (This page, Play, Code, Help, Everywhere), filters `mod:` `kind:` `in:` `id:` `def:` |
| Where a kit command is listed | phobos-modkit `python/phobos_modkit/commands.py` (game-free) or `games/rimworld/commands.py` (one game's); each declares a `MANIFEST`, and every report goes through `report.py` |
| Defs, as patched | `games/rimworld/defs.py` (tables `mod`, `def`, `patch`, `patch_def`) and `patched_defs.py` (table `pdef`) |
| The save | `games/rimworld/save-schema.toml` (tables such as `thing`), read through `save.py` |
| The log | the game-free `logs/` package (`triage.py` groups messages; `signature.py` names a group) and `games/rimworld/log.py` |
| Mod settings | `games/rimworld/mod_settings.py` and `settings.py` (the kit's `rimworld-settings`) |
| The snapshot | `heap_reader.py` (`Session`, `LIMIT_SECONDS`) and the reader under `dotnet/PhobosModKit.Heap` |
| Go to anything | Companion `src/lib/navigation/GoTo.svelte` and `goto.ts` (with `goto.test.ts`) |
| Pages, focus keys and links | `src/lib/navigation/place.ts`; list the new focus keys (`q`, `context`, `source`, `group`) in `docs/cross-links.md` |
| A page reading the kit | the Performance page is a recent example: `src-tauri/src/performance_page.rs` (checks every value, runs only what the manifest offers) and `src/lib/performance/` |

## A suggested order

1. **Kit, game-free**: a `search` command (`build`, `overview`, `group`, `all`, `sources`) over named sources, with FTS5 indexes in
   the cache and progress lines while building. Tests with made-up sources.
2. **Kit, RimWorld's sources**: Defs as patched, the save, the log, mod settings. One kit release (or one per source if large).
3. **Heap reader**: the type-name request, and the snapshot source answered through a held session.
4. **Companion**: move the pin; the host's checks; the Search page on Shift + S; the Everything about "…" row in Go to anything;
   Go to anything's own sources counted in the window; the Guide; one Companion version.

## Loose ends

- A recording's methods (the Performance page) are not a source in the design. Ask the owner by card whether to add them, rather
  than adding them.
