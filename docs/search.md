# Search: everything, overview first (design, 21 Nov 2026)

**Status (7 Dec 2026):** **built**, Companion 0.160.0 with phobos-modkit 1.214.0, on the owner's word of 6 Dec 2026 ("Go ahead
with Search in a fresh session"). What was built, and where it differs from this design, is under **As built** at the foot;
`design-record.md` holds its entry, and the handoff is kept whole in [history](history/handoff-2026-12-06-search.md).

**The owner's request** (21 Nov 2026): "some sort of global, search functionality". They like the RimWorld mod Needle (ZIPender,
[Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3834934844)), which searches inside every mod's settings and
lists every matching option, but miss a way to go "from element-based searching of literally everything with a letter or word in
it, to a more global-like search, or at least easily so". **Owner's choices (21 Nov 2026, by question card):**

- **Overview first, then drill in**: how many matches in each source and each mod, biggest first, then a group's elements.
- **In the Companion**, for every game, not as a mod in the game.
- **Every source in the first version**: everything Go to anything searches, mods' Defs as patched, the Explorer's snapshot, and logs
  and saves.
- **"The ability to switch contexts, so the player is not overloaded with literally everything"**: a search starts narrowed to a
  context, and widening it is one press.

## Read this first (gotchas)

- **Go to anything stays**, for jumping to one thing you can name (`/`). Search is for "where is this word, overall?". Go to
  anything gains one top row, **Everything about "…"**, which opens Search with the same words.
- **Overview first, never a wall of results.** A search shows counts by source and by mod before any single match; a group opens
  only when pressed.
- **Instant while typing**, so it reads indexes built ahead, as Needle reads settings once at load, never the raw files per key.
  Each index is rebuilt when what it was built from changes, and says how old it is.
- **Some sources belong to one game.** Defs, the save and the log come through the kit's game adapter (RimWorld first); a game whose
  tools lack one is told so in the source's row, in words.
- **The snapshot is searched only while one is held** (the Explorer, at most ten minutes), and by kind names and the descriptions
  already read, never by walking every object for every key pressed.
- **It only reads.**

## The four questions

| Question | Answer |
| --- | --- |
| What does it let the person do? | Type a word once and see where it lives across everything the Companion can read, grouped by source and by mod, then open one group, then one match, and jump to it on its own page |
| What does it stop them doing? | Searching page by page, and wading through every letter-match at once: a context keeps the first answer small, and the overview comes before the list |
| How does it change the way they work? | "Which mod adds this?", "where did that error come from?" and "what in my game mentions heat?" become one search instead of several pages and a terminal |
| What outside the program notices? | Nothing: it reads the kit's indexes. Building one reads files the tools already read |

## What the page shows

```mermaid
flowchart LR
  B[Search box with a context] --> O[Overview: counts by source, then by mod]
  O -->|press a group| L[That group's matches, paged]
  L -->|press a match| P[Its own page, through the trail]
  O <-->|one key| A[Every match in the context, ranked]
  B -->|Widen| E[Everywhere]
```

| Part | What it shows |
| --- | --- |
| **The box** | The words; **Whole words** or **Any letters** (a pressed toggle); filters borrowed from Needle where they fit: `mod:`, `kind:`, `in:` (a source), `id:` (a package ID), `def:` (a Def type) |
| **Context** | Chips: **This page**, **Play** (mods, Defs, saves, logs, the snapshot, settings), **Code** (code, changelogs, the Timeline, test rows), **Help** (the Guide, reports) and **Everywhere**. It starts on the part of the program you came from; **Widen to everywhere** is one press, and the overview says how many more matches lie outside the context |
| **Overview** | One row per source with its count, then within each source one row per mod or repository, biggest first; each row a button. Sources with nothing are listed as such, once, at the foot |
| **A group** | Its matches, best first (a name before a label before a description; whole words before parts of words), with the words shown in place, paged with the shared pager; each opens its own page |
| **Every match** | One key flips between the overview and one ranked list of every match in the context, for when the person knows it is in there somewhere |

### Sources

