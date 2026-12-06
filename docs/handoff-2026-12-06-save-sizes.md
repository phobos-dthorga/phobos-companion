# Handoff: save sizes and what each mod holds (6 Dec 2026)

From a phobos-rimworld session, for the next Companion session that builds it. **Nothing below is built.** The design is in
[save-explorer.md, "Save sizes and what each mod holds"](save-explorer.md#save-sizes-and-what-each-mod-holds-design-6-dec-2026);
this file says where to start. Once built, it moves to `docs/history/` whole.

**The owner's request** (6 Dec 2026), after a hand-made measurement of their newest save: "I want to make it more fine-grained
like the details you have given me just now." And, of the result: "Good to know our mods don't bloat it too greatly, that's been a
worry of mine."

## Read this first (gotchas)

- **Two decisions wait on the Decisions page** (`config/decisions.json`): `save-sizes-where` (built in or a plugin; lean: built in)
  and `save-sizes-order` (lean: slices 1 and 2 first). **Read the answers before starting**
  (`python -m phobos_modkit decisions list --root ../../..` from `external/phobos-modkit/python`), act on them and remove them in
  the same commit.
- **Count each byte once, for the outermost thing.** The kit's `thing` table has a `holder` column: sum `end - start` only where
  `holder` is empty, or a pawn's gear is counted twice and shares pass 100%. A held thing can still be listed under its own mod,
  marked as inside its holder, with its bytes not added again.
- **The kit first, then the pin.** The sums belong in phobos-modkit's `rimworld-save mods` report, not in the Companion; the
  Companion shows what the report gives. A kit release, then the pin moved here, then the page.
- **Elements are not bytes.** `element_path` (the Rust `xml-index` crate) has a `count` and no bytes. Slice 3 ships on counts
  first; bytes per path is a change to `crates/xml-index/src/index.rs`, its schema and its tests.
- **Storage filters were 39% of the owner's save**: the game's own way of saving each shelf's allow-list, not one mod's fault. The
  page must say whose they are, or the player blames the mod whose shelves they are.
- **Hospitality's `RoyalBedGuest` still shows as left behind**: made in C#, so no Def file or patch owns it. Loose end A.
- **The Companion's rules**: check on two games before calling it done (only RimWorld has a save reader; Farming Simulator 25
  would need one); written for strangers, no tool names on the page; the changelog entry in the same commit; versions by the
  shared rule; take a claim on the version; gate-chained commits of named paths; **not tested on screen until the owner says so**.

## Where things are

| What | Where |
| --- | --- |
| The mod footprint report | phobos-modkit `python/phobos_modkit/games/rimworld/save_mods.py`: `footprint` (line ~139), `mods_report` (~195), `owners_of`, `patch_added_rows`, `base_of` |
| Which mod owns a kind | the kit's Def index, `games/rimworld/defs.py`; patch-made Defs in the `patch_def` table since kit 1.185.0 |
| Each thing's bytes and holder | `games/rimworld/save-schema.toml`, the `thing` table: `holder`, `start`, `end` (the only table with offsets) |
| The general element counts | `crates/xml-index/src/index.rs`, `element_path` (about line 214) |
| The report's docs | the kit's `docs/rimworld-save.md`; regenerate the manifest and command docs after changing options |
| The page | Companion `src/lib/saves/SaveExplorerPage.svelte`: the mods section (about lines 322-357), `openMods` (about 191) |
| The host side | `src-tauri/src/save_explorer.rs`: `mods --top 300 [--mod=]` (about lines 161-170); `src/lib/saves/desktopClient.ts` |
| The words | `locales/en-AU.json`, the save explorer keys (about lines 2076-2129) |
| The table drawing | `src/lib/reports/ReportView.svelte` |

## Measured on the owner's save (PG13, 6 Dec 2026)

10.2 million elements, 378 MB, 68,236 things; our own mods hold about 2,040 things. A deep hopper is about 1.3 KB with 25 values.

| Part of the save | Elements | Share |
| --- | --- | --- |
| Storage filters (981 buildings, about 4,000 entries each) | 3.93M | 39% |
| World pawns | 2.40M | 24% |
| History | 0.71M | 7% |
| Rest of the map | 0.56M | 6% |
| Cached ingredients | 0.42M | 4% |
| Rest of the world | 0.33M | 3% |
| Battle log | 0.19M | 2% |

Use these as the check: slice 3 on the same save should give the same shares.

## Suggested route (agent's lean; the decisions may change it)

1. **Kit**: `rimworld-save mods` gains bytes and a share per mod (outermost things only), and `--mod=` lists that mod's kinds by
   bytes with count and average. Tests on a synthetic save with one pawn holding an item. Kit release.
2. **Companion**: move the pin; two columns on "Each mod in this save", sortable; a mod opening to its kinds. The Guide's entry,
   the changelog and the words in the same change.
3. **Kit, then Companion**: a parts view from `element_path` counts, a level at a time; then bytes per path in `xml-index`.
4. **Loose end A**: a small per-game data file in the kit of kinds a mod makes in code, with Hospitality's first.
5. **Advice lines** last, as data per game, only for patterns seen in real saves.
