# Kept for later: everything proposed and not yet built

**Status (24 Nov 2026):** the build list's items 1 to 5 are built (0.22.0 to 0.32.0), untested on screen, except item 5's
RimWorld extras (below). Under "Not on the build list yet", going online is designed and four slices built
([online.md](online.md)), reading code closer is built to step 3, and the rest waits for the owner's word. The owner said yes to all of it ("Absolutely with all of these and
for what we are not implementing just yet, make sure to document and record those for later so that they are not lost"), in the
order of the build list below. Each item's status changes here in the change that builds it; once built, its design moves to
`design-record.md` and this record keeps one line pointing there.

## Read this first (gotchas)

- **Build order is the owner's go-ahead, not a schedule.** Items 1 to 5 are built (Companion 0.22.0 onwards); everything under
  "Not on the build list yet" waits for the owner's word.
- **Every item still answers the three questions when it is built** (what it lets the person do, what it stops, how it changes the
  way they work), in `design-record.md`.
- **Multi-game first** (`AGENTS.md`): every game-files view below is designed as a generic view any game can fill, with RimWorld's
  extras on top, and a game that cannot fill it is told so in words.
- **One decision is the owner's alone and stays open:** whether the Companion may ever delete old autosaves or Real Ruins files to
  free space. Until the owner says so, it only shows sizes (the shared rule: never delete to free space without telling the owner
  and waiting for their choice).

## The build list (owner's yes, 19 Nov 2026)

| # | Item | What it lets the owner do | Status |
| --- | --- | --- | --- |
| 1 | **Screen notes ("something's off")** | Press one key on any page, add a few words or none, and the picture, the address, the version and the time land in a folder agent sessions read at the start: "this looks wrong" without having to describe where | **Built**, 0.22.0 (see `design-record.md`) |
| 2 | **Records backup** | Copy the Companion's own records (test verdicts, key decisions, "looked at" marks, the history log, shortcuts, the central settings file) to a folder of the owner's choosing on the NAS, with a note on Home when the last copy is old. Synology does not back up the app data folder | **Built**, 0.22.0; copies itself every 6 hours from 0.29.0 (see `design-record.md`) |
| 3 | **Claims board** | See which agent session holds which version number, test row or file, from a tiny shared claims file the sessions write and read; ends the cross-session "is 0.174.0 yours?" messages | **Built**, 0.22.0 (see `design-record.md`) |
| 4 | **Decisions page, and the page bar grouped** | Answer open decisions with a button, each showing its options and the agent's lean, instead of hunting through design records; the bar grouped into Play (Home, Mods, Tests, Logs, Atlas), Code (Changes, Timeline, Code map, Make-up) and Tools (Reports, Settings, Decisions) | **Built**, 0.22.0 (see `design-record.md`) |
| 5 | **Game files** | See what the game itself writes: what changed since you last played, saves, screenshots, disk use; add a game from Steam without hand-editing `games.json` | **Built in part**: 0.22.0 what changed, saves, screenshots as a list, space; 0.28.0 the launch before last; 0.31.0 adding a game from Steam and better guesses; the rest below |

### 1. Screen notes

- **One key and one button** on every page (a free key; `p` is the picture key, so not that). A small dialog with an optional words box.
- Saves the page picture (the same drawing as Save a picture), the page address (N3), the Companion's version, the time and the
  window size, as `screen-notes/<stamp>/picture.png` and `note.json` in the Companion's app data folder.