| Source | What is searched | From | Games |
| --- | --- | --- | --- |
| Go to anything's own | Pages, code, versions, changelog entries, test rows, timeline facts, settings, reports, the Guide, memory watches | What the window already reads | Every game |
| **Defs, as patched** | defName, label, description, the mod that defines or patches it | The kit's Def index and the patched-Defs file | RimWorld (the kit's `rimworld-defs`); others in words |
| **The save** | Things, pawns, factions, world objects by name and kind, in the newest save or the one chosen on Game files | The kit's save index | RimWorld; others in words |
| **The log** | Messages, grouped as triage groups them, with the mods it names | The kit's log index | RimWorld; others in words |
| **The snapshot** | Every kind's name (all of them, not only the 200 largest), and the descriptions already read this snapshot | The held Explorer snapshot: a new reader request listing every type that matches | Games whose tools can look inside (RimWorld) |
| Mod settings | Our mods' settings by label and description | The kit's `rimworld-settings` | RimWorld |

## How it is built

| Part | How |
| --- | --- |
| **The kit** | A game-free `search` command over named sources, answering counts by source and group, then a group's matches, in the kit's envelope. Each game adapter adds its sources (RimWorld: Defs, save, log, settings). One SQLite full-text index per source in the kit's cache (SQLite's FTS5, in Python's standard library), stamped with what it was built from and rebuilt when that changes, with progress lines while building |
| **The reader** | phobos-modkit's heap reader gains a request listing every type name that matches a word, for the snapshot source and for the Explorer's "find a kind by name" |
| **The host** | Checks the words (one line, a sane length), the context and the filters against fixed lists, and the chosen save against Game files' list, before the kit sees them; the snapshot source goes through the Explorer's held session |
| **The window** | A Search page, and the top row in Go to anything; the overview and lists with the shared pager; every press through the trail (focus keys listed in `cross-links.md`) |
| **Speed** | Asked a quarter of a second after the last key; the overview first, then the open group; a target of a fifth of a second per answer on the owner's mod list, to be measured |
| **The Guide** | The page, "Find everything about a word", and the words Context and Whole words, in the same change |

## Agent choices, owner to revise

**The owner's choices** (on the Decisions page): the page key is **S**, "for search", which became **Shift+S** once the page keys
were renumbered on 25 Nov 2026 and Settings took S (the owner's choice by card); a new search **starts in the part you came
from** (Play from the Mods or Logs page, Code from Changes), with everywhere one press away. **Search takes Shift+S** (the owner's
card of 7 Dec 2026): Start the game, which had held Shift+S since 0.117.0, moved to **Shift+G**.

The name **Search**; Go to anything staying beside it; the context names and what each holds; starting in the context you came from;
ranking names before labels before descriptions; the page key (Decisions page); the flip key between overview and every match.

## Credit

The filters (`mod:`, `author:`, `id:`, `tab:`, `def:`) and building the index once ahead of time are Needle's ideas (ZIPender), as
its Workshop page describes them; no code of theirs is used or read.

## As built (7 Dec 2026, Companion 0.160.0, phobos-modkit 1.214.0)

| Part | As built |
| --- | --- |
| **The kit** | `search sources`, `build`, `overview`, `group` and `all`, every one `reads` with the `search` surface. One SQLite file per source and game in the kit's cache folder `search` (`<game>-<source>.sqlite`), with a words index (FTS5 `unicode61`, accents folded) and a letters index (FTS5 `trigram`), ranked by bm25 with a name weighing 10, a name's parts 6, the label 4 and the description 1. Built into a temporary file and swapped in, under the cache's one-builder lock, stamped with what it was built from; `overview` asks every source at once and says which are not built |
| **Sources on RimWorld** | Defs as patched (every Def the def index knows, with the mods that define and patch it and the patched label and description), the save (pawns, things by kind, factions, world objects), the log (`Player.log`, grouped as triage groups it), and our mods' settings (from the repositories' `config/doc-tables.json` settings tables, opening in the editor at their line). The snapshot through the Explorer's held session |
| **Other games** | Settings and the log are game-free (a game's log where the kit's game-files table names one); data and saves say "The tools cannot read <game>'s data files yet" and "…saves yet". Checked on Farming Simulator 25: all four said in words |
| **The reader** | `types` in the heap reader: every type whose name, or a part of it, matches the words, with owners; `look-serve` answers `search`, adding the descriptions already read this snapshot (at most 50,000 kept) |
| **The host** | `search_page.rs`; the words one line of at most 300 characters with no control characters; the mode and context from fixed lists; a source from the kit's four; a group one line; a page 1 to 10,000; a save's name only (the kit then finds it only among the game's saves). Overview, group, every match and the snapshot run in the Free lane, so typing never waits behind a slow reading; building waits its turn |
| **The window** | Focus keys `q`, `mode`, `context`, `from`, `view` (`group`, `all`), `source`, `group`, `page` and `save`. Matches shown as words with `<mark>` pieces cut by the kit's character spans, never as markup |
| **The Explorer** | Find a kind by name, on its overview, through the same request (not offered while browsing frozen, which reads only the overview, one kind and the checks) |

**Measured on the owner's RimWorld (about 360 mods), 7 Dec 2026:** the first build took 2 min 7 s (Defs 46,356 things in 89 s,
the save 4,602 in 3.9 s, the log 2,475 in 5.9 s, settings 383 in 28 s). An overview answered in 33 to 41 ms inside the kit
("steel": 397 matches in 34 ms; "ste" as any letters: 6,156 in 41 ms), plus about 0.3 to 0.5 s to start the kit's Python each
time, so typing to answer is about half a second after the quarter-second wait.

