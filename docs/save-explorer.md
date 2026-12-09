# Save explorer: design (20 Nov 2026)

**Status (29 Nov 2026):** **three slices are built**, not tested on screen: the first (Companion 0.122.0, phobos-modkit 1.155.0; the
owner's card "Save explorer, first slice", 28 Nov 2026), the explorer, search and one thing in full; and **what each mod has in
this save** (Companion 0.124.0, phobos-modkit 1.158.0; the owner's card of 29 Nov 2026); and **save against save** (Companion
0.125.0, phobos-modkit 1.159.0), for RimWorld. What differs from the
design below is in [What the first slice left](#what-the-first-slice-left); the slices after it are listed at the end.
**Save sizes and what each mod holds** is designed (6 Dec 2026), not built: [its section](#save-sizes-and-what-each-mod-holds-design-6-dec-2026).

**The owner asked whether the Companion should let players "delve deep into their save-files and like the Coding tools ... see
relationships visually"** (20 Nov 2026). The agent's answer was yes, starting from what the tools already read. **Owner's choices
(20 Nov 2026):** the explorer and one thing in full come first; **written for players from the start**: plain words, no tool names
on the page, any save and any mod list.

## Read this first (gotchas)

- **It only reads.** A save is never written, and **save editing is not part of this design**: it is risky, and other tools do it.
- **Never the whole save as one picture.** The owner's RimWorld saves are about 300 MB. Every view starts from one thing, one
  part of the save or one search, the way the Code map starts from one piece of code.
- **A save holds what the game saved, not what it works out.** A kind's name, never its label; values before any mod's patches;
  half of a colonist's mood (the mood report's gotcha). Labels come from the installed mods, so a save made with other mods shows
  some names as saved.
- **Most of the facts exist already** in phobos-modkit's save index (`docs/rimworld-save.md`): things, pawns, health conditions,
  traits, skills, factions and how each stands with the others, maps, world objects, what mods saved, what holds what, and one
  thing's saved data in full. **The page's real gap is typed inputs**: the Reports page runs only reports that need nothing
  typed, and this page is the first that sends a search or an ID to a tool.
- **The indexer is general.** It counts every element path in any XML file and records where each element sits
  (`crates/xml-index`), so the tree and one element in full can work for any game whose saves are XML, not only RimWorld.

## The four questions

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open any save, see what it holds by kind and by place, find anything in it by name, kind or ID, and open one thing to see everything it saved: its values, what holds it and what it holds, with a press from each to the next |
| What does it stop them doing? | Opening a 300 MB file in a text editor, or guessing where a thing went, what a removed mod left behind or why a save is large. It changes nothing |
| How does it change the way they work? | A question about their colony that needed a terminal command or an agent session becomes a few presses from the save shelf |
| What outside the program notices? | **Nothing, by choice**: it only reads. The game, the save and the repositories never see it |

## What the page shows

```mermaid
flowchart LR
  S[Save shelf on Game files] -->|Explore this save| X[Save explorer]
  X --> T[What it holds: the tree]
  X --> F[Search]
  T --> O[One thing in full]
  F --> O
  O -->|what holds it / what it holds| O
  O -->|its kind| K[Which mod defines it]
  K -->|kind defined in one of the game's repositories| C[Code map]
```

| Part | What it shows | For every game whose saves are XML | What a game's tools add (RimWorld first) |
| --- | --- | --- | --- |
| Which save | Its name, date and size, and when it was last read; another save from the shelf or a list | Yes | The game's version, the colony's age in days, its maps |
| What it holds | A tree, like the code viewer's list of files: each part of the save with how many there are, opened a level at a time | The save's own parts, from the indexer's count of element paths | Friendly groups above them: Maps, Things by kind, People and animals, The world, What mods saved |
| Search | Anything matching a name, kind or ID, with `*` and `?` | Parts of the save by name | Things, people and animals, world objects |
| One thing in full | Every value it saved, as a nested list that opens and closes; what holds it, out to the map or the world; what it holds, each a press away | One element of the save, by its place in the tree | Its kind with the label the installed mods give it, the mod that defines that kind, and a press to the Code map when that kind is defined in one of the game's repositories |

**A kind no installed mod defines is marked "not in your mods now"**, with its saved name. That alone answers, thing by thing,
what a removed mod left behind; the mod footprint slice (below) counts it for the whole save.

### Words for players (agent choices, owner to revise)

| The save says | The page says |
| --- | --- |
| `def` | kind |
| hediff | health condition |
| component | kept by the game or by a mod |
| `li[3]` | item 4 |
| thing ID | ID, shown with a copy button |
| world object | place on the world map |

The saved name is folded beneath each friendly one, and **Copy as command** carries the saved names, so an agent session sees
exactly what the person sees.

## How it is built

| Part | How |
| --- | --- |
| The facts | **phobos-modkit first, then the pin.** K1: `rimworld-save`'s `things`, `find` and `thing` give their answers as data as well as tables (nested values, what holds it, what it holds), to be checked against what they give today. K2: a general save tree for any XML save, from the indexer's count of element paths and the place each element sits, with one element read by its place; for a game whose save is a folder of XML files, a file at a time. K3: labels and the defining mod for each kind, from the kit's Def index. K4: the manifest marks these reports with a new `save` surface and declares each option. Each speaks progress lines |
| Typed inputs | The host reads each option from the manifest, checks the text against its kind and a shape (an ID: letters, digits, `_` and `-`; a place in the tree: names separated by `/`; a search: one line of a sane length) and passes it after `--` as one argument, so nothing typed reaches a command line any other way. `AGENTS.md`'s "What the program may do" gains a line in the change that builds it |
| Reading | The save is read once, from a copy, into the kit's index: about a second and a half for the owner's RimWorld saves, with a bar while it runs. Later presses take well under a second. One thing in full reads only that thing's bytes from the save, and **is refused when the game has saved over it since**: the page says so and offers **Read again** |
| Drawing | The tree and lists from the components already there; one nested-list view for saved values. No new library. The relationship pictures (a later slice) reuse the Code map's drawing in `src/lib/connections/` |
| Moving | Every press goes through the trail, with focus keys `save`, `place`, `thing` and `search`, listed in `cross-links.md` when built. Go to anything offers one entry, **Search this save for ...**, rather than searching the save live as you type (**the owner's choice**, on the Decisions page: "One Search this save entry") |
| Where | Under Play, after Game files; key **V** (**the owner's choice**, on the Decisions page); every save on the Game files shelf gets **Explore this save** |
| The Guide | A page entry, a How do I...? answer ("Find where something went in my save") and the words above, in the same change |

## Games

| Game | What it can show | Checked |
| --- | --- | --- |
| RimWorld | Everything above | When built |
| Farming Simulator 25 | Its saves are folders of XML files (agent's knowledge, to confirm when built): the tree and one element in full, a file at a time; no friendly groups until a game adapter adds them | When built |
| A game whose saves the tools cannot read (Project Zomboid's, for one) | The page says in words that this game's saves cannot be read yet | When built |

**Check it on two games before calling it done** (`AGENTS.md`): RimWorld and Farming Simulator 25.

## Limits

- **Pawn names and colony details are on screen**, and in any picture the page saves. The kit already shows the home folder as
  `~` in what it reports.
- An index lives in the kit's cache, outside every repository, and the kit's clean-up already lists stale ones.
- **Not tested on screen** until the owner says so, like the rest of the Companion.

## Agent choices, owner to revise

The key V; the page under Play; one Go to anything entry rather than a live search; the friendly group names and the words table
above. The key and the search are on the Decisions page.

## What the first slice left

- **The key is Shift+V, not V**: the Explorer had taken V (0.41.0) since the owner chose it here. **Owner's choice (28 Nov
  2026): "Keep V on the Explorer"**, over giving V to the Save explorer and moving the Explorer to Shift+V.
- **One thing's values show as a table** (path and value), not yet the nested list that opens and closes.
- **Friendly group names** (Maps, Things by kind, People and animals) are not over the tree: it shows the save's own parts, a list
  item as "item". Search groups its answers by people and animals, things, kinds, places on the world map and parts.
- **Go to anything** has no "Search this save for ..." entry yet; the page's own search does it.
- **Only RimWorld**: Farming Simulator 25's saves need a reader of their own giving the same refs (`thing`, `place`) through the
  `save` surface; every other game is told in words that its saves cannot be read yet.
- **Copy as command** is the command line under one thing in full.

## Save sizes and what each mod holds: design (6 Dec 2026)

**Status: built, all four slices, in 0.167.0 with phobos-modkit 1.225.0** (10 Dec 2026; `design-record.md`, Save explorer). The
handoff is kept whole in [history](history/handoff-2026-12-06-save-sizes.md). **What the build found changes one gotcha below**: on
the owner's PG19 (367 MB), 154 MB of storage filters were VFE Factory's 767 conveyors', not the game's shelves, so a filter counts
in its building's mod and is shown apart, rather than put down to the game.

**The owner asked to make the mod footprint "more fine-grained"** (6 Dec 2026), after a phobos-rimworld session measured their
newest save by hand: where its 378 MB went, and how much of it each mod holds. The owner was relieved to learn "our mods don't
bloat it too greatly, that's been a worry of mine": that worry is a player's question, and today it takes an agent session to
answer.

### Save sizes: read this first (gotchas)

- **Count each byte once, for the outermost thing.** A pawn's bytes already hold its health conditions, its gear and what it
  carries; a shelf's hold its storage filter. Add an item's bytes to the pawn's mod and again to its own, and the shares pass 100%.
  A thing held by another counts inside its holder; the page can still list it under its own mod, marked "inside ...".
- **Elements are not bytes.** The indexer counts elements per path today (`element_path` has `count`, no bytes); the kit's `thing`
  table already has each thing's `start` and `end` offsets, so things have sizes now and parts of the save do not.
- **The biggest parts are rarely one mod's.** On the owner's save, storage filters took 39% of the elements: 981 buildings with
  about 4,000 entries each, the game's own way of saving "allow everything". The page has to say that plainly, or a player blames
  the mod whose shelves they are.
- **A kind made in code has no Def file to own it.** Since kit 1.185.0 a kind a patch adds whole counts for that patch's mod, and
  techprints, psytrainers and neurotrainers count for the mod behind them. One case is left on the owner's save: Hospitality's
  `RoyalBedGuest`, made in C#. See loose end A.
- **It only reads**, like the rest of the page, so it needs no setting of its own (`designs.md`: no risk to the player's things).

### What the owner's save showed (PG13, 6 Dec 2026, measured)

10.2 million elements, 378 MB, 68,236 things. Our own mods hold about 2,040 things.

| Part of the save | Elements | Share |
| --- | --- | --- |
| Storage filters (981 buildings, about 4,000 entries each) | 3.93M | 39% |
| World pawns | 2.40M | 24% |
| History | 0.71M | 7% |
| Rest of the map | 0.56M | 6% |
| Cached ingredients | 0.42M | 4% |
| Rest of the world | 0.33M | 3% |
| Battle log | 0.19M | 2% |

### Save sizes: the four questions

| Question | Answer |
| --- | --- |
| What does it let the person do? | See how much of a save each mod holds, in bytes and as a share; open one mod to see its kinds by size and the size of one of each; see which parts of the save are biggest, a level at a time; read one plain line where a known pattern explains a large part |
| What does it stop them doing? | Guessing, or blaming a mod for a save's size without a figure; asking an agent session to measure it by hand |
| How does it change the way they work? | "Is this mod bloating my save?" becomes two presses from the save shelf, before they remove a mod or start a new colony over it |
| What outside the program notices? | **Nothing, by choice**: it only reads, like the rest of the Save explorer |

### The slices

**Owner's choice (6 Dec 2026, on the Decisions page): "All four in one release"**, over the agent's lean of slices 1 and 2
first. So slice 3 ships with bytes per part, not on element counts first, and the leans in the last column are now only the order
of work inside that one release.

| # | Slice | What the player sees | Work | Agent's lean |
| --- | --- | --- | --- | --- |
| 1 | **Size per mod** | Bytes and share of the save as two columns on "Each mod in this save", sortable | Small: the kit's `rimworld-save mods` sums `end - start` per thing, outermost only | **First**, with slice 2 and loose end B |
| 2 | **Inside one mod** | Its kinds by total size, with how many there are and the average size of one (a deep hopper: about 1.3 KB, 25 values) | Small: the same sums, grouped by kind | **With slice 1**, one release |
| 3 | **What fills this save** (was "Why is this save so big") | The parts table above, each part opening a level deeper, with the mod behind it where one is | Medium: byte totals per element path need a small addition to the kit's Rust `xml-index` | **Second**, with bytes per part in the same release (the owner's choice above). The most game-free slice: it works for any XML save |
| 4 | **Plain advice for patterns** | One line beside a part a known pattern explains: "Storage filters: each shelf saves its whole allow-list; this is the game's own way and harmless" | Small per pattern, as data per game | **Last.** Only patterns seen in real saves; the wording is the agent's, owner to revise |
| 5 | **Relationship pictures** (already below) | Family, rivals, bonded animals, factions, what holds what | Medium to large: a pawn relations table in the kit's save schema | **Separate, later**: not part of this round |

### Loose ends

- **A. Kinds a mod makes in code.** A small per-game data file in the kit (a kind name pattern and the mod that makes it), so
  Hospitality's `RoyalBedGuest` counts for Hospitality and not as left behind. **Agent's lean: data, not a special case in code**,
  in the kit's RimWorld adapter, with a test.
- **B. The attribution sentence** in the slices table below said only "a kind counts for the mod that first defines it"; corrected
  in this change to say patch-made kinds too (kit 1.185.0). **Bundle any further wording with slice 1.**

### Where it lives

**Built into the Save explorer, not a plugin: the owner's choice (6 Dec 2026, on the Decisions page)**, as the agent leaned. Every player with a save wants it; plugin pages are locked frames that cannot add
columns to a core page; the game-specific part (which mod owns a kind) already sits in the kit's RimWorld adapter, which ships in
the RimWorld tools package; and slice 3 works for any XML save. **A plugin fits a
different idea**: the crew-readiness view the owner asked about the same day (how ready each colonist is for vacuum, and the like),
parked for a day with tokens to spare.

### Save sizes: games

RimWorld gives everything. Farming Simulator 25 would get slice 3 only, once a reader for its saves exists (its saves are folders
of XML files; not yet checked). **Check on two games before calling it done**, as for the rest of the page.

## The slices after this one (not on the build list yet)

| Slice | What it lets the person do | What it needs |
| --- | --- | --- |
| **Relationship pictures** | See what holds what, how factions stand with each other, and family, lovers, rivals and bonded animals, one thing in the middle and its links around it, drawn with the Code map's drawing | What holds what and factions are indexed already; **the social web needs a new table in the kit's save schema** for relations between pawns |
| **What each mod has in this save** | See every thing, health condition, place on the world map and kept value grouped by the mod behind it, and **whether removing a mod from this colony is safe**, with real counts | **Built** (0.124.0, kit 1.158.0; the owner's card of 29 Nov 2026, chosen over "save against save", "search, overview first" and "nothing larger yet"). A kind counts for the mod that first defines it, or, since kit 1.185.0, for the mod whose patch adds it whole; techprints, psytrainers and neurotrainers for the mod behind their research, psycast or skill; corpses, blueprints, frames and meat for their base kind's; a vehicle by name; kept state by its class's namespace, a match by name. The verdicts are the agent's wording, owner to revise. On the owner's PG3: 214 mods, 31 kinds left behind; on PG13 after kit 1.185.0, 1 (Hospitality's `RoyalBedGuest`, made in code) |
| **Save against save** | See what changed between two saves (things that came and went, people who arrived or left, conditions gained or healed) on the Timeline | **Built** (0.125.0, kit 1.159.0; the owner's yes of 29 Nov 2026): **Compare it with** on the page, and each save on the Timeline's day with **What changed since** the save before it, whatever its day. The kit's `diff` opens on a few sentences, with each pawn and kind linked |
| **Why is this save so big** | See which parts of a save take the most space, and how much each mod holds | **Designed, 6 Dec 2026**: [Save sizes and what each mod holds](#save-sizes-and-what-each-mod-holds-design-6-dec-2026), four slices |
