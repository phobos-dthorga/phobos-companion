# Kept for later: everything proposed and not yet built

**Status (27 Dec 2026):** read against the changelog on this day, and cut to what is still to build. Everything on the first build list
(items 1 to 5 but for one part), round two (R1 to R5) and retiring RimSort (M6a to M6d) is built. **The list as it stood, with each
item's owner's words and the version that built it, is kept whole in
[history/later-2026-12-27.md](history/later-2026-12-27.md)**; a comment in the code that names an item of this file by number means that one.
When an item here is built, its row goes and `design-record.md` says how it was built.

## Read this first (gotchas)

- **Nothing here starts without the owner's word**, but for the slices whose design list already has a go.
- **Every item still answers the questions of `rules/designs.md` when it is built**, in `design-record.md`.
- **Multi-game first** (`AGENTS.md`): each is designed as something any game can fill, and a game that cannot is told so in words.
- **One decision is the owner's alone and stays open:** whether the Companion may ever delete old autosaves or Real Ruins files to
  free space. Until the owner says so, it only shows sizes (the shared rule: never delete to free space without telling the owner
  and waiting for their choice).

## Being built now, slice by slice

Designs kept as slices show how far along they are on the **Designs** page (Shift+L), from phobos-rimworld's `config/designs/`:

| Design | Where |
| --- | --- |
| **Seven things the owner asked for on 23 Dec 2026** (Look again, a mod's pages, Settings in play, packing and more) | All built but a sketch, cg-s7. phobos-rimworld's `docs/development/archive/companion-seven-things.md`, list `cg` |
| **The Companion's own speed, round three** | phobos-rimworld's `docs/development/tools-and-code/companion-speed.md`, list `sp` |

## Designed, waiting for the owner's word

| What | What is left | The design |
| --- | --- | --- |
| **Coordinating many sessions at once** (the owner, 30 Dec 2026): claims that know whether their session still runs, a line for the PC's one heavy run in place of each session's own waiting loop, questions turned back while the owner is away, landing as one command, and a Sessions page that draws the day as a dragon | Two sketches: sc-s9 (rows for other agent programs) and sc-s15 (landing a second piece on a first). Built 30 and 31 Dec 2026: phobos-modkit 1.363.0 to 1.384.0, D'thorga Companion 0.235.0, 0.236.0 and 0.246.0. List `sc`, in phobos-rimworld's `config/designs/` | [session-coordination.md](session-coordination.md) |
| **The Companion as a coordination centre** (the owner, 30 Dec 2026): its new identity, for other people from the start, with four more pages chosen (the night's story first) and Codex as the second agent program | Codex, then Copilot CLI. **With a go**: Linux ([linux-and-servers.md](linux-and-servers.md)), and a winget entry once the owner says to send it. Built 30 and 31 Dec 2026: the night's story, the coordinator, a first run with no game, starting from the queue, messages, a Claude Code plugin ([session-plugin.md](session-plugin.md)) and records that name their PC (0.237.0 to 0.246.0). **Where each goal stands and what would meet it, researched 31 Dec 2026: [meeting-the-goals.md](meeting-the-goals.md)** | [coordination-centre.md](coordination-centre.md) |
| **Companion Squared, a phone app** (the owner, 31 Dec 2026): from away, does anything need me, the sessions, the night and the PC, and an answer to a question. Android first | The app itself. **Built 31 Dec 2026** (0.246.0, phobos-modkit 1.384.0): staying by the clock, a note by e-mail, which needs no app ([notes-by-mail.md](notes-by-mail.md)), and the kit's phone summary. The app's first slice is a trial that is thrown away, with no go yet. It needs no server of ours, which stays set aside below. List `sq`, in phobos-rimworld's `config/designs/` | [companion-squared.md](companion-squared.md) |
| **Joined statements**: one line on a test row, a version, a fault or a mod saying what several pages know about it together, and the full account in the right-hand panel | Slices 2 to 6. Slice 1, what the pages say of a mod being true first, is built (0.145.0) | [joined-statements.md](joined-statements.md) |
| **Radio on the Atlas**, as a plugin of our own: backbone and relays, towns on the radio, radar and air watch, the sky | All of it | [radio-atlas-plugin.md](radio-atlas-plugin.md) |
| **Texts**, after the page (0.146.0) | Home counting what waits; the same words said many times, judged once; translations, once a mod has one | [texts.md](texts.md#what-comes-next) |
| **Debugging the running game**, after the Explorer (0.41.0) | Layer 2, a live view through D'thorga Framework, and layer 3, a debugger, which waits for a second probe too | [debugging.md](debugging.md) |
| **The art and sound plugin**, after its slices 1 to 3 (0.143.0) | Slice 4, night runs on the graphics card, and slice 5, help with the words | [art-and-sound.md](art-and-sound.md) |
| **Save explorer**, after what it reads, compares and measures (0.122.0 to 0.167.0) | Relationship pictures: what holds what, how factions stand, and family, lovers and rivals. The social web needs a new table in the kit's save schema | [save-explorer.md](save-explorer.md#the-slices-after-this-one-not-on-the-build-list-yet) |
| **Editors**, after both add-ons and Follow along (0.147.0 to 0.152.0) | Trying Rider, Zed, Sublime Text and Notepad++ on a computer that has them; Visual Studio sent to a line, if Microsoft ever documents a way. The Visual Studio add-on's move to the 2026 packages is phobos-modkit's | phobos-modkit `docs/editors.md` |
| **For another person** | What the audit still lists, translation (C1) and Linux (C2) the largest. Read again on 31 Dec 2026 for a person with agent sessions and no game: Linux comes first by the owner's word, then signing (O6) | [release-audit.md](release-audit.md), [release-for-strangers-research.md](release-for-strangers-research.md) |

## Asked for or agreed, not designed

| Item | Where it came from | What it needs or waits for |
| --- | --- | --- |
| **RimWorld extras on Game files**: the start-up chart over launches, crashes on the Timeline, and a shelf of what the owner made in game (`Xenotypes`, `PrepareCarefully`, gravship blueprints, missile designs, `Empire` squads) | The part of item 5 not built; the owner's yes of 19 Nov 2026 | The kit's `startup-impact` and `crash-dump` readings as Timeline facts; the creations folders listed |
| **Stop for Send several at once**: ends the step in hand cleanly and records it | The fault of 8 Dec 2026 ([its handoff](history/handoff-2026-12-08-batch-stall.md), F); the rest of it was built in 0.165.1 and 0.165.2 | A way for the kit to end a batch between two mods, or in the middle of a build. A build that takes over 10 minutes is ended already |
| **Atlas: the fleet layer**: every vehicle and convoy the player owns drawn on the globe from a save (convoys with their route, aircraft in flight, vehicles left parked or at a depot, sling wrecks), each with what it is doing and what it needs, as D'thorga Framework's Fleet board shows them | The owner, 22 Nov 2026: "Maybe the Fleet window could be part of the World/Atlas view too?"; their card the same day: the Fleet in game now, **the Companion's atlas later** | A kit save reader for the vehicle world objects (Vehicle Framework's caravans, aerial vehicles, stashed vehicles) and our vehicles' saved state; then one more atlas layer. **Generic first**: "things that move across a world map, with a state and a need" is a layer any game's save can fill |
| **Atlas: stepping through saves**, and links from places to the atlas | `design-record.md`, atlas | Not scheduled; the radio plugin's third part wants it too |
| **S1: design records joined to code**, and **S5: rules joined to the checks that enforce them** | [history/cross-links-proposal.md](history/cross-links-proposal.md). **The owner's choice** (Decisions page): after the game-files work, which is done but for the extras above | S1: a way to tie a design record's sections to the code that builds them. S5: a list tying each rule to its check script |
| **Search our own records and conversations**: design records, changelogs, handoffs, answered cards, agents' memory notes and past session transcripts, by words first, then perhaps by meaning, for the person on Search and for a session as a kit report | The owner, 31 Dec 2026, asking about "the use of Elasticsearch and other, likewise products for Companion" | Their word, then a design. **Agent's lean: no search server.** The kit's Search already stands on SQLite's FTS5, and a trial that day found it enough: 1,581 record files (34 MB) indexed in 3 s, the words of 2,538 transcripts (59 MB of 6.1 GB) in 33 s, questions answered in about 2 ms or less. Elasticsearch would be a separate Java server to install and keep running, and its default build needs Elastic's agreement to be passed on inside a commercial program. **By meaning** (a small local model and a vector table beside FTS5) is a second step, only if words prove not enough. Transcripts and memory notes are private: their index stays on the PC, off until asked for, and out of anything shared |
| **A search engine that can be swapped, for code far larger than ours**: a possible future need, not a wish for now | The owner, 31 Dec 2026, asking what Elasticsearch would do for large codebases, then "let's go with your suggestion and record it as a possible, future, need" | **Nothing until somebody has such a codebase.** Ours does not need it: 9,907 files (1.65 million lines, 81 MB) went into an FTS5 index of three-letter pieces in 23 s and answered in about 1 ms. **When Search is next changed, keep its engine behind one interface**, so another can take SQLite's place. The first to look at is Zoekt, made for code; GitHub left Elasticsearch for code and GitLab added Zoekt beside it. Elasticsearch itself suits a shared server for many people, or logs from many machines, and could then be reached by a plugin |
| **Theming, round two** | The owner's wish of 21 Nov 2026 | [Below](#theming-round-two) |
| **Going online: what is left of it** | The owner's answers by card, 23 Nov 2026 | [Below](#going-online) |
| **Running the Companion on another machine of the owner's** | Limits in `design-record.md` | The same audit as for another person |
| **Deleting old autosaves or Real Ruins files** from the Companion | Game-files discussion, 19 Nov 2026 | **The owner's decision.** Until then, sizes only |
| **Prefs, KeyPrefs and Knowledge views** | Game-files discussion | Low value; build only if the owner asks |

**RimSort itself goes when the owner says**; nothing here removes it.

## Going online

**Built:** O1, releases with an updater (0.85.0, [releases.md](releases.md)); O3, the upstream watch at night (0.63.0); O4, report links
and gate lights (0.61.0 and 0.65.0); and known problems, the first of O2's feeds (0.64.0). [online.md](online.md) has their design.

| # | Still to come | What it would give | What it needs first |
| --- | --- | --- | --- |
| O2 | **The other data feeds**: sort rules of our own, Guide entries, themes, and a built-in list of D'thorga's feeds for strangers | The Companion improves without a new installer. The Guide's entries from outside (release audit B4's rest) are the same work | The owner's word. The feed format and its check are built |
| O5 | **An off-site copy of what cannot be made again** (the owner chose both routes) | Saves, trainings, models and art masters outlive a fire, a theft or a dead power supply | **(a)** Synology's Hyper Backup from the NAS to a bucket is **the owner's own step, with no code of ours**; it covers only what is on the NAS. **(b)** A bucket as a new safe-copies destination in phobos-modkit, encrypted on the PC first, **needs the owner's word on a shared rule** (`rules/safe-copies.md` keeps game-derived and personal files in a private local folder), rclone or a small client of our own, and the encryption key kept somewhere outside the house. About US$1 a month for 100 GB (prices read 23 Nov 2026) |
| O6 | **A signed installer**, by SignPath Foundation (the owner's choice) | Windows stops warning of an unrecognised program | The owner's application with multi-factor login, and SignPath's answer. The code signing policy it asks for is in the [README](../README.md#code-signing-policy); its four catches are in [signing.md](signing.md). **A fifth, read 31 Dec 2026**: its terms forbid a maker's own proprietary part, so ask it about paid extras first ([release-for-strangers-research.md](release-for-strangers-research.md), gotcha 3) |

**Set aside (agent's recommendation, 23 Nov 2026; the owner has not ruled on these):** a server of our own or any usage reporting
(something to keep alive, and against "nothing is sent anywhere"), and a bucket for public downloads (GitHub Releases already gives that
free).

**Suggested order (agent's lean):** O5(a) at once, being the owner's own step; then O6, and O2's rest; O5(b) when the owner has worded the rule.

## Theming, round two

**The owner's wish (21 Nov 2026):** to bring in, eventually, "the rest of the theming ideas from my other Svelte, etc. projects like OnAir".
Not designed. **What is left**, read from each program's own records on 21 Nov 2026 (agent's reading, to confirm with the owner when this
is designed); T8, text size, is built (0.168.0):

| # | Idea | From | What it would give |
| --- | --- | --- | --- |
| T1 | **A light theme** for a bright room (OnAir's Daylight) | OnAir WyrmGrid, its fourth built-in | A choice beside the dark ones; dark stays the default (the owner's preference) |
| T2 | **Where each theme came from**: built in, or brought in, and when it was brought in and last changed | OnAir WyrmGrid (`provenance`: bundled or local import, imported and updated times) | Knowing which themes are yours and how old they are |
| T3 | **Revisions kept, never overwritten**: bringing a theme in and using it are separate steps; the chosen one is pinned by its id, version and a hash of its contents; a broken chosen one falls back without the failed file being deleted | Republic Observatory, ADR-0015 | No theme lost to a bad edit, and evidence kept of what failed |
| T4 | **Remedies, not just ratios**: the maker says how to fix a failing pair (lighter or darker, and by about how much) | Republic Observatory, ADR-0015 | A theme author fixes a problem without guessing |
| T5 | **A contrast audit of every page** in every built-in theme and a generated "boundary" theme (one at the edge of every rule), in the browser check | Republic Observatory, ADR-0015 | Catches a component that draws a colour the theme checks never saw, as removed code's background was until 0.41.1 |
| T6 | **More colours the host derives and checks**, such as a tinted guidance surface for help and tutorial panels (a little of the success role over a surface, with ordinary and muted words checked on it) | Republic Observatory, accessibility guidance | The Guide's panels and tips stand out as help, readably, in every theme |
| T7 | **The atlas's colours from the theme**: places, labels and their halos as theme roles | OnAir WyrmGrid (`map_label`, `map_halo` and the like) | The globe matches the chosen theme instead of fixed ramps |
| T9 | **A theme that changes by itself**, each day, from those the person ticks, and **Surprise me** | The owner, 1 Jan 2027 | A window that is new each morning. First of the ideas in [delights.md](delights.md), with hidden games and the dragon: ideas only, no go |

**Not on this list**, as in both programs: fonts, pictures, layouts or any CSS in a theme, which stay refused. Community language
packs (OnAir's ADR-0010) are the same idea for words, and belong with translation, not theming.