**Agent choices, owner to revise:** the context of each of Go to anything's kinds (mods, watches and recordings are Play; code,
commits, versions, entries, test rows and timeline facts are Code; the Guide, reports, pages, things to do and settings are Help);
Tools and Plugins pages start in Help; the keys on the page (**A** every match, **E** widen, **L** whole words or any letters);
Enter in Go to anything still opens the best thing found, Everything about "…" only when nothing else matched; settings from the
doc-tables tables rather than a RimWorld-only settings reader, so every game with such a table has them; the log built again
whenever it changed (it grows while the game runs).

**Differences from the design:** the save is checked as a save's name, and the kit finds it only among the game's saves, rather
than checked against Game files' list in the host; the save chosen on the page, not on Game files.

## Recordings as a source (0.182.0, kit 1.255.0; the owner's answer of 15 Dec 2026, "Add recordings as a source")

| Part | As built |
| --- | --- |
| **The kit** | A fifth source, `recordings`: every method each kept recording saw on its stacks for a millisecond or more, in the mod it belongs to (or the game, or its engine; .NET's and libraries' own left out), labelled with its time and the recording's date. Game-free (`search.recordings_source` over a folder of `sampling` indexes); RimWorld names `rimworld-perf`'s folder |
| **What is searched** | The method's name and its parts only. **Agent choice, owner to revise:** the recording's label and folder name are kept out of the searched text, since a word in a label would otherwise match every method in that recording; they travel in the match's target instead |
| **The host** | `recordings` joins the kit's fixed list of sources |
| **The window** | In Play and Everywhere, and on This page from Performance. A match opens Performance on its recording, at **callers** of that method (focus keys `recording`, `look`, `text`) |

**Measured on the owner's recordings, 15 Dec 2026:** 80,448 methods indexed in about 10 s; "Radio" found 4,724, nearly all in D'thorga
Radio Framework's own namespace, in about 30 ms inside the kit.

## Our own records (0.253.0, kit 1.394.0; the owner's card of 1 Jan 2027)

**Where was something decided, designed, answered or said?** The **Records** context, and **Your own records** in Everywhere. No game is asked, so
both work on a set of tools, and with no game listed.

- **Agents' notes and past conversations are private, and off at first.** Settings, Games, **What Search may read of yours** has a switch for each.
  Off deletes its index.
- **A third switch lets agent sessions, Chat here included, search those that are on** (owner: "Me, and sessions if I switch it on"). What a session
  finds goes to its AI service. Help on pages and What next's sorting never get them.
- **What the person chose on a question card is found too** (0.257.0, kit 1.395.0; the owner's yes of 2 Jan 2027, by card), with its question, as part of past
  conversations and so under the same switches. It says **You, on a card**; `kind:pick` finds only those.
- **The window asks `private-search`, a session `record-search`** ([what each reads](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/record-search.md)).
  Chat refuses any report the kit keeps from AI programs.

| A match | Opens |
| --- | --- |
| A card that still stands | Decisions, at the card |
| A changelog entry | Changes, at the code behind it |
| A section of a record, a handoff, an old card, a note, a conversation | The reading panel, among what stands around it. A section also opens in your editor |

- **The panel reads the index, not the file.** A private one's words are let go as the page is left, and `data-secret` keeps them out of pictures and
  of what an AI is asked.
- **Only what changed is read again** as the page opens: 45 s the first time on the owner's PC, about 2.5 s after.
- **Window**: `own.ts`, `own.svelte.ts`, `OwnOverview`, `OwnMatches`, `OwnReading` and `OwnSearchPanel`. **Host**: `search_page.rs`, `own_*`.