- A kit command lists open notes and marks one resolved, so agent sessions can read them at the start; a rule in this repository's
  `AGENTS.md` (and the agent's memory) says to check them.
- Home shows how many notes are open.

### 2. Records backup

- A kit command copies the Companion's data folder, the history log folder and the central settings file into a dated folder under a
  folder named by a central setting (the owner sets it on the Settings page).
- A button on the Settings page, and a note on Home when the newest copy is older than a set number of days, or there is none.
- **Never deletes an old copy**: the owner prunes by hand.
- **Saves are a separate, bigger question** (the RimWorld saves folder alone is 15 GB): not part of this item.

### 3. Claims board

- A kit `claims` command (list, take, release) on one shared file in the kit's local data, each claim with its session, what it holds
  (a version, a test row, a file) and when it was taken; an old claim shows its age rather than vanishing.
- Home shows the board: who is working on what.
- **A shared rule** in phobos-modkit `rules/every-session.md` (owner's word given): check and take a claim before using a shared
  version number. Repositories read it when their pin moves.

### 4. Decisions page

- Each repository lists its open decisions in a config file (question, options, the agent's lean, where it came from); the owner's
  answers are kept in the Companion's data folder, as test verdicts are, and a kit command lists them and applies an answer.
- **Seed list** (open today): the default keys G, M and P; page sizes (ten days, eight backups a page and the rest); CROWDED 3 on the
  Timeline; the activity strip's 0.6-second threshold; the 30-day window on Make-up; S1 and S5; Size as installed; the deletion
  question above; running the Companion on another machine.

### 5. Game files

**What RimWorld writes, as read on the owner's machine on 19 Nov 2026** (the data folder is
`%USERPROFILE%\AppData\LocalLow\Ludeon Studios\RimWorld by Ludeon Studios`):

| What | Where and how much | What the Companion could show | Value |
| --- | --- | --- | --- |
| Steam's records | `steamapps\appmanifest_294100.acf` (game build ID, last update) and `steamapps\workshop\appworkshop_294100.acf` (every Workshop item's last update, 754 items) | **What changed since I last played**: game build and every mod updated since a chosen day | High, and the same for every Steam game |
| Saves | `Saves`, 46 files, 15 GB | A save shelf: name, size, date, colony, which are autosaves; links into `query-save.py` | High |
| Screenshots | `Screenshots`, 57 files, 263 MB | A gallery, each picture placed on the Timeline on its day | Medium; lovely beside the history |
| Start-up sessions | `StartupImpactSessions` (11) and `StartupImpactData.xml` | A start-up chart over launches (kit's `startup-impact` already reads them) | Medium |
| Disk use | Real Ruins 1.5 GB in 16,231 files; TextureCache 3.5 GB; PhobosPatchedDefs 70 MB | Where the space goes, by folder | Medium; shows sizes only (see the open decision) |
| Crash dumps | Windows' `CrashDumps` folder (one RimWorld dump today) | Crashes placed on the Timeline, linked to `crash-dump.py`'s reading | Medium |
| Creations | `Xenotypes`, `PrepareCarefully`, gravship blueprints, DMSE missile designs, `Empire` squads | A shelf of things the owner made in game | Low to medium, fun |
| Settings files | `Config`: 170 `Mod_*` files, `ModsConfig.xml`, `Prefs.xml`, `KeyPrefs.xml`, `Knowledge.xml`, `LastPlayedVersion.txt` | Mod settings are already read by `mod-settings.py`; the rest | **Low**: `Prefs`, `KeyPrefs` and `Knowledge` are not worth a view |
| Logs | `Player.log`, `Player-prev.log` | Already on the Logs page | Built |

**The design, as proposed:**

- **"Kinds of thing" per game**: logs, saves, screenshots, settings, crash dumps and a data folder, each a place on the game's entry
  in `games.json`. Generic views read any game's places; a game's adapter in the kit adds what only it knows (a RimWorld save's colony).
- **Generic views first**: what changed since I last played (any Steam game, from its two `.acf` files), the save shelf, the
  screenshot gallery on the Timeline, disk use.
- **Add a game from Steam**: Steam's `libraryfolders.vdf` lists the installed games; picking one fills its ID, name, install folder
  and guessed data folders (LocalLow, Documents\My Games, AppData), each guess shown for the owner to confirm.
- **Say plainly what works for each game**: a game with no saves folder set says so, never shows a blank.
- **RimWorld extras**: the start-up chart, crashes on the Timeline, the creations shelf.

**Built in 0.22.0** (kit 1.46.0, `design-record.md`): the Game files page with what changed since you last played, the saves, the
screenshots as a list, and where the space goes; places and the Steam app ID in the games list. **Still to come, in this order:**

| Next | What it needs |
| --- | --- |
| **Screenshot gallery**, each picture placed on the Timeline on its day | **Built**, 0.32.0 (see `design-record.md`): small pictures drawn in the window from bytes the host hands over for listed files only |
| **Add a game from Steam** | **Built**, 0.31.0 (see `design-record.md`) |
| **Better guesses for the data folder** | **Built**, phobos-modkit 1.58.0: Documents where Windows keeps it, names that differ the way games' folders do; both now found |
| **The launch before last** | **Built**, 0.28.0 (phobos-modkit 1.51.0) |
| **RimWorld extras**: the start-up chart over launches, crashes on the Timeline, the creations shelf | The kit's `startup-impact` and `crash-dump` readings as Timeline facts; the creations folders listed |

## Round two of the toolkit's reach (owner's choices by card, 27 Nov 2026)

After the four integration steps (0.104.0 to 0.107.0), the owner asked for more and answered four question cards the same day. In
the order of work; each its own version, installable as it lands.

| # | Item | The owner's choice | Status |
| --- | --- | --- | --- |
| R1 | **The Mod list's sort made safe** (the owner: the sort "leads to faults" such as a game unable to make a map) | "Sort first, then screen" | **Built**, 0.107.2 (kit 1.141.0): a full re-sort keeps your order wherever no rule decides; the owner's RimSort-sorted list re-sorts with none moved |
| R2 | **The Mod list's screen rebuilt, with lessons from RimSort**: inactive mods left, active right, each with its own filter; problem icons on each row; an info panel for the mod in focus; drag, Shift and Ctrl to choose several, double-click to switch on or off, every move with keys | "Hold until Save": moves are kept until **Save** (with a backup and Undo), replacing the 22 Nov choice of saving each change at once | **Built**, 0.108.0 (kit 1.142.0; see `design-record.md`) |
| R3 | **Home: one "Needs you" list, and tabs**: every note merged into one list, one line each with its button and "Everything else is fine"; tabs **Needs you**, **Recent work** (last thing done, latest work, left unfinished, not released, open work) and **Repositories** (checks on GitHub, their code changed, tool kit pins, safe copies, claims). One shared note-row part for every page | "Inbox + 2 tabs" | **Built**, 0.109.0 (see `design-record.md`) |
| R4 | **Search**: Go to anything (`/`) grows into a global search (mods, Defs through Look up, changelog entries, test rows, settings, Guide text, commits, grouped by kind); **Ctrl + F** filters the long list on the page, from one shared filter part (Mod list, Reports, Changes, Tests, Timeline, Guide) | "Both, one key each" | **Built**, 0.110.0 (see `design-record.md`) |
| R5 | **What players say for the game and its DLCs**: Steam's public reviews (how many recommend it, the newest negative ones), keyless, beside the game and each DLC on the Mod list | The owner's ask ("it'll just be reviews instead") | **Built**, 0.111.0 with kit 1.143.0 (see `design-record.md`) |

## Retiring RimSort: the mod manager's step 6 (owner's card, 28 Nov 2026)

With steps 1 to 5 and R1 to R5 built, the owner asked to "finish what has been planned for the Mod List". The step left was 6,
retiring RimSort, agreed on 22 Nov 2026 but never designed. The agent listed what the Companion still leaned on RimSort for; the
owner chose all four, each its own version:

| # | Item | Status |
| --- | --- | --- |
| M6a | **Own data + your rules**: the four community lists RimSort clones fetched by the kit itself; your RimSort rules brought over once | **Built**, 0.112.0 with kit 1.144.0 (see `design-record.md`) |
| M6b | **todds without RimSort**: texture encoding looks for todds installed by itself first (you install it) | **Built**, kit 1.145.0 (and phobos-rimworld's deploy); the Guide and Setup say where it goes, 0.113.0 |
| M6c | **Save and start the game** from the Mod list, as RimSort's Run game | **Built**, 0.113.0 with kit 1.146.0 (see `design-record.md`) |
| M6d | **Workshop updates waiting**: subscribed items Steam says need an update or are stuck, with a button to fetch them again | **Built**, 0.114.0 with kit 1.147.0 (see `design-record.md`) |

RimSort itself goes when the owner says; nothing here removes it.

## Not on the build list yet

| Item | Where it came from | What it needs or waits for |
| --- | --- | --- |
| **Performance**: a page that records the running game and opens on ranked findings and the game's own figures, every finding linked to Mods, the Code map, the Explorer, the Timeline and Memory; links back from those pages next | The owner's ask of 28 Nov 2026, after rimworld-perf's round in phobos-modkit 1.151.0; the page, slice one first, the key in the game and the watch reading the game's counter are the owner's choices by card | **Slices one and two built** (kit 1.152.0 and 1.153.0, Companion 0.118.0 and 0.119.0), not tested on screen: [performance.md](performance.md). the author's activity built 0.120.0 |
| **Joined statements**, the second round of cross-links: one line on a test row, a version, a fault or a mod saying what several pages know about it together, and the full account in the right-hand panel | The owner's ask of 5 Dec 2026, for better information rather than more of it; the line and panel, one fixed ID for each product, saying how sure only when not exact, and all four things are their choices by card | **Designed**: [joined-statements.md](joined-statements.md). Slice 1, which corrects what the pages show today, is **built** (0.145.0); the rest waits for the owner's word |
| **Texts**: a page that puts every text players read beside the code or data that decides it, the ones most likely to be wrong first, and keeps three answers: is it true, is it worth saying, is it plain | The owner's ask of 5 Dec 2026 ("translatable strings are verified for their accuracy, notability, etc."); a page in the Companion, and sessions read texts as they touch them, by card | **Slice 1 built** (0.146.0), not tested on screen: [texts.md](texts.md). Home counting what waits, the same words judged once, and translations wait for the owner's word |
| **Editors**: open any place in your own editor; the window follows the editor; the kit's language server in VS Code and Visual Studio | The owner's ask of 5 Dec 2026; all four parts and the first editors are their choices by card (phobos-modkit `docs/editors.md`) | **Open in your editor and Follow along built** (0.147.0), not tested on screen; the language server and the add-ons are phobos-modkit's (kit 1.182.0). **Ready to install (0.151.0, kit 1.198.0)**: the installer carries pygls and both add-ons, Settings installs one on a press, and the editor features are the Code editors plugin; Visual Studio's add-on has buttons (0.2.0). **Follow along on every page** (0.152.0), in the panel on the right. Left out: a button on each method in a commit's calls (pressing one puts it in the middle of How it connects, which has the button); Visual Studio sent to a line (Microsoft documents no way for a running one); trying Rider, Zed, Sublime Text and Notepad++ on a computer that has them; the file as it stood at an older commit (an editor is handed the file as it is now) |
| **Deleting old autosaves or Real Ruins files** from the Companion | Game-files discussion, 19 Nov 2026 | **The owner's decision.** Until then, sizes only |
| **Running the Companion on another machine, or for someone else** | Limits in `design-record.md`; the owner's word of 20 Nov 2026 that it is to be released for others | **The [release audit](release-audit.md)**: every finding, in the order a stranger would hit them, with the owner's questions |
| **S1: design records joined to code** | [history/cross-links-proposal.md](history/cross-links-proposal.md) | A way to tie a design record's sections to the code that builds them. **The owner's choice** (Decisions page): after the game-files work (saves, screenshots, what changed since you last played) |
| **S5: rules joined to the checks that enforce them** | [history/cross-links-proposal.md](history/cross-links-proposal.md) | A list tying each rule to its check script. **The owner's choice**: after the game-files work, with S1 |
| **Prefs, KeyPrefs and Knowledge views** | Game-files discussion | Low value; build only if the owner asks |
| **Saves backup** (15 GB) | Records backup discussion | Its own decision: where, how often, how many |
| **phobos-rimworld's kit pin** was at 1.30.0, ten versions behind | Noticed 19 Nov 2026 | **Done**: moved to 1.42.0 by another session (19 Nov 2026) |
| **"Decisions waiting for you"** on Home | Owner's idea, 10 Nov 2026 | **Done**: folded into item 4, the Decisions page, with a count on Home |
| **Atlas: stepping through saves**, and links from places to the atlas | `design-record.md`, atlas | Not scheduled |
| **Radio on the Atlas**, as an own plugin: backbone and relays, towns on the radio, radar and air watch, the sky; a few Home notes; saves first, then a live file from the radio framework | The owner's "Agreed! But as a plugin" (9 Dec 2026) and cards of 10 Dec 2026 | **Designed**: [radio-atlas-plugin.md](radio-atlas-plugin.md) |
| **Atlas: the fleet layer**: every vehicle and convoy the player owns drawn on the globe from a save (convoys on the road with their route, aircraft in flight, vehicles left parked or at a depot, sling wrecks), each with what it is doing and what it needs, as D'thorga Framework's in-game Fleet board shows them (camped for the night, driving through the night, halted for a meal, short of food or water) | The owner, 22 Nov 2026, in phobos-rimworld: "Maybe the Fleet window could be part of the World/Atlas view too?"; their card the same day: the Fleet in game now, **the Companion's atlas later**, written up here to build when the Companion is next worked on | A kit save reader for the vehicle world objects (Vehicle Framework's caravans, aerial vehicles, stashed vehicles) and our vehicles' saved state; then one more atlas layer. **Generic first** (the shared rule): "things that move across a world map, with a state and a need" is a layer any game's save can fill; RimWorld fills it first, and a next game needs only its own reader |
| **Save explorer**: any save's contents as a tree, search, one thing in full; then relationship pictures, what each mod has in a save, save against save | The owner's question of 20 Nov 2026; the first slice and "for players from the start" are the owner's choices | **First slice built** (0.122.0, kit 1.155.0; the owner's card of 28 Nov 2026), not tested on screen: [save-explorer.md](save-explorer.md). **Save sizes and what each mod holds built** (0.167.0, kit 1.225.0; all four slices, the owner's choice of 6 Dec 2026; handoff kept in [history](history/handoff-2026-12-06-save-sizes.md)); the other later slices wait |
| **Search, overview first**: one search across everything the Companion reads (Go to anything's sources, Defs as patched, the snapshot, logs and saves), counts by source and mod before any match, and contexts to keep it small | The owner's ask of 21 Nov 2026, after Needle; overview first, in the Companion, every source and switchable contexts are the owner's choices | **Built**, 0.160.0 with phobos-modkit 1.214.0: [search.md](search.md) (see `design-record.md`) |
| **New-mods review**: what changed in a game's mod list since the last look, each new or switched-off mod's health and its tie-ins with ours, as a kit command and an own plugin with a note on Home | The owner's ask of 7 Dec 2026, after the first review by hand; "tool by the Companion session" is their card of 8 Dec | **Built**, 0.161.0 (kit 1.216.0, an own plugin) and 0.162.0 (kit 1.218.0, each mod's Defs read and tie-in hints); the design is phobos-rimworld's `docs/development/mod-review-tool.md`, and the handoff is kept whole in [history](history/handoff-2026-12-08-mod-review.md) |
| **Debugging the running game**: layer 1, look inside a snapshot, is **built** (0.41.0, the Explorer); then a live view through D'thorga Framework, then a debugger | The owner's ask of 20 Nov 2026; the order, the debugger protocol, the off-by-default setting and the test attach are the owner's choices | **Layer 1 built**: [design-record.md](design-record.md), Explorer. Layers 2 and 3: [debugging.md](debugging.md), designed in outline; layer 3 waits for a second probe |
| **Theming, round two**: the rest of the theme ideas from the owner's other programs, OnAir WyrmGrid and Republic Observatory (list below) | The owner's wish of 21 Nov 2026: "eventually" implement "the rest of the theming ideas from my other Svelte, etc. projects like OnAir" | Not designed; waits for the owner's word. [Theming, round two](#theming-round-two) lists what is left |
| **Reading code closer**: code coloured by VS Code's own grammars, with a VS Code theme brought in for the colours; any name pressed to reach its declaration (exact for C#, by name elsewhere); a change shown as lines and picture together, with the calls it took away and added, and a ring finder; jumps between a game's data files and its code | The owner's ask of 24 Nov 2026; the grammar switch with a theme brought in, Roslyn for C#, and all four picture parts are the owner's choices by card | **Steps 1 to 4 on the owner's go** (24 Nov 2026): [code-reading.md](code-reading.md). **Step 1 built**, 0.76.0 (VS Code's grammars and code colours); **step 2 built**, 0.77.0 (code colours from VS Code); **step 3 built**, 0.78.0 (lines and pictures lit together); **step 4 built**, 0.79.0 (names to follow in C#, on kit 1.111.0); **step 5 built**, 0.81.0 (names by name in Lua, Python and XML, on kit 1.115.0); **step 6 built**, 0.82.0 (calls gone and added, and the ring finder, on kit 1.116.0); **step 7 built**, 0.83.0 (jumps between data files and code, on kit 1.117.0, after the count of false matches); see `design-record.md`. Every step is built; none is tested on screen |
| **Plugins**: installable plugins of data and tools, signing, plugins' own pages, then opening them to everyone | The owner's ask of 3 Dec 2026, after OnAir WyrmGrid's plugins; what they may hold, the four groups that leave the plain Companion and "only us, then everyone" are the owner's answers by card | **All five slices built** (0.133.0, the four groups with a switch each; 0.134.0, plugins installed from a file; 0.135.0, their own pages in a locked frame; 0.136.0, open to everyone, with a public list; 0.137.0, RimWorld's own tools apart from the installer), not tested on screen. The owner's plugin key is still to be made. [plugins.md](plugins.md) |
| **Plugins can do more**: change things with a yes, join the Companion's pages, work by themselves with settings, and be made without code | The owner's ask of 4 Dec 2026, after their older projects; all four are their answer by card | **All three slices built** (0.139.0, jobs that wait for a yes; 0.140.0, Home, the Atlas, settings and working by itself; 0.141.0, plugins without code), and then an AI service asked through the Companion (0.142.0), not tested on screen. The owner's art and sound plugin: **its slices 1 to 3 are built** (0.143.0), not tested on screen; night runs on the graphics card and help with the words wait for their go ([art-and-sound.md](art-and-sound.md)). [plugin-abilities.md](plugin-abilities.md) |
| **Going online**: releases and an updater, data feeds, a nightly watch of other authors' public source, report links and gate lights, an off-site copy in a bucket, and a signed installer (list below) | The owner's question of 23 Nov 2026 ("Are there any (further) online capabilities we can/should add to Companion?"), and their answers by card the same day: all four GitHub-side additions, both off-site routes, SignPath Foundation | **O2 to O4 designed** in [online.md](online.md), and four slices built (0.61.0 to 0.65.0: gate lights and the switches, the nightly watch, known problems, report links); O1, O5 and O6 wait for the owner's word. [Going online](#going-online) lists them |
| **The Companion's own speed, round three**: a setting to keep the pages you left in memory (0, 1, 3 or 5), each page's opening measured, more answers kept, the tool kit staying running, a quicker start | The owner's request of 22 Dec 2026 | **Under way**: the page rules (0.207.0), each page's opening timed (0.208.0) and pages kept in memory (0.210.0) are built, the rest is designed. phobos-rimworld's `docs/development/companion-speed.md` and its `config/designs/sp.json` |

## Going online

**The owner's question (23 Nov 2026):** whether the Companion should gain online capabilities that use GitHub's own servers, an
S3 provider or something else, paid or not. **Where it stood that day:** Companion 0.59.0 makes no network calls itself (the kit
reads Steam's public pages when a report asks), no release is published, and safe copies go to a plain folder, a private local
folder or a private git repository. **The owner's answers, by card:** every GitHub-side addition below (O1 to O4), **both** off-site
routes (O5), and SignPath Foundation for signing (O6). The order, the shapes and the cautions are the agent's, for the owner to
revise.

**One rule for all of it (agent's proposal, to confirm when the first is designed):** every online feature is off until switched
on or pressed, names what it contacts before it does, keeps its last answer so the page works offline, and sends nothing about the
person. The release audit's privacy line (C3, "makes no network calls") becomes a short list of the calls it can make. Nothing
here may become something the Companion needs in order to work (the owner's rule: owned, not leased).

| # | Addition | What it would give | Uses, and what it costs | What it needs first |
| --- | --- | --- | --- | --- |
| O1 | **Releases, built on GitHub, with an updater** | A person downloads a setup file from GitHub Releases, and About says when a newer version exists and fetches it. The build on GitHub's own Windows machine is also the clean-PC check | GitHub Releases and Actions; free for a public repository. Releases have no bandwidth limit and take files up to 2 GiB (GitHub's documentation, read 23 Nov 2026) | **Built in 0.85.0**: [releases.md](releases.md) (drafts the owner publishes, an auto-updater installing on close, the key a GitHub secret with the owner's copy, Windows first); the owner's key setup done the same day, 0.85.1 the first release built |
| O2 | **Data feeds** | The Companion improves without a new installer: sort rules of our own, known problems (a mod pulled from the Workshop, known clashes), Guide entries, themes | Plain data files in a public repository; free | The "what others bring is data, checked by the host" rule covers the shape. A format version, a check on each file, the last copy kept. The Guide's entries from outside (release audit B4's rest) are the same work |
| O3 | **Upstream watch at night** | Home warns when the public source of a mod we patch changed a method we patch, before its Workshop update arrives | A scheduled GitHub Actions run; free for a public repository | A kit command that reads public source only (no game files may be in a run), and a result file the Companion reads. **A limit to say on the page:** public source can differ from the Workshop build, so it is an early warning, and the check on the person's PC stays the real one. Generic first: a list of repositories and method names per game repository |
| O4 | **Report links and gate lights** | A drafted fault report opens GitHub's new-issue form already filled in, for the person to send themselves; Home shows whether each repository's last push passed its checks | GitHub's issue form address and its public API, with no login held | Report links also answer the release audit's C5 (a note turned into a report the person sends, shown whole first). The public API allows a small number of keyless requests an hour: read on a press or rarely, and keep the answer |
| O5 | **An off-site copy of what cannot be made again** (the owner chose both routes) | Saves, trainings, models and art masters outlive a fire, a theft or a dead power supply: by the kit's rule they go only to a private local folder, so on 23 Nov 2026 none of them left the house | **(a)** Synology's Hyper Backup from the NAS to a bucket, set up by the owner, no code of ours; covers only what is on the NAS. **(b)** A bucket as a new safe-copies destination in phobos-modkit, encrypted on the PC before upload, shown on the Companion's safe-copies panel. Paid: Backblaze B2 was US$6.95 per TB a month and Cloudflare R2 US$0.015 per GB a month, each with 10 GB free (their pricing pages, read 23 Nov 2026), so about US$1 a month for 100 GB | **(b) needs the owner's word on a shared rule**: `rules/safe-copies.md` keeps game-derived and personal files in a private local folder, and an encrypted bucket would be an exception, in the owner's wording. It also needs rclone (MIT) installed by the owner, run as a process, or a small S3 client of our own in the kit: undecided. The bucket is a second copy only: if payment stops, nothing stops working. **The encryption key must also be kept somewhere outside the house** |
| O6 | **A signed installer** (the owner's choice: SignPath Foundation) | Windows SmartScreen stops warning of an unrecognised program | SignPath Foundation signs open-source projects free of charge | O1's automated build (a condition of theirs), multi-factor login, a code signing policy page naming them, and the owner's application; the publisher shown is SignPath Foundation (their terms, read 23 Nov 2026). Azure's paid signing was set aside: a Microsoft answer of March 2026 says sign-up by individuals is paused |

**Set aside (agent's recommendation, 23 Nov 2026; the owner has not ruled on these):** a server of our own or any usage reporting
(something to keep alive, and against "nothing is sent anywhere"); an AI service inside the Companion (leased, not owned); a
bucket for public downloads (GitHub Releases already gives that free).

**O2 to O4 are designed together** in [online.md](online.md) (the owner's go-ahead and four answers of 23 Nov 2026), with what
they share and the build order.

**Suggested order (agent's lean):** O5(a) at once, being the owner's own step; then O1 with O6, which a first public release
needs; then O4, O2 and O3; O5(b) when the owner has worded the rule.

## Theming, round two

**The owner's wish (21 Nov 2026):** to bring in, eventually, the rest of the theming ideas from their other programs. Companion 0.33.0
took OnAir WyrmGrid's data-only themes (ADR-0009: choosing, bringing in, saving, removing, the maker, Phobos D'thorga and High
contrast), and 0.41.1 added the first colour the host derives from a theme (changed code's tints). **What is left**, read from each
program's own records on 21 Nov 2026 (agent's reading, to confirm with the owner when this is designed):

| # | Idea | From | What it would give |
| --- | --- | --- | --- |
| T1 | **A light theme** for a bright room (OnAir's Daylight) | OnAir WyrmGrid, its fourth built-in | A choice beside the dark ones; dark stays the default (the owner's preference) |
| T2 | **Where each theme came from**: built in, or brought in, and when it was brought in and last changed | OnAir WyrmGrid (`provenance`: bundled or local import, imported and updated times) | Knowing which themes are yours and how old they are |
| T3 | **Revisions kept, never overwritten**: bringing a theme in and using it are separate steps; the chosen one is pinned by its id, version and a hash of its contents; a broken chosen one falls back without the failed file being deleted | Republic Observatory, ADR-0015 | No theme lost to a bad edit, and evidence kept of what failed |
| T4 | **Remedies, not just ratios**: the maker says how to fix a failing pair (lighter or darker, and by about how much) | Republic Observatory, ADR-0015 | A theme author fixes a problem without guessing |
| T5 | **A contrast audit of every page** in every built-in theme and a generated "boundary" theme (one at the edge of every rule), in the browser check | Republic Observatory, ADR-0015 | Catches a component that draws a colour the theme checks never saw, as removed code's background was until 0.41.1 |
| T6 | **More colours the host derives and checks**, such as a tinted guidance surface for help and tutorial panels (a little of the success role over a surface, with ordinary and muted words checked on it) | Republic Observatory, accessibility guidance | The Guide's panels and tips stand out as help, readably, in every theme |
| T7 | **The atlas's colours from the theme**: places, labels and their halos as theme roles | OnAir WyrmGrid (`map_label`, `map_halo` and the like) | The globe matches the chosen theme instead of fixed ramps |
| T8 | **Text size, 100 to 200%**, as a setting beside the theme: **built** (0.168.0; `design-record.md`, the colour round) | Republic Observatory, ADR-0025 | Larger words for tired eyes, without a theme of their own |

**Not on this list**, as in both programs: fonts, pictures, layouts or any CSS in a theme, which stay refused. Community language
packs (OnAir's ADR-0010) are the same idea for words, and belong with translation, not theming.
