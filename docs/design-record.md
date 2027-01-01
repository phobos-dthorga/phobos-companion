# D'thorga Companion: design record (9 Nov 2026)

**Status (28 Dec 2026): a decision log, through 0.248.0.** Each section is one piece of work: what the owner asked, what they
chose, what the agent chose for them to revise, and the risk where one was graded. **How each piece works is in
[architecture.md](architecture.md)** ("How each part works"); what each version delivered is in the [changelog](../CHANGELOG.md);
how to use it is the Guide (F1 in the program). Planning documents of finished work are in [history/](history/README.md).

- **Only the owner's word makes a thing tested or passed.** The owner approved the mock-up on 9 Nov 2026 ("I like the
  purple vibe") and has used the window since 0.66.0; a section says where the owner has seen something work.
- **Open choices are on the Decisions page** (`config/decisions.json`); an agent choice below stands until the owner revises it.
- The research behind the program, with sources, is phobos-rimworld's
  [research record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/tools-desktop-research.md).
- The AI pieces (0.70.0 to 0.75.0) are recorded in [ai.md](ai.md), going online in [online.md](online.md), publishing in
  [publishing.md](publishing.md), reading code closer in [code-reading.md](code-reading.md) and plugins in
  [plugins.md](plugins.md) and [plugin-abilities.md](plugin-abilities.md); a section here points to them.

## Read this first

**D'thorga Companion is one desktop program for every game the owner mods.** It asks what you want to know and answers on
screen. Agent sessions keep the command line. Both run the same tools, so both get the same answers.

**Owner's decisions (9 Nov 2026):**

1. A program over every use of the tools, now and in the future, for humans and dragons first.
2. Primarily Rust, with SQLite if a database is needed.
3. Republic Observatory's layout and feel, with a House D'thorga identity.
4. A new sibling repository; phobos-modkit stays the engine.
5. One program for every game, so moving between games does not lose the thread.
6. The name: D'thorga Companion, plain so players can find it.
7. The order: this record and a mock-up, the two kit changes, this repository; then the home page, the report viewer, saves
   and logs, and the planet globe.

**Agent choices, for the owner to revise:** Tauri 2 with Svelte 5 over a Rust host; the Python tools run as processes; the
colours below; the first version only reads (history since the Mods page of 18 Nov 2026: the program now writes to games, mod
lists and the Workshop on the owner's press).

## What each behaviour does to the person

The first behaviours, as designed on 9 to 17 Nov 2026. Each later section answers the same questions for itself.

| Behaviour | What it lets them do | What it stops them doing | How it changes the way they work |
| --- | --- | --- | --- |
| The window (built) | See that the program and the tools are working, or be told plainly what is wrong and what to do | Nothing | Nothing yet: it is the frame everything else goes in |
| "Where was I?" home page (built) | Come back to a game after months and see when they last worked on it, what they did, what was left uncommitted, what isn't released and what's still open | Nothing; it only reads | Changing games stops costing the thread |
| Report viewer (step 5) | Read any tool's report, chosen from a list, with no typing | Run anything the manifest marks as writing, running or owner-only | Long quoted commands are no longer needed |
| Newest save and log (step 6) | See them appear by themselves as they play | Nothing | The page stays current without asking |
| Tests page (built 17 Nov 2026) | See which in-game tests the game has seen working, and pass or fail each with one press, in the moment | Mistake a note for a pass: only their own verdict passes a row | Passes seen in play reach the test list instead of being forgotten |
| Installer (built 17 Nov 2026) | Open the program from the Start menu or the desktop, like any other | Nothing | No more hunting for the exe in a build folder |
| Atlas (step 7, built 10 Nov 2026) | See the whole world as the game draws it, in six views with pollution over any of them, find any place and read any tile | Nothing; it only reads | "Why is that place polluted?" and "where should we settle?" become a glance |

## How it is built

**Moved to [architecture.md](architecture.md)** (23 Nov 2026, the owner's docs rewrite, step 4): the layers from the window to
the kit, the folder map, a page traced from press to file, where every piece of state lives, the security gates, the tests, how
to add a page, and (step 7, 24 Nov 2026) how each part works. The rules it follows are in [`AGENTS.md`](../AGENTS.md).

## The window

Five bands, from Republic Observatory's `docs/dashboard-and-interface.md` (the command bar became the page list down the left in
0.66.0, below):

| Band | Holds |
| --- | --- |
| Command bar | The crest and name, the pages |
| Observation bar | What you are looking at, and whether anything can change |
| Navigator | Your games |
| Canvas | The answer first, then the detail |
| Inspector | Where it came from, what the colours mean (one line that opens, since 0.257.0) and how the tools are |

**For unreliable fine motor control:** controls are at least 44 px, nothing needs a drag, nothing appears only on hover, and
every control is reachable from the keyboard. **For reading:** the answer comes first, body text is 16 px and the floor is
12 px, and text scales with the operating system.

**When something fails, say four things in order:** what happened, what stayed safe, what to do, then the technical detail
folded away (Observatory's `docs/accessibility-guidance-and-notifications.md`).

**Fonts are the system's** (Georgia for headings, Segoe UI for text), as Observatory's are, so nothing is downloaded or
bundled.

## The House D'thorga theme (agent's proposal, owner to judge)

The owner's Dragonself is the palette, in `themes/house-dthorga.json`:

| Role | Colour | From | Means |
| --- | --- | --- | --- |
| `accent` | Amber `#F2A93B` | The eyes | The brand, focus, what needs attention |
| `comparison` | Purple `#B79CFF` | The crest | Worked out from what was read |
| `observed` | Teal `#4FD1C5` | The tail | Read from a file or a save |
| `risk` | Red `#FF8A7A` | The body | Something went wrong |
| `success` | Green `#8BD17C` | The crest's streaks | It worked |
| `canvas` | Deep aubergine `#150A1F` (near-black `#0E0B10` until 0.183.0) | | The ground |

A test holds every colour to Observatory's contrast rules: 4.5:1 for text, 1.5:1 for dividers. **Colour never carries a
meaning alone.**

## "Where was I?" (built 9 Nov 2026)

**Each game is a list of repositories** in `.local/games.json`, never committed because it holds paths; nothing about any game is
built in. **Git is read without changing anything** (`--no-optional-locks`, `core.fsmonitor=false`), because background watchers
leaked daemons on the owner's PC in November 2026.

**Agent choices, owner to revise:** a JSON file and not SQLite (the list is short, written by hand or by an agent, and backed up
with the repository); teal for a date read and purple for "how long ago"; Reports and Copy as command left out of the mock-up
until the report viewer gave them something to do.

## The report viewer, first stage (built 9 Nov 2026)

**The Reports page lists every report the kit marks `reads`, gives a plain question and needs nothing typed** (19 for RimWorld when
built). The questions live with the tools, in each adapter's manifest, so the program still names no game. **The host decides**:
it reads the manifest again at the press and builds the arguments itself.

| Behaviour | What it lets them do | What it stops them doing | How it changes the way they work |
| --- | --- | --- | --- |
| Reports by question | Ask 19 questions of their game with a click | Run anything that writes, goes online or needs typing | No more long quoted commands for these |
| Sorting and Show more | Reorder a table and see all of it | Nothing | "Raise --top" and scanning for the biggest number are gone |
| Copy as command | Hand a session exactly what they're looking at | Nothing | Sessions and the program stay in step |

**Agent choice:** columns take the width their words need and the table scrolls sideways, after a real pawn list showed words
broken mid-letter.

## Charts (built 10 Nov 2026)

**Owner's request (10 Nov 2026): "pretty graphs and the like", learning from our other repositories.** Republic Observatory and
OnAir WyrmGrid both draw with Apache ECharts 6.1.0 behind one component fed a small declarative spec (Observatory's ADR-0003,
WyrmGrid's ADR-0004); the Companion does the same. **The tools decide what to draw; the window decides how.**

**What we changed from the sibling programs** (agent choices, owner to revise):

| Theirs | Ours | Why |
| --- | --- | --- |
| Tooltips on hover only (WyrmGrid has no other path) | Each bar's value written at its end, and **Show the numbers** for a sortable table | Nothing may need hover or a steady hand |
| Legend and line labels drawn by ECharts | A key in the page's own text under the chart, dashed swatches for lines | ECharts measured our font wrongly and the labels overlapped; page text is read aloud too |
| Axis text at 10 px | 13 px | The window's floor is 12 px |
| WyrmGrid ignores reduced motion | Motion stops when Windows asks for less | Observatory's rule, adopted |
| Canvas, loaded with the page | SVG, loaded only when a report has a chart; a failed load shows the numbers instead | Crisp at any display scale; a report without charts costs nothing |

**Does ECharts earn its place?** (the five tests in AGENTS.md): a real need now (four charts in the mood report); less upkeep than
our own, since two sibling programs already maintain the same code; one place to replace it from (`echartsCore.ts`); tests on the
option builder and in the browser; and when it fails the table shows.

| Behaviour | What it lets them do | What it stops them doing | How it changes the way they work |
| --- | --- | --- | --- |
| Charts | See the shape of an answer at a glance: who is lowest, what costs most | Nothing | Long tables stop being the first thing to read |
| Show the numbers | Read and sort every figure behind a chart | Nothing | A chart never hides a number |

## Colony mood (built 10 Nov 2026)

**Owner's request (10 Nov 2026), from a play session showing "Extreme break risk x29":** "That might be actually worthwhile
integrating into our Companion, to see where you are lacking mood-wise." They handle mood mostly "with extreme amounts of drugs and
their addictions". The proposal came as a handoff from a phobos-rimworld session
([history/handoff-2026-11-10-mood-report.md](history/handoff-2026-11-10-mood-report.md)).

**Gotcha: a save holds only half of a colonist's mood.** The game saves remembered events (a death, a meal off the floor, a party)
and works out situational thoughts (bedrooms, pain, cold, beliefs, a drug's high) while it runs. So the report counts remembered
events exactly, by the game's own rules, and gives the rest as one figure: mood minus the remembered events. The tool is the kit's
`rimworld-save mood` (1.5.0), which needs no mod running. **Found while building, and fixed:** the game leaves a need's level out
of the save when it is 0; read as unknown, five colonists at 0% mood showed as fine.

| Behaviour | What it lets them do | What it stops them doing | How it changes the way they play |
| --- | --- | --- | --- |
| Colony mood | See in one place which few problems cost the colony the most mood, instead of opening forty Needs tabs | Nothing: it only reads | Fixing the top two or three causes before reaching for drugs (the owner's own words prompted it) |

**The owner's answers (10 Nov 2026), all yes, built the same day:**

- **The snapshot route.** D'thorga Framework 0.64.0 writes the colony mood file at each save (phobos-rimworld's
  [design record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/mood-snapshot.md)); kit 1.6.0
  reads it when its tick count and world seed match the save, so every thought is named as the game counted it. Without a
  matching file the report works from the save and says so.
- **Suggested fixes, labelled as advice.** "Where to start" comes first: the costliest causes the player can act on, each with a
  suggestion. The suggestions are agent-authored, held for the owner's review, in the kit's `mood-advice.json`; a cause only time
  removes stays out of "Where to start".
- **Colonists, slaves and prisoners** together, each labelled; the tool's `--who` narrows it, for the window once reports take
  inputs.

**Agent choice:** a need counts as running low under 30%.

## The atlas (built 10 Nov 2026)

**The owner chose a hex globe drawn with three.js over MapLibre (10 Nov 2026)**, once the owner's world turned out to have
590,492 tiles: MapLibre could only have drawn the land as a flat picture, soft up close and missing at the poles. WyrmGrid
uses three.js too. **The owner asked for every layer in the first version**: biomes, settlements and tile details; pollution;
climate and terrain views; roads and rivers.

**The planet sits as the game's does.** The game builds its world from the same icosahedron our kit rebuilds and never rotates
it (read from the 1.7 code, 10 Nov 2026), so no in-game reading was needed. Reading the game's code also found that the kit kept
each tile's neighbours in its own order, not the game's; kit 1.7.0 fixes it, and the owner's 17,900 river pieces join into 233
river systems.

**Agent choices, owner to revise:** the ramps and their stops; line colours (river blue, road tan); the purple glow from the theme's
comparison colour; amber for the picked tile; the label thresholds; the biome colours (`atlas-palette.json`).

## The atlas as the game draws it (asked 30 Nov 2026)

**The owner asked (30 Nov 2026): "What can be done to make the Companion's Atlas look more like Rimworld's own global map
view?"** The game's world drawing was read from the 1.7 code (`WorldDrawLayer_Terrain`, `_Hills`, `_Paths`, `_Rivers`,
`_Roads`, `_Glow`, `_Clouds`, `WorldMaterials`, `ExpandableWorldObjectsUtility`, `WorldFeatures`, `GenCelestial`) and set beside
the globe's code. What the game does that the atlas did not:

| Part | The game (1.7 code) | The atlas before |
| --- | --- | --- |
| Ground | A painted texture per biome (`BiomeDef.texture`), with one large-scale texture (`World/WorldMacro`) over all of it; ice biomes (no roads, no rivers) and water have their own materials | A flat colour per tile |
| Tile edges | None; only the tile under the mouse and the picked one are marked | Dark hex edges |
| Sea | Its own material, given each corner's elevation (0 where land meets sea), so depth and coasts come out of the drawing | Flat navy |
| Hills | One sprite per hilly tile: 2 x 2 sprites per grade, random pick and turn, 0.9 to 1.1 tiles across, nudged off centre (small hills up to 0.37 of a tile, large 0.2, mountains 0.08), seeded by the world seed | Only as the terrain view's colours |
| Rivers | Soft-edged ribbons from the tile's centre to the middle of each edge it crosses, bent by Perlin noise, slate blue (73, 82, 100) over a wider border pass, pointed where they start | Straight lines centre to centre |
| Roads | The same ribbons, one pass per `RoadWorldLayerDef` in order, each with its colour, each road Def giving its width per pass and how much it bends | One tan line |
| Places | Far out, a screen-sized icon per kind (a settlement shows its faction's icon) tinted by the faction's colour, 30 px times the Def's size | A dot coloured by standing |
| Region names | Text lying on the surface, white at 30 %, each faded in only at a height that suits its size | Flat labels with halos |
| Light | Sunlight from the save's date and hour while the world view's day and night setting is on (on by default); stars turned with the sun; a pale glow. Clouds only when the world is the background | A fixed light, a purple glow |

**A finding:** the game's coordinates are Unity's (left-handed); three.js is right-handed. The atlas drew the game's tile
positions as they are, so **its planet was the mirror image of the game's**: seen from outside with north up, east lay to the
left. Longitude and latitude in words were always right. The fix flips the drawing, never the data.

**The owner's choices by card (30 Nov 2026).** Which parts to build (several could be chosen):

| Option | Chosen |
| --- | --- |
| **1. Quick wins** (the agent's lean): no hex edges at a distance, sea depth from elevation, stars, a pale glow, sunlight from the save with a day and night button, region names fading with zoom, a hover mark | **Yes** |
| **2. Rivers and roads**: ribbons through edge midpoints with noise and soft edges, styled from the game's and mods' Defs | **Yes** |
| **3. Places as icons**: an icon per kind tinted by faction colour, with a thin ring keeping how they stand with you | **Yes** |
| **4. Textures and hills**: biome textures and hill sprites | **Yes** |

Where the textures and hill sprites come from:

| Option | Chosen |
| --- | --- |
| **The game's own, read locally** (the agent's lean): the person's installed game's textures, read when the atlas loads through UnityPy (MIT, which the owner installs), kept in the tools' cache, never committed or shipped; modded biomes' PNGs read as they are; textures made from noise when none can be read | **Chosen** |
| Our own, made by code: noise-made textures per biome in the shader; no game files, no new library, never exactly the game's look | |
| Paid generated art: our own painted textures and hill sprites; modded biomes fall back to noise-made textures | |
| Not yet: leave textures and hills for later | |

**Agent choices, owner to revise:** the game's look is the biome view's; the measure views (climate, elevation, rainfall,
swampiness) keep their ramps and take only the light, stars, glow and sea; hex edges start off; the river border colour (the
game's `RiversBorder` material is not in the Defs); region names at 70 % white rather than the game's 30 %, so they pass the
contrast rule; the standing ring round each icon. **This sits beside `later.md` T7** (the atlas's colours from the theme): the
game's look now, with T7 still open for the marks drawn over it.

**Built (0.127.0, tool kit 1.161.0):** parts 1 and 2 whole; part 3 as marks in the faction's colour
inside a standing ring, until the game's icons can be read; the mirror fixed. **Part 4, and the icons' pictures, wait for
UnityPy**, which the owner installs: the kit then reads the textures the globe block names from the person's own install, into
the tools' cache. Further agent choices: places' marks half size with the whole planet in view (hundreds crowd together there),
full size once tiles are a few pixels across; the noise is our own, so rivers wander as the game's do but never along the same
wiggles; the hills' placement is our own generator seeded by the world seed.

**Part 4 built (0.128.0, tool kit 1.162.0).** The owner's install runs on Waylith, not Unity: the base
game's and DLCs' pictures are in `Assets.zip` files beside the game, many as BC7 textures with their blocks reordered (`.split`),
so UnityPy was not needed after all; the kit puts them back into ordinary DDS files (phobos-modkit `docs/rimworld-save.md`,
Atlas). All 44 pictures the owner's world names were found. Further agent choices: a biome texture repeats every 6 tiles and
the large-scale texture every 60, laid on from three sides so it has no seams; the large-scale texture darkens and lightens
the land by 55 %; seas keep their depth shading rather than the ocean texture; pictures, hills and icons belong to the Biome
view; every picture is resampled to 256 pixels to share one texture array; an icon is drawn 2.6 times its dot's radius.

**What a next game needs** (the shared rule): the window draws "a texture per category, a sprite per tile by a category, ribbon
styles per kind of line, an icon and colour per place, a sun direction" from the globe block; a next game's kit reader fills
those fields from its own data, and the window needs nothing new.

## The Tests page (built 17 Nov 2026)

**The owner asked for it (17 Nov 2026):** passes they saw in play rarely reached the test list, and the checklist should live
here rather than in the game ("Companion only", over an in-game window or both). **The owner's rules:** a note from the game is
evidence, never a pass ("seen working, awaiting your word"), and the owner has the final say on every row.

**The one write.** Recording a verdict was the first thing this program wrote, and only in its own data folder. **Agent choice,
owner to revise:** no extra "are you sure?" step, since it costs a precise second press and changes nothing outside this program;
Take it back undoes it.

## The installer (built 17 Nov 2026)

The owner had trouble finding the program each time and asked for an NSIS setup (17 Nov 2026).

| Choice | What it is | Who chose |
| --- | --- | --- |
| NSIS | Tauri's own Windows installer: Start menu and desktop shortcuts, an uninstaller, updates over the top | Owner |
| For the current user | Installs under the user's local application data, no administrator prompt | Agent |
| Curly apostrophe in `productName` | Tauri's NSIS script broke on the straight one (`IsShortcutTarget`, 17 Nov 2026). The window title keeps the straight one | Agent |
| Not in the gate | The gate still builds with `--no-bundle`; the installer is built on request | Agent |

The data folder is named by the identifier, which is unchanged, so test verdicts carry over. A clean PC came later (0.36.0, below).

## The Mods page (built 18 Nov 2026)

**The owner asked for it (18 Nov 2026):** a part "dedicated to the updating, reversing changes, making backups, etc. all with regard
to our mods", starting with seeing the changelogs "track and update to what I'm either benefitting from or losing as certain changes
are made". The design behind it is phobos-rimworld's
[mod installs record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/mod-installs.md); the tool is
phobos-modkit 1.20.0's `installs`.

| Question | Answer |
| --- | --- |
| What does it let the owner do? | See, mod by mod, what installing from the repository or going back to any backup would give or take away, by changelog entry, with save notes first; then make that move with one confirmed press |
| What does it stop them doing? | Going back or installing while the game runs; making a move without being asked first; losing the install a move replaces |
| How does it change the way they work? | Updating no longer needs a session to run deploy; a bad update can be undone from here without knowing where backups live |

**Round two (built 18 Nov 2026, 0.11.0).** The owner asked, after seeing the page, for a way to compile as needed, a refresh
after it, before and after shown ahead of a compile, and to know whether textures need encoding before a launch ("it's always a wild
guess currently"). **Owner's picks:** check and fix textures (Workshop mods included); Build plus Install everything that changed; all
four before-and-after extras (files, settings, test rows, side by side); a Before you play strip.

**The second write, and the first outside this program's folder.** **Agent choices, owner to revise:** a confirmation step for
every move (unlike verdicts, these change the game's files); Build asks nothing and runs while the game runs, since it writes only
inside the repository; the backup button stays live while the game runs, since it only reads; lists show eight entries before Show
all.

## Who it is for, and what follows from that (owner, 19 Nov 2026)

**"A multi-game, multi-framework, viewer to primarily help me but maybe also others."** From this version on, every design,
change and removal starts from that sentence (the rule is in `AGENTS.md`):

| It means | So |
| --- | --- |
| Every game the owner mods, and every modding framework under them | A page reads what any repository has (a changelog, git, a file it opts in with). A game's own knowledge comes through the kit's manifest and adapters, never from the window or the host |
| Mainly the owner | Their questions lead: where was I, what changed, is it installed, is it ready to play |
| Maybe others | Nothing personal is built in; words say "your mods", not one game's terms; and what stands between this and another person is written down |

**Where each page stood (19 Nov 2026):**

| Page | Any game then? | What a game needs |
| --- | --- | --- |
| Home ("where was I?") | Yes | A repository on the list |
| Changes and the code viewer | Yes | A `CHANGELOG.md` in the repository |
| Tests | Yes, where a repository keeps a test list | `config/test-evidence.json` |
| Mods (install, back up, go back) | Where the kit has an install adapter: RimWorld today | `config/installs.json`, and `games/<game>/installs.py` in the kit |
| Mods (textures) | RimWorld only | A kit command with the `textures` surface; most games have no such step |
| Reports, Atlas | RimWorld only | Kit commands for that game's saves and logs |
| Mods (0.26.2), Atlas, Logs, Memory, Game files, for a set of tools (0.24.0) | Never: a set of tools has none of what they read | Nothing: the page says so in words; Mods points to About |

**What stands between this and another person** is the [release audit](release-audit.md) (20 Nov 2026, after the owner's word
that the Companion is to be released for others).

## Progress (built 19 Nov 2026)

**The owner asked for "progress bars along with some associated status updates, wherever the two would be appropriate".**

| Question | Answer |
| --- | --- |
| What does it let the person do? | See that work is going on, what it is doing right now, and how far along it is where that can be counted |
| What does it stop them doing? | Guessing whether the program has hung, and pressing a button twice |
| How does it change the way they work? | A build or an install can be left to run and glanced at |

**Agent choices:** a step being worked on counts as not yet done, so step 3 of 23 shows two done; where a tool says nothing, the
bar moves under the page's own words.

## The Changes page and the code viewer (built 19 Nov 2026)

**The owner asked for "a code-viewer that helps show off all the new and shiny code associated with any particular CHANGELOG
item", with "a decent syntax highlighter", for the Mods page "and for any future modding I do as well".**

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read what changed in any game's mods, and open the code behind any entry: which files, which lines, coloured by language |
| What does it stop them doing? | Mistaking a whole commit for one entry's work: when a commit wrote several entries, the viewer says so and names them |
| How does it change the way they work? | A changelog becomes a way in to the code, without a terminal or a git client |

**What it means for how changes are written** (the owner asked to be told): nothing new is written in a changelog. The view is
as sharp as the commit is small, so one commit that wrote eight entries shows the same 21 files for each of them. Of three choices
(leave commits as they are; commit separate changes separately where they are separate anyway; one commit for every entry), **the
owner chose the second (19 Nov 2026)**. It is a rule for every repository now, in phobos-modkit's `rules/every-session.md`.

## Tidying, and telling a rebuild from a change (built 19 Nov 2026, 0.13.0)

The owner, on 0.12.0: "I absolutely love how the code is tracked to every particular item", asked for the busiest areas tidied, and
saw "changes in DLLs, across the board, where there might not be any".

| Found | Done |
| --- | --- |
| A button under every entry, all opening the same commit | One button per run of entries one commit wrote |
| Bold marks inside an entry shown as asterisks | Shown as bold and code, never as markup |
| Unchanged code read as changed | .NET stamped the git commit into every assembly; phobos-rimworld turned it off, and the kit tells "only rebuilt" from "files differ" |
| A tall, empty Installed now column | Columns sit at the top; the after column is wider |

## The Timeline page and the Settings page (built 19 Nov 2026, 0.14.0)

**The owner asked for "a timeline (with suitable graph(ic)s) that records/shows how updates were applied, changed, removed, etc.
over time with a suitably recorded history and its facts", because "I like coming back and reading the CHANGELOGs from a particular
update-in-moment but I can't because it is now lost to time"**, and, once the history log needed a home, "a central settings page
where everything or at least, most, of these sorts of things are managed".

| Question | Timeline | Settings |
| --- | --- | --- |
| What does it let the person do? | See what happened to every mod over time at a glance, read any day's facts, and read any changelog exactly as it stood then | See every path the tools read and where each value comes from, and change one for every repository at once |
| What does it stop them doing? | Losing a version's words once a later version rewords or removes them; mistaking today's changelog for what was installed then | Hunting through repositories' ignored files and environment variables to learn why a tool looks where it does |
| How does it change the way they work? | A changelog becomes a history to walk back through, not only today's page | Settings that hold everywhere live in one place, the Companion's own folder |

**Owner's choices (19 Nov 2026):** both views (the lanes and the day-by-day list); the history log in this program's own folder,
with a central settings page to change it; installs recorded from now on, not recovered from backups; the first-class citizens
written up as a design to edit (phobos-modkit's `docs/first-class.md`: Change, Version, Product, Install and Event; nothing there
is a rule until the owner says so). Read it as it stood gained Show the code in 0.15.0, after the owner found it missing, and
mods moved together became one row in 0.15.1, at their request.

**Agent choices:** the marks and their order of strength, ten days at a time, quiet days left out of the overview, and paths only
on the Settings page for now.

## How code connects (built 19 Nov 2026, 0.17.0)

**The owner asked for "flow-charts and the such which show relationships between functions, classes, etc. of the code I'm viewing,
wherever it might be. Such as when I'm viewing a code-slice that I was sent towards from a CHANGELOG"**, pointing at the style of
their Relationships and Factions screens: one thing in the middle, its connections grouped around it by kind, filters with counts,
and a press to put anything in the middle.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See how any piece of code fits in (what calls it, what it calls, what it belongs to, builds on, overrides, patches and uses) and walk from one piece to the next, from a changelog entry or a search |
| What does it stop them doing? | Reading a change as if it stood alone: what a changed method affects, and what affects it, is on screen |
| How does it change the way they work? | A changelog entry leads to its code and from there to the code around it, in any game, without an editor or a terminal |

**Owner's choices (19 Nov 2026):** exact C# from built code; C#, XML Defs, Lua and Python; both layouts (around it, and a flow of
calls); both places (the code viewer's third view, and a Code map page).

**Agent choices, owner to revise:** which connections show at first (all but "holds", which lists a type's every member), 14 members
fanned per hub, two steps each way in the flow, and .NET's own library left out of the connections.

## Keyboard shortcuts (built 19 Nov 2026, 0.18.0)

**The owner asked for "some common-sense keyboard shortcuts as a default setting, and the ability for the end-user to configure
those further to their needs within the Settings Dialog somewhere, perhaps as its own modal deeper within".**

| Question | Answer |
| --- | --- |
| What does it let the person do? | Move between pages, games, views and pictures with one key, and choose those keys |
| What does it stop them doing? | Reaching for the mouse for every move; and, since nothing acts in a text box and each key can be turned off, a stray key doing something unasked |
| How does it change the way they work? | The common moves are a key away, and the full list is one more (?) |

**Owner's choice:** a dialog deeper within Settings. **Agent choices, owner to change:** the default keys, one key each, never two
held at once (numbers for pages, brackets for games, letters for views, + - 0 for zoom). **Once every letter was taken**, the owner
allowed a key to repeat where never on screen together and to be held with Shift, Ctrl or Alt (23 Nov 2026; the rule is in
`AGENTS.md`).

## Cross-links (built 19 Nov 2026, 0.19.0)

**The owner asked for the whole proposed order of cross-links to be built overnight: "Proceed with your entire proposed order,
step-wise if necessary".** The proposal, its order and where each build differed are in
[history/cross-links-proposal.md](history/cross-links-proposal.md); the address form and each page's keys stay in
[cross-links.md](cross-links.md).

| Item | What does it let the person do? | What does it stop them doing? | How does it change the way they work? |
| --- | --- | --- | --- |
| N1 Back and Forward | Follow any link and return exactly where they were, dialogs included | Losing their place when a link jumps pages | Wandering is safe, so links can be followed freely |
| N2 Go to anything | Reach a method, entry, row, setting or report by name from any page | Hunting through pages for where a thing lives | One search box first, pages second |
| N3 Addresses | Keep or share a pointer to any place, and paste it back in | Describing a place in words to find it again | A place can be noted in a file and reopened later, which suits re-reading |
| L4 What was I running then? | See every mod's installed version at the end of any day | Guessing which versions a fault or a memory belongs to | A fault report starts from the versions that were in play |
| L1 The log chain | Go from an error in the game's log to the code it happened in, the change that touched that code, and the backup from before that change | Reading a log of hundreds of thousands of lines, and searching the code, history and backups by hand | "What broke it, and how do I undo it?" is a walk of links rather than a terminal session |
| L3 Test rows joined | Go from a test row to the code that notes it, from a method to the rows that watch it, and from a version to the rows still waiting on it | Searching code for a note's key, or the test list for a version, by hand | "What needs testing" and "what it is" sit one press apart, both ways |
| L5 Patch badges | See, on the method itself, how many other mods patch the same method and whether the last update changed it | Running the patches and upstream tools by hand before trusting a patch | Risk shows where it sits, before an update bites |
| S2 Tool kit pins | See which repositories lag the tool kit, and what moving each pin would bring | Remembering or guessing which kit each repository uses | Moving a pin becomes a choice made with the gains in view |
| S3 Merges on the Timeline | Follow a mod that ended into the mod that took it in, and back | Guessing where a merged mod's story continues | The Timeline reads across a merge as one story |
| S4 Home items as links | Start from "where was I?" and open the commit or the changelog in one press | Hunting for the same commit or changelog on another page | Home becomes a starting point, not only a summary |
| L2 A thing's history | See every commit that changed a method, class, Def or function, with the changelog entries each wrote, and open any of them | Reading git's history by hand to learn why code is as it is | From any node in a picture, "why is it like this?" is one button away |

**Agent choices, owner to change:** the keys , and . (one key each) rather than Alt+Left and Alt+Right; Logs as a tenth page with
the key G; a red dotted ring for a method three or more other mods patch; S1 and S5 not built that night (S1's matching of names in
prose is noisy enough to want the owner's view first; S5 needs rules given ids, the owner's to settle). Both are in
[later.md](later.md).

**Shared code, on the owner's word** (19 Nov 2026): an audit ([shared-code-audit.md](history/shared-code-audit.md)) found code written 3 to 17
times across the host and the window; the owner chose a `companion-core` library crate for the host and a grown
`src/lib/shell/` for the window, all four steps, built in 0.16.0.

**Still open from that night** (19 Nov 2026; [later.md](later.md) keeps the build list):

- **The rest of the report viewer:** forms built from the manifest for the 19 reports that need an input, and the 7 that read
  online. Three tools need extra paths from phobos-rimworld's wrapper scripts (`query-code`, `query-defs patched`,
  `mod-settings`) in the game list first, and the reports' opening lines are written for agents and want moving out of the answer's
  way.
- **Saves and logs as they appear:** Rust watching the folders, with file events as hints, a full check every 15 seconds and a 1.5
  second wait until a file stops changing (Observatory's `recorder_service.rs`).
- **SQLite arrives with the first thing to keep**: two files under the user's local application data, never a synced folder, one
  for what can be rebuilt and one for the owner's own pins and history, with an export.

## Make-up (built 19 Nov 2026, 0.20.0)

**The owner asked to show "how the contents of our mods, code, etc. is consisted of in a graphical manner"**, and chose all six
views, lines as the first measure, and "a mix of new page and inside code map, as appropriate".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See at a glance what each mod is made of, how it grew, where the work goes, how much is tested in game and what players get |
| What does it stop them doing? | Guessing sizes and balance from a file browser, or counting Defs and test rows by hand |
| How does it change the way they work? | Where effort and risk sit is visible: a big, busy, untested part stands out before it bites |

**Agent choices, owner to revise:** a new page (key M) for the content views and the Code map's busiest code for where the work
goes; the 30-day window for changes; "Size as installed" left out (it needs each game's install records; in `later.md`).

## Screen notes (built 19 Nov 2026, 0.22.0)

**The owner said yes to a "something's off" key** (19 Nov 2026), the first of four tools proposed for working with agent sessions.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Flag a page that looks wrong in one key press, with the picture and the page's address kept for them, and a few words if they like |
| What does it stop them doing? | Describing in a conversation where on which page something looked off, and losing the moment when no session is open |
| How does it change the way they work? | Oddities get noted as they are seen, and every session starts by reading them; Home shows what was done about each |

**Agent choices, owner to revise:** the ! key (Shift+1); the button's words "Something's off"; five dealt-with notes on Home; the
folder fixed in the Companion's own folder, not a setting, because the Companion and the kit must agree on it.

### Questions, and a line to paste (built 3 Dec 2026, 0.130.0, kit 1.166.0)

**The owner asked for an easier way to report a check's answers back to a session** (3 Dec 2026), after sending a picture of Before
you play by hand with "Is this all good?".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Ask about what a panel says in one press and a paste, with its picture and its text going along |
| What does it stop them doing? | Taking a screenshot and attaching it; and a session running the same check again to read what the picture cut off |
| How does it change the way they work? | A question costs no more than a press, so doubtful lines get asked about; the answer stays on Home beside the question |
| What does it do for another game, or a person without agents? | Nothing in it names a game. It shows only where features for agent sessions do |

**How:** a screen note with a `kind` (`off` or `question`) and, for a part, its text (`shown`, at most 8,000 characters, since it
travels in the request's header). A part carries `data-ask` and holds `AskSession.svelte`; the window's one note dialog takes it
from there. Saving copies a line with the words, the note's name and **its folder**, so a session in any repository, with any
version of the kit, can read it.

**Agent choices, owner to revise:** the button's words; "Is this all good?" as the starting question; the line copied for both kinds
of note, replacing what was on the clipboard.

**Logs and Performance** (0.131.0; the owner, 3 Dec 2026: "Add it to Logs and Performance too"). Logs has it for the whole log and
in each opened message; Performance for the whole recording and for a Look closer answer. The whole log is marked
`data-ask="as-shown"`: its folded messages are left out, since twenty stacks would fill the 8,000 characters before the list
ended. A recording's name goes in the title and the line, so a session can read the same one with the game's own tool. **Agent
choices:** the four starting questions, and which parts have the button.

**Everywhere else with a reason** (0.132.0; the owner, 3 Dec 2026: "Add it to Memory and Tests too, and anywhere else that it would
find reason to be there"). A part has the button when it **says something a person may not know what to do about**: an answer, a
finding, a warning, a choice or a failure. The one that reaches furthest is in `FailurePanel`, which every page shows its failures
with. Home's checks on GitHub have it only while something failed or a nightly run is late. **Left out, as agent choices to
revise:** the Atlas, Timeline, Make-up, Game files and Settings, which show things rather than judge them (**!** asks about the whole
page), and Picks, whose sets already take your words. **Agent choices too:** each starting question.

## Records backup (built 19 Nov 2026, 0.22.0)

**The owner said yes to backing up the Companion's own records** (19 Nov 2026): Synology does not back up the local application data
where they live.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Keep a copy of every verdict, mark, note and history line somewhere their NAS keeps, in one press |
| What does it stop them doing? | Losing weeks of test verdicts and history to a disk failure or a reinstall |
| How does it change the way they work? | Home says when the copy is old, so backing up is a nudge, never a chore to remember |

**Agent choices, owner to revise:** seven days before Home speaks up; never deleting old copies (the owner prunes by hand); saves
left out (a separate, larger question, in `later.md`); everything in the program's folder but WebView2's cache, so a new kind of
record is included without a change.

## Claims board (built 19 Nov 2026, 0.22.0)

**The owner said yes to a claims board** (19 Nov 2026), after an evening of sessions messaging each other to ask which version
number was free.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which agent session is working on what, and spot one that ended holding something |
| What does it stop them doing? | Relaying "is 0.174.0 yours?" between sessions, and two sessions shipping the same version number |
| How does it change the way they work? | Sessions sort out shared numbers among themselves; the owner reads the board instead of asking |

**The rule** is the kit's `rules/every-session.md`: take before using, release once committed, ask a holder rather than pick
around them. **Agent choices, owner to revise:** a day before a claim is called old; nothing expires by itself.

## Decisions page and the grouped bar (built 19 Nov 2026, 0.22.0)

**The owner said yes to a Decisions page** (19 Nov 2026), the "Decisions waiting for you" idea of 10 Nov grown into a page, with the
page bar grouped in the same change.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Answer every open choice in one place, with the options and the agent's reasoning beside it, in one press when the lean is right |
| What does it stop them doing? | Hunting through design records for "agent choice, owner to revise" lines, and choices going unrevised because nobody asked |
| How does it change the way they work? | Agents leave questions on a page instead of in prose; sessions start by acting on the answers |

**Agent choices, owner to revise:** the lean chosen to begin with (one press to agree, at the cost of agreeing too easily); the D
key; the groups' names and order (Play, Code and Tools); keys left as they were until the owner answers `page-keys` on the page. **The owner answered "Renumber them"**, and on
25 Nov 2026, by card, since the Mod list had taken S and every letter was in use somewhere, chose **numbers along the bar**
(built 0.94.0): 1 Home, 2 Mods, 3 Mod list, 4 Tests, 5 Logs, 6 Atlas, 7 Changes, 8 Timeline, 9 Code map; **S** Settings,
**G** Reports; Search, when built, **Shift+S**. Keys the person changed themselves stay as they set them.

## Game files (built 19 Nov 2026, 0.22.0)

**The owner asked what the games themselves write that the Companion could show**, made general so a new game needs little setting
up (19 Nov 2026), and said yes to the views proposed (the survey is in [later.md](later.md), item 5).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See before playing what updated since last time, find a save or a screenshot, and see where a game's space goes, for any Steam game |
| What does it stop them doing? | Digging through AppData and Steam's folders, or guessing which mods updated overnight |
| How does it change the way they work? | A start-of-session look tells them what to expect; a new game shows something before it is set up at all |

**Checked on three games:** RimWorld (everything), Farming Simulator 25 (Steam's records; its data folder was not guessed) and
Project Zomboid (saves and space with its data folder named). **Agent choices, owner to revise:** the W key; twelve screenshots and
ten saves a page; space as plain bars rather than a chart.

## Memory (built 19 Nov 2026, 0.23.0)

**A mark from the game** (built 0.98.0; the owner's answer on the Decisions page, "Add a key that works in the game"): while a
watch runs, **Ctrl+Alt+M** marks the moment at once, "Marked from the game", without leaving the game. Agent choices, owner to
revise: the key is the system's only while a watch runs (taken when the page sees one, let go when it ends, the page goes or the
program closes); it must be held with Ctrl or Alt, and a default may hold two of them (the only one that does), so no game loses a
key; words are added on the Memory page afterwards. It needs Tauri's global shortcut plugin, used from the host only. **Risk:
low**: it marks, nothing else, and takes the key from other programs only while a watch runs.

**The owner decided (19 Nov 2026) that memory profiling is done from the Companion**, not by asking agent sessions to run watches.
The tool kit already had the watch (phobos-modkit 1.42.0, fixed in 1.45.1); 1.47.0 added what a program needs to follow and steer it.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Watch the game's memory for a few minutes at a press, see it as it goes, mark what they do ("reloading now") at the moment they do it, stop early, and read any kept watch's report |
| What does it stop them doing? | Starting a watch by accident or without a warning: a watch that attaches to the game asks first, every time. Reading figures before knowing what happened: the report opens with the saves the log shows loaded, the marks, and a bold line when a marked reload never reached the log |
| How does it change the way they work? | No agent session and no console: the owner runs short watches between restarts themselves, and the marks put their intentions beside the figures |

**Checked on:** RimWorld, the one game whose tools have a memory watch; for every other game the page says so in words.

**Agent choices, owner to revise:** the lengths offered (5, 10, 15, 20, 30 and 60 minutes, 15 first, from the owner's word that 60 was
"a bit generous" and 15 to 20 workable); .NET's figures on by default; the keys U (page), T (start), B (mark) and X (stop); the five
quick marks' words; stopping without a confirmation, since nothing is lost; the page under Play, after Logs. Four questions are on the
Decisions page: marking from inside the game, starting a watch by itself when the game starts, the first length, and the keys.

**Not built:** marking without switching from the game (a global key), carrying a watch across a game restart or starting one when
the game starts, editing or removing a mark, and the heap snapshot's comparison.

## Save explorer (built 28 Nov 2026, 0.122.0)

**The owner asked (20 Nov 2026)** whether the Companion should let players "delve deep into their save-files", and chose the first
slice to build on 28 Nov 2026 by card ("Save explorer, first slice"), with the slices after it to follow on their word. The design,
its four questions and what this slice left: [save-explorer.md](save-explorer.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open any save a part at a time, find anything by name, kind or ID, and open one thing in full with what holds it and what it holds |
| What does it stop them doing? | Opening a 300 MB file in a text editor, or guessing where a thing went or what a removed mod left behind |
| How does it change the way they work? | A question about their colony that needed a console or an agent session is a few presses from Game files |
| What outside it notices? | Nothing, by choice: it only reads |

**Each mod in this save (0.124.0; the owner's card of 29 Nov 2026):** the kit's `rimworld-save mods` on the page, each mod's
footprint and a verdict on removing it, one mod's kinds on a press. **Agent choices, owner to revise:** the verdicts' wording;
a mod with only kept state counted as "usually safe".

**Save sizes and what each mod holds (0.167.0 with phobos-modkit 1.225.0; the owner's ask of 6 Dec 2026, "more fine-grained", and
their choices that day: built into the Save explorer, all four slices in one release):** the design is `save-explorer.md`, "Save
sizes and what each mod holds".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See each mod's size and share of the save, and how much of it is storage filters, sorted by any column; open one mod for its kinds by size with the size of one; see **What fills this save**, its biggest parts with whose each is and what it holds, and open any part a level deeper |
| What does it stop them doing? | Guessing, or blaming a mod for a save's size without a figure; asking an agent session to measure a save by hand |
| How does it change the way they work? | "Is this mod bloating my save?" is two presses from the page, before they remove a mod or start over |
| What outside the program notices? | Nothing: it only reads, like the rest of the page |

How it counts: a thing nothing holds counts for the mod behind its kind, a person's gear in the person; kept state and places on
the world map count less any thing inside them; a storage filter counts in its building's mod and is shown apart. The named parts
are a data file per game in the kit (`save-parts.json`), each taking its bytes in the file's order. **What the build found** (PG19,
367 MB): VFE Factory took 45.9%, 154.5 MB of it its conveyors' storage filters; the game 26.6%; all nine D'thorga mods 2.9 MB.
**Games:** RimWorld's tools give all of it; the parts are game-free (`xml_parts`), so a game whose tools gain a save reader and a
parts file gets **What fills this save** with no change here, and a game without one is told so, as for the rest of the page
(the kit's manifest, read 10 Dec 2026, gives save reports for RimWorld alone, so Ostranauts and every other game on the list keep
the page's "cannot read its saves yet"). **Agent choices, owner to revise:** the
parts' names, order and words; the unit per column (the largest value's, the middle value's for the size of one); "What fills
this save" as a button beside "Each mod in this save"; a part opening deeper inside the sizes, not in What it holds.

**Owner's choice (28 Nov 2026):** "Keep V on the Explorer", so the Save explorer is Shift+V. **Agent choices, owner to revise:**
the page after Game files;
300 parts a level, 60 rows of each kind a search lists; values as a table in this slice.

## Performance (built 28 Nov 2026, 0.118.0)

**The owner asked (28 Nov 2026)** for "relevant, compiled, condensed information and how it relates to everything else" from
rimworld-perf's new reports. The design, every card as put and what slice one left are in [performance.md](performance.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Record the running game from the page or with a key inside it, read what slowed it first (at most five findings) and the game's own figures, then follow any mod, method or type to the page that answers what to do |
| What does it stop them doing? | Reading fifteen tables to find the line that matters; recording without a yes; two recordings at once |
| How does it change the way they work? | Performance is read in the Companion, as memory has been since 19 Nov 2026; no agent session or console is needed |
| What outside it notices? | The Mod list, the Code map, the Explorer, the Timeline and the Memory page, by its links; the Memory watch's chart, by the game's pace |

**Owner's choices (28 Nov 2026, by card):** a page of its own; slice one first (the page, its findings and links out); a key in the
game while the program runs; the memory watch always reading the game's counter. **Agent choices, owner to revise:** the page
under Play after Memory; Shift+F (every single letter was taken) and T; 15, 30 and 60 seconds, 30 first; Ctrl+Alt+P and 30 seconds
for the key; a method opening as "their code" with the game's first repository; the findings' marks and ranking (phobos-modkit
`docs/rimworld-perf.md`).

**Slice two (0.119.0; the owner's card "Build slice two now", 28 Nov 2026):** what each mod costs on the Mods page, Edit the list
and its info panel, a method's share on the Code map, a Home note when the newest recording found a risk or our mods' share rose,
recordings on the Timeline, in Go to anything and on Tests, and links to the Logs page and our changelogs. One read of the kit's
`costs` a game, kept for the run and forgotten when a recording ends (`src/lib/performance/costs.svelte.ts`). **Agent choices,
owner to revise:** plain text in the list's rows; the Home note's two triggers; a row's recordings found by "row N" in a label;
our mods opening at their changelog rather than in the Mod list. What it left: [performance.md](performance.md).

**Whose code it is (0.120.0; the owner: "Build the author activity link too"):** the mods a recording's findings name, each with
the Mod list's What players say (update date, the uploader's latest replies) for a Workshop mod, its Mod list place, or our
changelog. The mods on this PC come from the Mod list's own reading; nothing new goes online beyond the press.

## Tools beside the games, loading pages, the atlas's top (built 19 Nov 2026, 0.24.0)

**The owner asked (19 Nov 2026) for the Companion "as its own game"**, knowing it would need exceptions, and chose one entry
holding all three tools (the Companion, phobos-modkit and phobos-log), with the pages that cannot serve it saying so. In the same
request: pages that showed only a progress bar and empty space (all Save a picture caught while one loaded), and a tidier atlas.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Follow the tools' own work where they follow a game's: where was I, what changed, the timeline, the make-up, the decisions waiting. Take a picture of a page that is still loading and get the page, not its bar |
| What does it stop them doing? | Opening a game-only page for the tools and meeting a failed reading or a blank: the page says why there is nothing. Sharing a picture of a loading bar by accident |
| How does it change the way they work? | No switching to a terminal or GitHub to see what the tools did; P can be pressed as soon as a page is opened |

**Owner's choice (0.26.2):** Mods counts as game-only, since its words are a game's and a tool's installed version is About's.
Tests and Reports stay for a tools entry: each already says when a repository has nothing for it.

**Agent choices, owner to revise:** the entry's name (D'thorga Tools) and id (`tools`); which pages count as game-only; the dashed
edge; half a second of staying loaded before the picture; the side column's width (300 to 380 px) and the 960 px point where it
appears. Two questions went to the Decisions page: Code map readers for TypeScript, Svelte and Rust, and how much of decompiling to
take on.

## About (built 19 Nov 2026, 0.25.0)

**The owner asked (19 Nov 2026) for "a proper, About, page"**: they kept forgetting which version was installed and could find no
version number anywhere.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See at a glance which version is running, and from any page; learn whether a newer one is waiting and where its installer is; read what this version brought |
| What does it stop them doing? | Guessing whether the last install took, or running an old version without knowing |
| How does it change the way they work? | No asking an agent session or digging through folders for a version: it is in the status bar, and About answers the rest |

It serves every game the same: it is about the program, not a game. **Agent choices, owner to revise:** the I key; the page under
Tools, last; the version in the status bar's right end; at most ten newer versions listed; no Show in folder buttons (the paths are
plain text to copy).

## Their code and updates (built 19 Nov 2026, 0.26.0)

**The owner chose "Read and compare, on your press" (19 Nov 2026)** for how much of decompiling the Companion takes on, and was
delighted by the idea of reading third-party code: "I like that we can delve even deeper into code now".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Follow a patch of ours into the method it patches and read it; read any outside thing on the map; see what a mod's or the game's update changed, down to one method's diff |
| What does it stop them doing? | Guessing what a method we patch does, or asking an agent session to decompile and read it out. Decompiling a file the tools did not name |
| How does it change the way they work? | When an update breaks something, the trail is Code map → the patch → See what changed → Their code, all in the window |

**Checked on:** RimWorld, against the owner's real clones, decompiles and archive; every other game has no `other-code` or
`updates` surface, and the Code map says so in words.

**Agent choices, owner to revise:** Decompile asks no second question (it writes only into the tools' cache, like Build); the
panels' places on the Code map; files kept only once are left out of the updates list; the first lines shown (400).

## Clean up, and the settings list at once (built 20 Nov 2026, 0.27.0)

**The owner asked (20 Nov 2026)** for the Mods page's settings list not to sit on its bar after a start, for the tools' cache to
move off Windows' Temp folder to K:, and for "some kind of ongoing cleanup process", with their yes before anything goes.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what the tools, builds and tests left behind, by group, and clear the groups they choose; see their settings list the moment the page opens |
| What does it stop them doing? | Deleting a way back by accident (install backups start unchosen), or deleting anything without a confirmation; waiting on a bar that looks stuck |
| How does it change the way they work? | Room is reclaimed from the window when Home says it is worth it, with no command line |

**Why the list looked stuck (found 20 Nov 2026):** the read takes about 4 s with its cache warm; just after the program starts,
Home's git reads and the Mods page's three Python reads start together, beside the game. With an empty cache the history takes
about 3 minutes; the cache now lives on K: (`modkitCachePath`), where Windows' clean-ups do not reach.

**Agent choices, owner to revise (both on the Decisions page):** Home's 5 GB threshold; install backups starting unchosen. Also:
the half-hour between Home's looks; the panel's place under Back up your records.

## Since you last played (built 20 Nov 2026, 0.28.0)

**The owner chose it as the next build (20 Nov 2026)**, from three offered: the question they have before launching, answered by
joining parts that already existed (Game files, the patch targets' updates, the archive, the code compare).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See before playing what updated since the session before, and whether any update changed a method our mods patch, going straight to the change |
| What does it stop them doing? | Launching into a broken patch unawares; trusting "nothing changed" when the new build was never compared (it says so, and offers to keep it) |
| How does it change the way they work? | No agent session or script before a launch to ask what an update did |

**Checked on:** RimWorld, with the owner's real data (Vanilla Furniture Expanded - Factory's update of 19 Nov 2026 changed
`Building_Conveyor.Tick` and `PeriodicCacheCheck`, which D'thorga Factory Additions patches).

**Agent choices, owner to revise:** matching updated items to kept files by name (a mod renamed between builds would be missed);
the line's place in Before you play; Keep the new builds without a second question (it writes only into the tools' archive).

## Records copy themselves, and Windows' pickers (built 20 Nov 2026, 0.29.0)

**The owner found backups not working** (20 Nov 2026): no folder had ever been saved for the records backup, and nothing ran by
itself. They chose copies "every few hours when it's open, and if the schedule is missed, the soonest next opportunity", records
only (saves stay a separate question), and pickers wherever a folder is chosen, keeping the type-in box.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Keep their records copied without remembering to; choose any folder or file with Windows' own picker |
| What does it stop them doing? | Losing weeks of verdicts and notes to a forgotten backup; typing long paths by hand, which their hands make hard |
| How does it change the way they work? | Choose the folder once; Home speaks only when a copy failed |

**Agent choices, owner to revise:** 6 hours, the 10-minute look and the 20-second first look; no event channel (the window asks).

## Add a game from Steam (built 20 Nov 2026, 0.31.0)

**Item 5 of `later.md`, agreed by the owner on 19 Nov 2026**, built overnight on their go-ahead of 20 Nov 2026 ("proceed at your
leisure and even agency").

| Question | Answer |
| --- | --- |
| What does it let the person do? | Put a game Steam has installed on the list in a few presses, its data folder chosen from guesses or with the picker, its repositories ticked |
| What does it stop them doing? | Hand-editing `games.json`, where one misplaced comma stops the program reading every game |
| How does it change the way they work? | A new game is one press away from the Game files page; the list is no longer a file to maintain |

**Not built:** changing or removing an entry (still by hand), giving an older entry its Steam app ID, and a game Steam does not
install. **Agent choices, owner to revise:** the id from the name, one copy of the list as it was (replaced at each add), the
scoring of guesses (phobos-modkit's `docs/game-files.md`).

## Screenshots on the Timeline (built 20 Nov 2026, 0.32.0)

**Item 5 of `later.md`, agreed by the owner on 19 Nov 2026** ("a gallery, each picture placed on the Timeline on its day"), built
overnight on their go-ahead of 20 Nov 2026.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See the pictures they took beside what changed that day, and open any one whole |
| What does it stop them doing? | Hunting through Steam's numbered screenshot folders to remember what a day in the game looked like |
| How does it change the way they work? | The Timeline holds play as well as work: a day of only screenshots gets its place, and a fault's day shows what was on screen |

No image library was needed. **Agent choices, owner to revise:** 360 pixels, two at a time, six a day before Show all, twelve on
the Game files page, 64 MB at most. **Not built:** the RimWorld extras (start-up chart, crashes on the Timeline, the creations
shelf), in `later.md`.

## Themes (built 20 Nov 2026, 0.33.0)

**The owner asked for themes (20 Nov 2026), with their OnAir WyrmGrid as the best reference**, and chose everything OnAir has
(choosing, import, export, removal and the authoring tool) and two built-ins beside House D'thorga: Phobos D'thorga and High contrast.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Choose how the Companion looks, share a theme as a file, and make their own with every colour checked as they go |
| What does it stop them doing? | Making a theme whose words cannot be read; bringing in anything but colours (no CSS, fonts, pictures or addresses) |
| How does it change the way they work? | High contrast for tired eyes or a bright room is one press away; a theme made once travels with the records backup |

**Phobos D'thorga** is OnAir's of that name, mapped to the Companion's roles: ember-red accent, amber for what was read, lilac for
what was worked out, pale coral for what went wrong (so it is not the accent's red). **High contrast** is OnAir's, with yellow as
the accent. Both pass every check (weakest words 6.0:1). **Agent choices, owner to revise:** those mappings; the role names the maker
shows; the author line shown only on the owner's themes. **Not built** (as OnAir): fonts, pictures, layouts or any CSS, which stay
refused. The rest of the theme ideas are in [later.md](later.md), Theming, round two.

## Code in VS Code's colours (built 24 Nov 2026, 0.76.0)

**The owner asked to bring the code viewer's colours "more inline with that of VS Code"** (24 Nov 2026), and chose by card the
switch to VS Code's own grammars with a VS Code theme brought in for the colours. This is step 1 of [Reading code
closer](code-reading.md); bringing in a theme is step 2.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read code in the colours they know from their editor: keywords, flow words, types, methods, variables, constants, strings, numbers, comments and tags each their own colour |
| What does it stop them doing? | Reading names, calls and variables as one undivided colour, as the five colours of 0.12.0 showed them |
| How does it change the way they work? | Moving between the editor and the Companion costs nothing: the same piece of code looks the same in both |
| What outside it notices? | Every theme (twelve code colours, checked) and the maker (a Code group and a code sample in its preview); the Guide's theme entries |

**House D'thorga takes Dark+'s colours**, keywords and tags (#569CD6 → #5CA2DC) and comments (#6A9955 → #78A964) a shade lighter,
since Dark+'s own fall below 4.5:1 on a removed line (4.49 and 3.97). A theme without code colours takes the roles code used
before, so the owner's own themes look as they did. **Checked on several games:** phobos-rimworld (C#, XML), phobos-ostranauts (C#,
JSON), Project Zomboid's PhobosLib and Chemistry Pathways (Lua), phobos-modkit (Python), the Companion (Svelte, Rust, TypeScript,
TOML, Markdown).

**Agent choices, owner to revise:** the twelve roles and their words; mapping Dark+'s selectors to roles (`scopeRoles.json`); Dark+'s
regex red to strings and its tag brackets' grey to operators; Phobos D'thorga's and High contrast's code colours; comments not
italic (VS Code's Dark+ does not italicise them; the old colours did).

## Code colours from VS Code (built 24 Nov 2026, 0.77.0)

**The owner chose "Switch, plus bring in a theme" by card** (24 Nov 2026): step 2 of [Reading code closer](code-reading.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read code in exactly the colours of the VS Code theme they use, chosen from a list of the themes on their computer, or from any theme file |
| What does it stop them doing? | Hunting through AppData for a theme file; bringing in anything but colours; code they cannot read because a theme was made for another background |
| How does it change the way they work? | Code in the Companion looks the same as in their editor, whichever theme the editor uses |
| What outside it notices? | Every place code is shown (code viewer, Their code, the sample), which colours again at once; the records backup, which copies `code-colours/` with the rest |

**Agent choices, owner to revise:** files a theme builds on are **followed, from the same folder only**, against the design's
"refused": VS Code's own Dark Modern builds on Dark+, which builds on Visual Studio Dark, so refusing `include` would have refused
the theme the owner most likely uses. A colour that cannot be read on the theme in use takes the theme's own code colour for its
kind. **Owner's choice since** (by card, 24 Nov 2026: "Replace it, and say so").

**Measured by hand on this PC's VS Code** (an ignored test, `vs_codes_own_themes_on_this_computer_are_read`): Dark Modern 65
rules, 26 swapped on House D'thorga; Dark 2026 118 and 32; Dark+ 65 and 26; Dark High Contrast 54 and 19; Light Modern 64 and 61.
Nearly every swap on a dark theme is Dark+'s blue, `#569CD6` (4.49:1 on a removed line, 0.01 short), which takes House
D'thorga's `#5CA2DC`.

## Lines and pictures lit together (built 24 Nov 2026, 0.78.0)

**The owner chose "Lines and boxes lit together" by card** (24 Nov 2026): step 3 of [Reading code closer](code-reading.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which lines of a change are one method's, and go from those lines to the method's picture and back without losing their place |
| What does it stop them doing? | Reading a long change as one undivided run of lines, and matching a box in the picture to its code by eye |
| How does it change the way they work? | "What did this change do to this method?" is two presses: light it, then How it connects |
| What outside it notices? | The kit (`connections changed` gives `at`, 1.112.0) and the connections picture, which now hands its centre to the viewer |

**Owner's choice** (by card, 24 Nov 2026): the picture above the lines ("Picture above lines"). **Agent choices, owner to
revise:** lit by an
accent bar and bold accent numbers, not by colour alone; **Shift + N** for The code as it was, since every single letter is taken.
**Not built here:** calls gone and added and the ring finder (step 6), which wait for the owner's word.

## Names to follow in C# (built 24 Nov 2026, 0.79.0)

**The owner chose "Roslyn for C#, by name elsewhere" by card** (24 Nov 2026): step 4 of [Reading code closer](code-reading.md),
on phobos-modkit 1.111.0's `connections names` (its names reader, Microsoft's Roslyn, the kit's second C# package).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Press any name in C# code and see what it is, its signature and where it is declared, then go there, see how it connects, or read the game's or another mod's code for it |
| What does it stop them doing? | Searching by hand, or opening an editor, to learn what a name is and where it comes from |
| How does it change the way they work? | A changelog entry leads to its code, and the code leads on to whatever it names, from the keyboard as well as the pointer |
| What outside it notices? | The kit (its names reader, built on first use with the .NET SDK), the connections picture (How … connects) and Their code (Read their code) |

**Agent choices, owner to revise:** the card above the lines rather than a step of the trail, so no Back is needed (the design had
"a step of the trail"); Go to its declaration moves within the lines when they show it and opens its lines on the card otherwise;
uses ringed by outline, never a background, to keep the code's contrast; **F12** beside **Enter**, as in VS Code; the arrow keys
act only once a name is chosen, so they still scroll the code otherwise; **Read their code** offered for the game's and other
mods' assemblies, never .NET's own. **Risks:** the reader needs the .NET SDK (without it a line says so and the code still shows);
about 3 to 7 s a file, not yet cached by the kit; other files are read as they stand now, not as they stood at the commit. **Not
built here:** names by name for Lua, Python and XML (step 5).

## Names found by name in Lua, Python and XML (built 24 Nov 2026, 0.81.0)

**The owner said "proceed with steps 5 and 6"** (24 Nov 2026): step 5 of [Reading code closer](code-reading.md), on
phobos-modkit 1.115.0, where `connections names` reads Lua, Python and XML by name from the connections graph.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Follow a name in a Lua script, a Python tool or a Def file to what it names, as in C# |
| What does it stop them doing? | Searching the Code map by hand for a function or Def a line names |
| How does it change the way they work? | One way to follow a name in every language their mods are written in, with the same card and keys |
| What outside it notices? | The kit's connections graph, which it reads; nothing new is written |

**Agent choices, owner to revise:** the kit's `names` answers every language (rather than the window asking `find` word by word,
as the design had it), so the card, marks and keys are one for all; a dotted name matched whole first, then each part; up to
eight things listed for a name that may stand for several, the first chosen. **Risks:** a common word that is also a function's
name is marked (by name means it may be wrong, and the card says so); the things are read as the repository now stands, the file
as it stood at the commit.

## Calls gone and added, and the ring finder (built 24 Nov 2026, 0.82.0)

**The owner said "proceed with steps 5 and 6"** (24 Nov 2026), having chosen "calls gone and calls added" and "a ring finder"
from the picture card: step 6 of [Reading code closer](code-reading.md), on phobos-modkit 1.116.0's `connections calls`.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which calls a commit took away from a method, which it added and which moved whole to another, and whether it made or cut a ring of calls, before reading its lines |
| What does it stop them doing? | Reading a change line by line and missing what it did to the shape: the ring behind the crashes of 23 Nov 2026 was one call from our override to the game's and one back |
| How does it change the way they work? | "Did this fix break the loop?" is answered by a drawing and a sentence under the picture |
| What outside it notices? | The kit (its names reader, run on the commit's files before and after it; its assembly reader, for the game's methods a change hands on to, from the game's install) and the connections picture, which shares its middle with the calls shown |

**Agent choices, owner to revise:** the calls sit under the picture (as the lines do, the owner's choice by card of
24 Nov 2026); only rings a commit made or cut are drawn, those it left standing are counted in one line; a ring
cut is dashed, one made solid and heavy, with the words "cut" and "made" in its middle; a call gone dashed and struck through, a
new one heavy, a kept one thin, each with its word; Before, After and The change belong to the calls, not yet to the lines; the
game named for every commit, so a game with no reader of its assemblies gets the kit's limit line rather than silence. **Risks:**
about 7 s a commit (the methods read twice; the game's for about 2 s of it), not cached by the kit; files the commit did not
change are read as they stand now; at most 12 changed files are read; a ring is followed only one level into a base method of
ours and through the game's methods a change hands on to. Checked on phobos-rimworld's stove-bills fix (`5c122faf`): one ring
cut, `AvailableOnNow → AvailableReport → the game's RecipeWorker.AvailableReport`, and 6 calls moved into `Check`.

## Setup: what the pages need (built 25 Nov 2026, 0.87.0)

**The owner asked** (25 Nov 2026): "what can we do to help the user in setting anything up that might be necessary for them? Via
Companion, of course."

| Question | Answer |
| --- | --- |
| What does it let the person do? | See in one place every program the pages use beyond the Companion, whether each is here, and fetch a missing one with a press |
| What does it stop them doing? | Finding out a program was missing from a page that failed in a tool's words, then hunting for where to get it |
| How does it change the way they work? | Setting up becomes a list to work down, once; Home says when an everyday page is missing something |
| What outside it notices? | Windows: a fetch installs a program for the whole computer or the person, through winget or .NET, and Windows may ask for an administrator's yes |

**Owner's choices (by card, 25 Nov 2026):** build all four kinds of help (this **setup check** first; **"say it on the page"**
built in 0.88.0; **starter files for a repository** built in 0.89.0; an **AI helper** built in 0.90.0); a missing program's command is **shown, and run on a press**;
the check is **a Settings tab with a line on Home**; a clean-PC trial in Windows Sandbox **later**.

**Agent choices, owner to revise:** the commands live in the tool kit's program rows (kit 1.118.0), so every game and the
command line share them; **winget** for git, .NET 10 and Steam, **`dotnet tool install`** for ilspycmd, page only for the rest;
winget told to accept its catalogue's agreements, since the person saw the command and pressed (it cannot ask on a console nobody
sees); the .NET SDK split from the runtime into a row of its own; **I don't need it** sets a row aside and Home stops naming it;
Home names only everyday programs (git and Steam), and git keeps its own line on every page; after a fetch, the search path is
read again from Windows so a new program is found without a restart; one fetch at a time; output kept to its last 6,000
characters. **Say it on the page** (0.88.0): which pages use which program is the Companion's own data
(`config/setup-pages.json`), since pages are its own, not the kit's; the line shows for a program set aside too, since the page
still can't work without it; it sits above the page's own content and never replaces a failure the page shows. **Starter
files** (0.89.0): three starters, as data in `config/repository-starters.json`: a changelog (ticked by default, offered where the
repository has none up to three folders down), the open-work list and, for agent sessions, an empty decisions file. The files that
need the person's own facts (`installs.json`'s install command, `test-evidence.json`'s test list, `settings.json`'s folders) are
not offered: a starter would only be wrong. Nothing is committed; `git init` is not run for a repository without git, only said.
**Risk: low**, since a starter is only ever a new file, shown first, and git shows it as new. **Forms** (0.93.0; the owner's
"Yes, build forms"): `installs.json` (offered only where the tool kit has an install adapter for the game; the install command
must name `{mod}`), `test-evidence.json` (a test list already in the repository; no rows, which the tool kit's own page explains)
and `settings.json` (one setting; more are added by hand). Agent choices: the fields' words are English in the data, as the chat
agents' are; a form's file is shown with Show the file and can be ticked only then, and any change shows it again; a path chosen
in Windows' picker is written relative to the repository and refused outside it; the install command's words split at spaces,
"double quotes" keeping a word whole. **AI helper** (0.90.0): a section
last on the tab, "AI, if you want it". Local model runners (Ollama, LM Studio) are looked for only on a press, by asking for their
models, the same call Settings → AI makes; a found model is used with one press. Online services are left to Settings → AI, since
they need a key and the Going online switch. Each chat agent is found or not as Settings → AI already says; **Try** starts a found
one in the Companion's own folder for the protocol's handshake only (its name, version and ways to sign in), then ends it; **Use it
for chat** chooses it. The Chat page's switch is not turned on from here: it is said, with a button to it, since its risk was graded
high. **Risk of Try: low**: the agent is given no repository, terminal, reports or conversation, so it can read or change nothing
through the Companion, though as its own program it runs with the person's own access for the moment it is up.

**The owner's word on the agent's choices (by card, 25 Nov 2026):** winget accepting its catalogue's agreements: **keep it**;
Home names **Steam and .NET 10** (the .NET 10 runtime is everyday since kit 1.124.0; built 0.92.0); **guided forms** for
`installs.json`, `test-evidence.json` and `settings.json`: **yes, build them**; Setup switching the Chat page on: **link only**.
**Linux fetch commands** (0.92.0, kit 1.124.0): git and .NET 10 from the distribution's own feed through `pkexec`, which may start
only `apt-get`, `dnf` or `pacman` (`setup::command_of`); no Linux build exists yet, so none has run.

**Risk, graded by the agent: low.** A fetch installs a program the person named, from the system's own catalogue, after they read
the command and pressed Run it; Windows asks its own yes where it needs one. Nothing is removed or changed beyond that install, and
it never runs by itself, so it has no setting to switch it off. **Limits:** commands are known for Windows only (and ilspycmd on
every system); a Linux or macOS row gives the page alone until a `fetch` entry for that system is added to the kit's row; whether
an installed program works is not checked, only that it is found.

## System activity in the status bar (built 25 Nov 2026, 0.86.0)

**The owner asked** (25 Nov 2026): "in Companion somewhere on all windows, I want there to be shown a little display of your
system activity, perhaps things like CPU, Disk, and Network, since GPU doesn't really come into it for this app".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See at a glance how busy the computer is, and how much of that is the Companion and what it started |
| What does it stop them doing? | Opening Task Manager to learn whether a slow moment is the Companion's doing |
| How does it change the way they work? | A long report, an agent's command or a game starting shows as it happens, in the bar they already look at |
| What outside it notices? | Nothing outside the window: it only reads the computer (stated as a choice) |

**Owner's choices (by card, 25 Nov 2026):** the whole PC **with the Companion's share** beside it; **CPU, disk, network and
memory**; **in the status bar**; **a number and a tiny graph** of the last minute. GPU: "fit it if you truly feel it's necessary";
**the agent left it out** (the Companion barely uses one; a local AI model's use of it would be the case for it, and `sysinfo`
can read it should that come). **Agent choices, owner to revise:** once a second; the last minute kept; the Companion's share
taken as its process and every descendant, re-listed every fifth second (a measured halving of the cost); disk as reading plus
writing a second, not how busy, which `sysinfo` does not give; a rate graph's top the minute's busiest moment, never under
1 MB/s so a quiet minute draws flat; the loopback left out of network; graphs and shares folded away under 900 px; no setting to
hide it yet. **Limits:** network has no share; a program the Companion starts joins its share within five seconds.

## Jumps between data files and code (built 24 Nov 2026, 0.83.0)

**The owner said "go ahead with Step #7"** (24 Nov 2026), having chosen "jumps between XML and C#" from the picture card: step 7
of [Reading code closer](code-reading.md), on phobos-modkit 1.117.0's `connections --game` and `connections jumps`.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Press a translation key in code and read its English words; press a class, a Def or a parent in a data file and land on it; press a DefOf field and see its Def; from an English line or a Def, see every method that names it |
| What does it stop them doing? | Searching by hand for the line a key or a Def is declared on, or for the code that uses one; not noticing a key the code asks for that no English line gives |
| How does it change the way they work? | Data and code read as one body: a change to a Def leads to the class that runs it, and a change to an English line to the code that says it |
| What outside it notices? | The Code map and How it connects (translation keys and data objects are things, with what uses them), a thing's history, Go to anything, and the changed things of a commit (a changed English line is its key) |

**Counted first, as the design asked.** Every rule was run on phobos-rimworld and phobos-ostranauts before it was kept: about
9,400 names in the first and 4,400 in the second. The count threw out or narrowed eight rules, the worst being `.Named("X")`
read as a Def's name (2,013 of 2,019 were the arguments of translations) and "any string that is a translation key" in
Ostranauts (short keys such as `status`). The figures and what was left out are in phobos-modkit's `docs/connections.md`,
"What the count found". **A rule that could not be counted is not kept.**

**Owner choices:** jumps between a game's data files and its code (the picture card); the count before building (this design's
own rule, agreed with the record); and, by card after it was built (24 Nov 2026): any plain string that is a key's or a Def's
name can be pressed in RimWorld C# ("Keep them"), and a name of nothing here can still be pressed and says so ("Yes, say so on
card"). **Agent choices, owner to revise:** which rules each game has (the kit's two tables); a name a
rule found says so on its card, with the rule's own words, and that a rule can be wrong; a C# name read exactly keeps that
reading and gains what it also stands for beneath it, never in its place; every `connections` question names the game, so the Code map shows the same things the viewer does; a
translation file's prose is never read word by word; the name card keeps to half its pane and scrolls within itself. **Risks:** a
rule reads text, so a name passed about in a variable is read where its string is written and a key built from pieces is not read
at all; with the game named the kit keeps a second store for the repository, read once (about 17 s for phobos-rimworld); the
game's own Defs and translation lines are not opened ("the Def as patched" in the first design needs a Defs page the Companion
does not have); Project Zomboid has no table yet (it needs only one). **Risk grade: none to the person's things**: it only reads.

## The Guide (built 20 Nov 2026, 0.34.0)

**The owner asked for "documentation, or an encyclopedia, into the Companion, so I know what to do or how to find something"**,
and chose the Companion's own guide first (game guides later) and F1 to open it at the page shown.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Find how to do something, or what a page or word means, without leaving the Companion; go straight there |
| What does it stop them doing? | Hunting through pages, or asking an agent, for something the program already does |
| How does it change the way they work? | F1 on any page answers "what is this?"; a search answers "how do I…?"; re-reading is easy |

**Agent choices, owner to revise:** the entries' wording (agent-authored, written to the player-language rules), the three kinds and
their names (How do I…?, Pages, Words), and the search's weighting (title over search words over text). **Next, on the owner's
word:** each game's own player guide (RimWorld's `docs/player-guide/` first) on the same page. Since the docs rewrite (step 7,
24 Nov 2026) **the Guide is the manual**: the README is a front door that points to F1.

## Check what they mean for ours (built 20 Nov 2026, 0.35.0)

**The owner asked "Can this be implemented into Companion, actually, if not already the case? This kind of check?"** (20 Nov 2026),
after an agent answered "what do these updates mean for our mods?" by hand with five tools, and chose all four missing checks by
question card. Since you last played already flagged methods we patch that an update changed (0.28.0); this adds the rest.

| Question | Answer |
| --- | --- |
| What does it let the person do? | After an update, see in one press whether our code and XML patches still find what they name, whether a temporary patch's fault was touched, and how big each update was |
| What does it stop them doing? | Asking an agent to run five tools and read the answers, after every round of updates |
| How does it change the way they work? | Before playing after updates: press, read the ticks, open **See what changed** for a touched temporary patch |

**Agent choices, owner to revise:** it runs **on the owner's press**, not by itself when the page opens, because it may decompile
new builds (the owner's "Read and compare, on your press" of 19 Nov 2026), and the first run took 1 min 46 s on the owner's game
(Decisions page: `update-check-when`); it checks the first repository of the game only; five updates are shown before "and N
smaller ones"; no keyboard shortcut, as Keep the new builds has none.

## A clean PC can install it and start (built 20 Nov 2026, 0.36.0)

**The release audit's first step** (A1, A2, A3 and A5), chosen by the owner on 20 Nov 2026 after saying the Companion is to be
released for others; they chose to bundle Python and the kit.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Install the Companion on any Windows PC and start, with nothing else to install but git |
| What does it stop them doing? | Hand-editing a JSON file before anything works; meeting "python not found" or a path from someone else's PC |
| How does it change the way they work? | The first launch is a welcome with two steps; the owner's own PC is unchanged |

**Also fixed here:** the window's content-security policy did not allow `blob:` pictures, so 0.32.0's screenshots could not be
drawn in the installed program (the browser checks ran without that policy). **Agent choices, owner to revise:** Python 3.14.10;
the words of First steps. **Not tried on a clean PC yet**: the next check is an install under a fresh Windows account.

## It speaks to a stranger (built 20 Nov 2026, 0.37.0)

**The release audit's second step** (B1, B3 and part of B4). The owner's answer for features for agent sessions: "Hidden unless
switched on, or otherwise detected".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Use the Companion without AI agent sessions and never meet their features; learn from the Guide what a repository needs for each page |
| What does it stop them doing? | Reading notes for sessions they don't have, a claims board that is always empty, and pages that say "nothing" with no way to learn why |
| How does it change the way they work? | Nothing changes on the owner's PC (their repositories carry `AGENTS.md`); another person sees a quieter program, and a page with nothing to show leads to the Guide |
| What outside it notices? | The Guide's entries for those features, marked and grouped, and Go to anything, which leaves their page out while they are hidden |

**Agent choices, owner to revise:** the signs looked for; the default (found); what counts as a feature for agent sessions (the
test verdicts' "written by an agent" became "the tool kit's test-pass apply, run by you or an agent session", since a person can
run it); the words of the new entries.

## Its tools are ready to use (built 20 Nov 2026, 0.38.0)

**The release audit's third step** (A4 and B7).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read a save, and see the Code map's C# links, without installing Rust or the .NET SDK; learn in one place what else a page needs |
| What does it stop them doing? | Meeting "cargo is not installed" the first time they open a save |
| How does it change the way they work? | Nothing on the owner's PC (the kit there finds its own builds as before); another PC uses what the installer brought |
| What outside it notices? | The kit's other tools: every one that reads saves or assemblies finds the ready-built copies first |

**Agent choices, owner to revise:** the reader is framework-dependent (about 0.25 MB, needing the .NET 10 runtime) rather than
self-contained (tens of megabytes, unmeasured); the .NET runtime is not carried.

## A mod never installed, in Before you play (built 20 Nov 2026, 0.39.0)

**The owner's request** (20 Nov 2026: a new mod in their repository was never installed, and they had only ever pressed Install
everything that changed, which leaves out a mod with nothing installed to change; they asked for it to be offered, "neat", where it
belongs).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See, beside the rest of Before you play, which of the repository's mods were never installed, and install them on one press with **Install for the first time** |
| What does it stop them doing? | Nothing: the card's own Install button stays, and Install everything that changed still installs only changes |
| How does it change the way they work? | A new mod is found where they already look before a launch, instead of only on its card further down |
| What outside it notices? | Nothing new: the kit's `installs install` with the mods named, as a card's Install runs it |

**Agent choices, owner to revise:** the line is information, not a to-do (a repository may hold mods the person does not want, and
counting them would keep Ready to play away forever); one button installs every new mod at once (each card's Install remains for
one). Tried on phobos-rimworld only; the line reads only the kit's general `not-installed` state, so any game's repository that
adopts `config/installs.json` gets it.

## Explorer: look inside the running game (built 21 Nov 2026, 0.41.0)

**The owner's request** (20 Nov 2026: debugging tools "that you can attach to the games (supported) ... see things like
relationships between things ... While looking at variables in memory"). The design, its three layers and the owner's choices are
in [debugging.md](debugging.md); the probe and layer 1's plan are in [history/debugging-layer-1.md](history/debugging-layer-1.md).
This is layer 1, "Look inside", on the page the Save explorer will share (the owner's choice of one explorer for saves and the
running game).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Take a snapshot of their running game and browse it: memory by kind and by mod, one kind's objects, any object with every value it holds, each link a press to the next, what holds it, and why it is still in memory |
| What does it stop them doing? | Guessing from code, or from a heap snapshot that stops near ten million objects, why memory grows or a value is wrong; taking a snapshot by accident (every one asks first); changing the game (nothing is written) |
| How does it change the way they work? | A question for a debugger, a many-gigabyte dump or an agent session becomes a few presses beside the Memory page and the Code map |
| What outside it notices? | **The game pauses for about half a second at each snapshot** (431 to 470 ms on the owner's colony). Nothing else |

**Owner's choice:** a held snapshot is let go after ten minutes, because Windows keeps a snapshot by copying each page the game
changes after it. **Games:** RimWorld 1.7 (its tools have the reader); any other game is told in words. Not checked on a second game,
as none of the owner's other games runs on .NET's CoreCLR.

**Agent choices, owner to revise:** the page's key (V, on the Decisions page), its place under Play after Game files, its words;
the page's own keys **E** (look inside, asks first), **Q** (let it go) and **O** (back to the overview); leaving the page, even for
the Guide, lets the snapshot go; and it is shown to everyone, not hidden as an agent feature. **First real use** (21 Nov 2026,
with the kit's command line): 453 MB of every mod's patch XML kept alive, read back by Vanilla Expanded Framework's settings code
after the game had let it go.

### The checks on the snapshot held (built 25 Nov 2026, 0.91.0)

**The owner's choice** (25 Nov 2026, of ways to automate an in-game test list: "I especially want to do #4"; phobos-rimworld's
`docs/development/test-automation.md`). A repository keeps rules for its game's running state in `config/checks.json` (phobos-modkit
`docs/checks.md`); **Run the checks** asks the snapshot already held every one of them through the kit's `look-serve`
(`{"op": "checks"}`, kit 1.123.0), so the person's one snapshot answers them with no second pause and no second card. The view shows
how many ran, the faults and what is worth a look, then the tools' own report through `ReportView`.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Learn of a state their game should never be in, from the snapshot they took anyway |
| What does it stop them doing? | Nothing; it only reads. A request carries nothing from the window: the host drops any part sent with it |
| How does it change the way they work? | A fault an agent would hunt for in code is named on a press, with where it was found |
| What outside it notices? | Nothing: the snapshot is already held |

**Games:** any game whose tools have a look inside and whose repositories on the games list keep live checks; RimWorld today. A
game whose repositories keep none is told so by the tools' own words. **Agent choices, owner to revise:** the button beside Back to
the overview, its key **C**, and the view's words. The save checks need no page of their own: `rimworld-save checks` only reads, asks
a plain question and needs nothing typed, so the Reports page offers it once the kit's pin is at 1.122.0 or later.

### The checks with the game frozen (built 27 Nov 2026, 0.102.0)

**The owner's request** (27 Nov 2026: "Build the freeze button for Companion's Run the checks"). The first live check on the owner's
game failed: Windows copies a game for a snapshot, and RimWorld's 21.3 GB of private memory was more than the 19.6 GB of commit
left, so Windows refused with error 1450. Of four ways offered, the owner chose reading the game frozen, built as phobos-modkit
1.132.0's `look-check --freeze`: the game stands still for the whole read (28.6 s on the owner's colony), 120 s at most, and the
kit thaws it if its reader is stopped first. This page runs it on a press and its own confirmation card, through the manifest's
`look-check` on the `look-inside` surface (`runs`), and shows the answer in the same checks view as the snapshot's. It holds
nothing, so there is nothing to browse; any snapshot held is let go first, so the game is never read two ways at once. A snapshot
refused with error 1450 says why and points to it.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Run their live checks on a machine with too little free memory for a snapshot |
| What does it stop them doing? | Playing for the read: the game stands still, half a minute on a large colony, two minutes at most |
| How does it change the way they work? | The checks need no larger page file or closed programs first |
| What outside it notices? | The game, frozen and then let go; nothing in it is changed |

**Games:** any game whose tools offer `look-check` on the `look-inside` surface; RimWorld today (phobos-modkit 1.132.0). Phobos
Ostranauts' tools have no look inside, so its Explorer says so as before; a game whose tools look inside but cannot freeze is
simply not offered the panel. **Agent choices, owner to revise:** the panel below Take a snapshot rather than a second button
beside it, the key **F**, the card's words, and showing the panel always rather than only after a refusal. **Not done:** a frozen
read of anything but the checks (the overview, one kind): each would freeze the game again, so it waits for the owner's word.
**Built in 0.103.0** (below).

### Browsing with the game frozen (built 27 Nov 2026, 0.103.0)

**The owner's choice** (27 Nov 2026, of building it, setting it aside for a larger page file, or both: "Build frozen overview +
kinds"). One card starts a frozen session in place of a held snapshot; then each view is one frozen read through the game's tools
(`look`, `look-kind` and `look-check`, each with `--freeze`, phobos-modkit 1.135.0), answered in the held snapshot's shape so the
same views show it. A view already read is shown again from memory. Nothing is held, so an address means nothing after its read:
no object view, no holders, no "why", and only a kind's first page.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what is in memory, by kind and by owner, on a machine with no room for a snapshot |
| What does it stop them doing? | Playing while each view is read: about half a minute each, two minutes at most |
| How does it change the way they work? | The Explorer works without a larger page file, its deeper views apart |
| What outside it notices? | The game, frozen once a view and let go; nothing in it is changed |

**Games:** any game whose tools offer `look` and `look-kind` on the `look-inside` surface; RimWorld today. **Agent choices, owner to
revise:** no card per view after the first (the first card says every view freezes the game), the key **B**, and **Stop browsing**
on **Q**.

### The checks on each new save (built 26 Nov 2026, 0.101.0)

**The owner's choice** (26 Nov 2026, "#1 through #3" of the ways offered to improve the test automation; phobos-rimworld's
`docs/development/test-automation.md`, "Round two"): the save checks run by themselves, so a state the rules say should never be is
found the morning it begins. (The HEMTT's 975 steel sat in every save for a day because nobody ran the check.) The kit's manifest
marks a report that counts what waits on the person with `waits` (kit 1.129.0); the host reads that count from the report's data
(`reports::waits_of`), and the page list's scan runs each such report, one at a time, keeping its count (`watched.svelte.ts`).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Learn that their newest save holds a state their mods should never be in without running anything: a number beside Reports, a count beside the report, a note on Home leading to it |
| What does it stop them doing? | Nothing; the report only reads, as it did on a press |
| How does it change the way they work? | Saving while playing is enough: the next look at the Companion checks that save |
| What outside the thing notices? | Nothing in the game: it reads a copy of the save. The kit indexes a new save once (a few seconds), in its own cache |

**Games:** any game whose tools mark a report with `waits`; RimWorld's save checks today. Phobos Ostranauts has none, so no number
and no note. **Owner's choice** (Decisions page, 26 Nov 2026: "At each scan"): the checks run at each scan, never the moment a save
is written, so they never take processor time from the game while it is played. **Agent choices, owner to revise:** faults and
things worth a look counted together; the note's words and its place on Home, under the mod list's. **Risk (agent's grade): none**: nothing is written but the kit's index.

## Safe copies on Home (built 21 Nov 2026, 0.42.0)

**Moved to a page of its own in 0.95.0** (the owner's answer on the Decisions page, "A page of its own"; its key **Shift+B** by
card, 25 Nov 2026, after Shift+K proved to be the Picks page's). Home keeps one line, Safe copies wait, while something waits.

**The owner's request** (21 Nov 2026: "backup functionality for our training sets, models, etc. ... within Companion"), after the
first style model of their own art took 158 minutes of the graphics card. The tool, its rules and the owner's answers (the name
"safe copies", the places: a local disk and a private repository; files made from a game's own on the local disk only) are in
phobos-modkit's `docs/safe-copies.md` and phobos-rimworld's `docs/development/art-backups-handoff.md`.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See at a glance whether what cannot be made again is copied, changed since its copy, or never copied, at each place copies go; copy it now; check every copy is whole |
| What does it stop them doing? | Losing a training to a failed drive without knowing it was never copied; sending anything made from a game's files to a shared place (the kit refuses, and the card says "Not kept here") |
| How does it change the way they work? | Copies happen after every night of art work by themselves; Home says when something waits, and one press catches up at any time, even mid-game (no graphics card) |
| What outside it notices? | Copy now pushes to the private repository the owner chose, and reads and writes the disks. Nothing else |

**Agent choice:** no second yes on Copy now, since it never deletes or replaces at the source and the owner chose automatic pushes.

**0.43.0** (the owner's go of 22 Nov 2026 for the follow-ups): a copy not sent to the repository stays said until it is sent;
**Restore…** on each row (Windows' picker, then a yes on the card, then Replace older files offered if anything differed; a newer
file is never replaced from here); and **Kept, no longer copied** with **Let go…** (a yes on the card first). Agent choices: the
yes is on the card, not a dialog; Restore takes the plain-folder copy; one copy at a time is let go, never all at once from here.

**0.44.0, every game** (the owner, 22 Nov 2026: "work across as many individual games and their mods from the get go, or with
lesser follow-up at the very least"; kit 1.71.0 and the shared rule `rules/safe-copies.md`): a game's own files, its saves and
settings, are listed once for the game in any repository on the owner's list (the kit keeps the owner's: RimWorld, Ostranauts,
Kenshi, Project Zomboid), and that list shows on the game's Home under "The game's own files". A save that is a folder is kept and
let go whole. **The daily run** is one Windows scheduled task of the owner's own, "D'thorga Safe Copies", and nothing else. Agent
choices: the times offered (03:00, 09:00, 13:00, 19:00); a press sets the run with no second yes, since it only copies and is
undone with Turn off.

**Agent choices, owner to revise:** the card's place on Home (asked on the Decisions page, lean Home), below the records note; the
words "Ours", "Made from a game's files" and "Not kept here"; no keys of its own; and that it shows for every game, saying "none
listed" where a repository lists nothing.

## Mod list (built 22 Nov 2026, 0.45.0)

**The owner's request** (22 Nov 2026): after RimSort said only "1 missing mod" for RimMarket's Hospitality patch, which its author
had taken off the Workshop: "We actually should have our own, third-party, mod managing", "just something like RimSort does". The
first step of the program's own mod manager. The tool is phobos-modkit's `mod-list` (`docs/mod-list.md` there).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what is wrong with each list of active mods and why: a missing mod's likeliest reason (taken off the Workshop, no longer subscribed, download unfinished, folder gone), who needs it, and a clue when another mod now does its job; needs, order, clashes, a mod listed twice, early warnings from Steam, game versions. Make the change offered with one press and a yes; undo it |
| What does it stop them doing? | Changing a list while the game or RimSort is open (either would write over it); undoing over changes saved since; any change without a backup |
| How does it change the way they work? | A missing-mod complaint is answered with a name and a reason in Companion, not a hunt; Home says when a list has problems, so nothing needs remembering |
| What outside it notices? | The game's own list file (ModsConfig.xml; Project Zomboid's default.txt and each save's mods.txt), so the game and RimSort see the change; Steam's public Workshop API is asked which items still exist; the history log records each change. Nothing else |

**Risk (agent's grade, owner to confirm): low.** What can be lost: one list's order or entries, never a mod's files or a save. One
entry at a time, after a yes, with a byte-for-byte backup and Undo; refused while the game runs. So, by the shared rule, no setting
to switch it off; it never acts unless pressed.

**0.46.0, Edit the list** (step 2; the owner's choices of 22 Nov 2026 on question cards: **each change saved at once**; moving by
**Move up/Move down, a place typed, and Move… then Put it at** (both ways); **on the Mod list page**, as a second view; **a search box
with filters**). What it lets the person do: switch any mod on or off and put it anywhere in the load order from the keyboard,
without RimSort. What it stops: a change while the game or RimSort is open; losing a list (a backup before every press). How it
changes the way they work: one press per change, undone one at a time. What outside notices: the game's list file, as before.
**Risk (agent's grade): low**, as before. Agent choices: 40 rows a page; a switched-on mod goes just before the first that needs
it, else last; Put it at takes the place number of the row pressed.

**0.47.0, Sort, and moving freely** (step 3; the owner, 22 Nov 2026: "Start the sorter now and we also need to have the ability
to move mods around more freely, right now it's too restrictive and asks too much of the user ... neaten/tidy things up ... some
extra colours/shades ... as appropriate to each theme"). The owner's choices on question cards: moving by **carrying with the keys,
putting beside a mod found by name, several at once, and dragging too**; the sorter **both ways, chosen at the press** (fewest
moves, or a full re-sort); **your rules from RimSort read as they are, plus new ones kept by the tools**; **shades worked out from
each theme**, not new theme roles.

- What it lets the person do: put any number of mods anywhere in a few keys (Enter, arrows, Enter) or by typing a neighbour's name;
  sort the list without RimSort, seeing every move and whose rule asked for it first; keep rules of their own without RimSort's
  mouse-heavy editor.
- What it stops: a sort written unseen (only **Use this order** writes); a loop of rules stopping the sort (its weakest rule is set
  aside and named, where RimSort refuses); RimSort's files being changed (only read).
- How it changes the way they work: the list is one scroll, chosen mods stay chosen across moves, and the row buttons of 0.46.0
  give way to one bar of actions for the chosen; several mods moved together are one change and one undo.
- What outside notices: the game's list file, as before, and the tools' own `rules.json`; RimSort keeps its own rules untouched.
- **Risk (agent's grade): low.** A sort can move many mods at once, but nothing is written before the press, a backup comes first,
  and one Undo restores the whole list. No setting: the owner chose each change by its own press.
- Agent choices, owner to revise: strength order for loops (yours, own, needs, community); "at the top" never above the game's own
  unless a rule puts it there; the full re-sort puts the game's own first, then by name; the first 60 moves shown; at most 500 mods
  in one change; shades at 14 % of a role over the raised surface (every built-in theme reads at 4.85:1 or better); the carry keys
  are the list's own, not new page shortcuts, since nearly every single key is taken; filters wait while mods are carried.
- Seen on the owner's list (read only): the fewest-moves sort finds 2 moves on a list RimSort sorted, both "load at the top" rules
  RimSort reads more loosely (XML Extensions up to just after the expansions; Vehicle Framework up to just after the Vanilla
  Expanded Framework).

**0.48.0, Saved lists** (step 4; the owner, 22 Nov 2026: "Start step 4, saved lists"). The owner's choices on question cards:
lists **saved by name, from each save's own mods, RimSort's history and files**; loading **shows the difference, then a yes**;
mods not on this PC are **left out, named with why, and offered in Steam**; and a copy **kept at each game start** (the owner chose
this over leaning on the change backups).

- What it lets the person do: keep lists by name and go back to any of them, to the list any save was played with, or to any of
  RimSort's; share a list as the game's own `.rml`; see before loading what would switch on, off and move, and what is missing.
- What it stops: a list loaded unseen (only **Use this list** writes); a list half-loaded with mods that are not there (they are
  left out and named); a save or RimSort's files being changed (only read).
- How it changes the way they work: setting up a colony's mods again is one press after a look, not a rebuild in RimSort; a
  missing mod leads straight to Steam, and loading again after subscribing adds it.
- What outside notices: the game's list file, as before; the tools' own `lists/` and `kept/` folders; a written `.rml` the game's
  own mod menu reads.
- **Risk (agent's grade): low.** A load can change the whole list at once, but nothing is written before the press, a backup comes
  first, and one Undo restores it. No setting: each load is the owner's own press. The copy kept at each start writes only into the
  Companion's own folder.
- Agent choices, owner to revise: what counts as a game start, and keeping the copy only when the list is unchanged two minutes
  after the game last wrote its log; kept copies are never deleted (about 15 KB each); 8 lists shown per source; a save's Steam
  numbers are taken only for Workshop items (missing mods from saves offer **Find on the Workshop** by name); exported files are
  `.rml`, offered under the list's name.
- Seen on the owner's PC (read only): 46 saves and 100 RimSort lists, read in 0.2 s.

**0.49.0, Subscribing through Steam** (step 5; the owner, 22 Nov 2026: "Start step 5, subscribing through Steam"). The owner's
choices on question cards: **through the running Steam client, at once**, by borrowing the game's own Steam library (as RimSort
does); **Subscribe** beside missing mods on What's wrong and in Saved lists, **a box for a Workshop link or number**, and
**Unsubscribe** in Edit the list; unsubscribing **asks first and switches the mods off**; **a bar while Steam downloads, then an
offer**.

- What it lets the person do: get a missing mod back, or one from a pasted link, with one press and see it arrive; let go of
  Workshop mods without opening Steam's pages; all from the keyboard.
- What it stops: an unsubscribe without a yes; a list left naming mods whose files Steam deleted (they are switched off first);
  a change while the game or RimSort runs (unsubscribe waits like any list change).
- How it changes the way they work: Open in Steam stays for reading a mod's page; subscribing no longer needs it.
- What outside notices: **Steam** (the subscription, the download, and the person shown as playing the game for the seconds a
  press takes); the game's list file (switched off before an unsubscribe).
- **Risk (agent's grade): moderate for Unsubscribe** (Steam deletes the files; a backup of the list and a yes first, and the files
  come back by subscribing again), **low for Subscribe** (only adds). No setting: each is the owner's own press.
- Agent choices, owner to revise: downloads waited for up to 15 minutes; at most 500 items a press; each call waited for up to
  30 s; success read back from Steam's own item state.
- **Never run against a real Steam client by an agent**: agents never subscribe on the owner's account, so the Steamworks calls meet Steam
  first on the owner's own press.

**The manager's next steps** (owner's choices, 22 Nov 2026): with subscribing built, RimSort can retire; each further step gets
its own design record.

**Agent choices, owner to revise:** the page's place in the bar (after Mods) and its key (**S**); Ask Steam too on by default on
the page (about 9 s with 400 mods) and off for Home's note; the version notes folded behind a button; the clue's minimum word length
(5 letters) and the words it ignores ("patch", "compatibility", "framework" and the like); a missing mod never seen by a check is
named by its id only. Checked on the owner's RimWorld (407 mods) and Project Zomboid lists.

## Pictures and sounds in the code viewer (built 22 Nov 2026, 0.50.0)

**The owner's request** (22 Nov 2026, of the code behind Vehicles 0.105.2, whose whole point was thin stray lines taken off truck
armour pictures, shown only as "a picture ... nothing to show line by line"): "We should support the ability to display multimedia
in parts like this". **The owner's choices on question cards:** pictures, sounds **and DDS textures** in the first version; all four
ways to compare a picture (side by side, flicking, what changed marked, zoom and backdrop buttons); for a sound, players,
spectrograms, waveform and loudness, **and the "whine alone" copy**; for anything else, its kind and sizes in words, **Save a copy of
either side** and **Open with its own program**.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See a changed picture or texture before and after, flick between them in one place, see every changed pixel marked and counted, at a zoom and on a ground of their choosing; play a changed sound's two versions and see each one's spectrogram, waveform, loudness, peak, highs and any steady whine, and hear that whine moved down to where ears hear well; save either version of any file, or open it with its own program |
| What does it stop them doing? | Opening a program, or a kind the kit does not know, with its own program (it could run something); drawing a picture larger than 8,192 pixels a side |
| How does it change the way they work? | A change to art or sound is checked in the viewer that shows its code, instead of digging both versions out of git by hand. A sound is judged by sight as well as by ear, which matters to anyone who cannot hear the highest frequencies |
| What outside it notices? | Save a copy writes one file where the person chose in Windows' Save dialog. Open with its own program writes a copy into this program's own folder (`opened-copies`, let go after a day) and asks the system to open it |

**Checked on more than one game:** the kit on phobos-rimworld (30 pictures in one commit) and phobos-ostranauts (4 sounds).

**Agent choices, owner to revise:** the keys **Z** (flick or choose the other sound), **Y** (play or stop) and **=** (zoom); the
dimmed level (30 %) and the accent colour for marks; checks as the first backdrop; the 8,192-pixel limit; 48 kHz for measuring; the
spectrogram's linear frequency scale, 90 dB range and theme-made ramp, with marks at 4 kHz and 15 kHz; a day before an opened copy
is let go; **a band more than 80 dB under the sound's loudest part is held at that floor in the whine search** (a sound with nothing
above 4 kHz showed a false whine 60 dB proud; holding silent bands at a floor, as ffmpeg's -91 dB does for the review tool, finds the
same 13.5 kHz whine the review tool finds in Ostranauts' washer pump loop, at 14.1 dB to its 12.8).

**Seen on screen (the owner's screenshot, 22 Nov 2026):** a new picture drawn, with its size and its two copy buttons. **That
screenshot showed Fit fitting the width alone**, cutting off the bottom of a 128 × 128 icon, so **0.52.0** fits the whole picture
in its frame (the owner's yes on a card): no taller than half the window (agent default), enlarged by a whole number when small,
shrunk when large.

## Pictures and sounds beyond the code viewer (built 23 Nov 2026, 0.53.0)

**The owner's request** (23 Nov 2026): "Can we introduce these new features anywhere else?" **The owner's choices on question
cards:** all four smaller places (the Mods page before installing, repositories with no changelog, the Mod list's previews,
screenshots), the encoded texture check, the picks page as a design first ([picks-page.md](picks-page.md)), one batch and one
version.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Compare a changed picture or sound installed now with the repository's copy or a backup before installing or going back; compare each of a mod's pictures with the encoded texture the game loads; reach the commits, textures and models of a repository that keeps no changelog; know a mod by its picture on Edit the list; compare two screenshots, flicked or with what changed marked |
| What does it stop them doing? | Nothing they could do before. A picture or sound is handed over only when a page's own answer named it |
| How does it change the way they work? | Art changes are judged where the install is decided, and encoding is checked by eye rather than by date alone. Workers & Resources' 208 DDS textures can be seen for the first time |
| What outside it notices? | Nothing: everything only reads |

**Why a tolerance:** on the owner's armour kits 66 to 80 % of pixels differ after encoding, 0.5 % by more than 16 levels, 0.1 % by
more than 32; the owner's screenshot of 23 Nov showed the need in the code viewer too (tanks exported again marked 92,971 pixels for
a pale line round their edges). **Games:** the Mods page and texture pairs serve RimWorld; commits any repository (checked on
Workers & Resources, 45 commits); previews RimWorld and Project Zomboid; screenshots any game with a Steam screenshots folder.

**Agent choices, owner to revise:** five newest backups offered to compare with; twelve texture pairs a page and twenty commits a
page; 16 levels to start for encoded textures and Exact elsewhere; **The mod in focus** always shown at one height above the lists
(it first appeared only once a mod had focus, which moved the list between a press and its release so the click landed on another
mod, found by the browser tests); compare with the screenshot just before or after, not any one.

**Seen on screen (the owner's screenshot, 23 Nov 2026):** What changed marking the Bulk Tanker's re-exported tanks at 1×.

## Picks (built 23 Nov 2026, 0.55.0)

**The owner's request** (23 Nov 2026): "Go ahead and build the picks page", designed first in [picks-page.md](picks-page.md),
whose three questions the owner answered that day: picks from a file each repository keeps, a pick kept as an answer, and keys that
may repeat where never on screen together or be held with Shift, Ctrl or Alt.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Pick among an art tool's tries on one page, each against the one in use, flicked, with what changed marked, at game size on the game's grounds, or hear a sound's tries measured; say none will do, with words; change a pick until it is applied |
| What does it stop them doing? | Nothing: cards in a conversation still work for a session without the Companion |
| How does it change the way they work? | A batch of picks becomes one sitting at their own pace, keyboard first, instead of links and one question card each in a conversation (where the dialog hid the links) |
| What outside it notices? | The repository's art records, once a session applies the pick |

**Games:** any repository with a picks file; offered today by phobos-rimworld's art tools, and a next game's tools offer with the
kit's `picks offer`. **Agent choices, owner to revise:** **Shift + P** for the page, **Shift + J/K**, **Ctrl + Enter** and
**Shift + N**; the page under Tools after Decisions, shown with the features for agent sessions; the next waiting pick opening after
a press; every try drawn 128 pixels square on the first ground; a pick's words optional, even for none of these.

## Picks made easier to compare (built 23 Nov 2026, 0.57.0)

**The owner's request** (23 Nov 2026): settings "remembered between each pick", and whether the compare tool belongs on Picks
"in an altered form": both forms offered on a card were chosen. Then (0.58.0) "save the view settings between sessions too".

**Agent choices, owner to revise:** marks for loose bits offered everywhere a picture is compared, not only on Picks (ported from
phobos-rimworld's `edge_check.py`, its thresholds naming no game); one accent colour for every kind of mark, the kinds told apart by
the counts in words.

## Going online, slice 1: gate lights and the switches (built 23 Nov 2026, 0.61.0)

**The owner's request** (23 Nov 2026): O2 to O4 of `later.md` together, designed in [online.md](online.md) with their four answers;
calls "on for listed repositories with a setting to disable otherwise, with applicable warnings of severe loss of functionality".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See on Home whether each repository's last push passed its checks on GitHub, with commits not pushed and files changed; see a nightly run that stopped; switch each kind of online call off, told first what it costs |
| What does it stop them doing? | Nothing; a switch off stops only that kind of call |
| How does it change the way they work? | A failed check is seen at the next look at Home, not days later on GitHub |
| What outside the thing notices? | Nobody: GitHub sees a keyless request naming a public repository |

**Agent choices, owner to revise:** the panel's name "Checks on GitHub"; the kind's name "Gate lights"; a nightly run counted late
after two days; a press asking again after a minute; off meaning no call even on a press. **Risk (agent's grade): low**; nothing
of the person's is changed or sent.

## Going online, slice 2: the nightly watch (built 23 Nov 2026, 0.63.0)

**The owner's request**: O3 of [online.md](online.md), with their answer "a results branch", written only when the result changes.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See on Home, before an update arrives, which commits in other authors' public source touch a method their code names, with the line of theirs that names it |
| What does it stop them doing? | Nothing; switching Nightly watch off stops only the reading |
| How does it change the way they work? | The look happens each night on GitHub's machine, with the PC off; a fix can be ready before the update lands |
| What outside the thing notices? | Nobody is told: the results branch is public, and GitHub runs the job |

**Agent choices, owner to revise:** the panel's name "Their code changed"; ten findings shown before "and N more"; 30 days looked
back; 16:17 UTC. **Risk (agent's grade): low.** Slices 3 and 4 (known problems, report links) are recorded in
[online.md](online.md).

## The pages down the left, and tabs (built 23 Nov 2026, 0.66.0)

**The owner's request** (23 Nov 2026): "clean-up the settings page and perhaps others too, where there's just a huuuuuuuge vertical
trail of information", with tabs proposed, and "the main-menu at the top, which I also want to declutter somehow". Shown first as a
mock-up (a private claude.ai page). **Owner's choices, by card:** the pages down the left, the games as a picker in the top bar;
tabs across the page; Settings, Mods and About this round (Home's two columns not chosen); ; and ' to step and Alt + a number to
jump; counts only for what waits on you; the list's rows 40 px; each game's last worked date in the picker and on Home.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Find a page in one list, each with its key; see from the list what waits on them; reach one part of Settings, Mods or About without scrolling past the rest, by press, key or address |
| What does it stop them doing? | Seeing every part of those pages in one scroll: a part is one press away. The games column, always in sight until now, is one press away in the picker, and on Home |
| How does it change the way they work? | One bar on top where there were two; a part of a page is a place of its own, so Back, Go to anything and a copied address reach it |
| What outside the thing notices? | Nothing outside the window: it only moves what is shown |

**Agent choices, owner to revise:** the tabs' names and order; which counts the Tests page gives (the "seen" shelf only); the right
column (where the page's information comes from, the colours' key, the tools found) kept as it was, since the mock-up left it out
but nobody asked for it to go; the page list 224 px wide. **The list's 40 px rows** are the owner's choice, below the 44 px rule
for a control; AGENTS.md says so beside the rule. **Risk (agent's grade): none**: nothing is written.

## Scans for the page list's numbers (built 23 Nov 2026, 0.67.0)

**The owner's request** (23 Nov 2026, on seeing 0.66.0): "do a scan after updating to see if a sort is needed and then, perhaps
display some sort of sign/figure next to Mod List on the left? If there are other scans we need to do as well you can think of,
then feel free to suggest them!" **Owner's choices, by card:** Mod list counts faults plus sort moves; and all four scans offered:
Mods' things to do, Logs' new errors, Mods' updates that touch ours, and a mark beside About for a newer version.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See from any page that the mod list wants sorting or has a fault, that the last change brought new errors, that something is to do before playing, or that a newer Companion waits |
| What does it stop them doing? | Nothing: the scans only read, and no number is ever a reason anything is refused |
| How does it change the way they work? | No need to open a page to learn whether it has anything for them; after an update, coming back to the window is enough |
| What outside the thing notices? | Nothing: no file is written. The activity strip shows each reading while it runs |

**Agent choices, owner to revise:** the five minutes before a scan is stale; the first list a check names is the one a sort is
previewed for; the Mod list check is asked without Steam (no call to the internet); a scan's readings show in the activity strip
like any other. **Risk (agent's grade): none**: nothing is written.

## Publish (built 23 Nov 2026, 0.69.0)

**The owner's request** (23 Nov 2026): Ostranauts' Workshop publishing scripts brought "over to the Companion now, especially in a
visual way for the user to modify and upload their mods easily", and "The Steam Workshop uploader should be genericized as far as
is possible". The owner's card answers and the design are in [publishing.md](publishing.md); the tool is phobos-modkit's
`steam-publish` (1.97.0 to 1.101.0).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See every mod's Workshop state for any game; edit its Workshop page beside Steam's look; read the exact change note; prepare, upload privately, make public, update every waiting item and read Steam back, from buttons and keys |
| What does it stop them doing? | Uploading without a yes; going public without a second; uploading while the setting is off or the kit no longer calls it the owner's to press; saving a page with problems; any upload wider than private from uncommitted work, a second create, or a version already sent (the kit's rules) |
| How does it change the way they work? | No console or password on the default route; one card shows the next step; the changelog's Released date comes from Steam, not by hand |
| What outside it notices? | Steam (the item and every subscriber); the repository (page, release notes, catalogue, the game's ID file, the changelog); Home's note |

**Risk (agent's grade, owner confirmed the default on 23 Nov 2026): moderate.** A broken version can reach players, and public is
not undone by a press; never sudden (private first, two yeses for public). **Workshop uploads** (Settings, Publishing) starts on.

## Finishing the update check's loop (built 27 Nov 2026, 0.104.0)

**The owner's request** (27 Nov 2026): "What can we do to integrate more of the toolkit with the Companion and its UI?" The agent
measured the kit's manifest against the program (186 of 212 reports reachable) and offered four steps; the owner chose all four,
this first. That day an agent had to edit a JSON file to mark eight temporary patches reviewed, an 8-day-old patched-Defs file
went unnoticed, and the program's own kit was behind the repository's.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Mark a touched temporary patch as read with **I've read it**, and take it back with **Undo**; see when the check's kit or patched-Defs file is older than what it checks, and how to refresh the file |
| What does it stop them doing? | Nothing: a mark names one build, so a newer one asks again |
| How does it change the way they work? | No agent or file editing to quiet a row already read; a stale answer says so instead of looking clean |
| What outside it notices? | The kit's update check, in the program or a session (the mark is in the program's folder, which the kit reads) |

**Risk: low (agent's grade).** A mark only hides a row until its mod's next build. **Agent choices, owner to revise:** marks kept
in the program's folder rather than the repository (as picks and decisions are, so the program never writes a repository); no
second yes before marking, since Undo is beside it.

## Home notices after a crash (built 27 Nov 2026, 0.105.0)

**The owner's request** (27 Nov 2026), the second of four steps chosen together: "Home notices by itself". The owner has had
sudden power cuts since 25 Oct 2026, and a zero-filled file is silent until a program trips over it.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which programs crashed since they last looked, open why, and learn what a crash or power cut left filled with zeros without remembering to ask |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No command to remember after a power cut: Home looks once, by itself, and says what it found and what puts it right |
| What outside it notices? | Windows' own records only; nothing is changed |

**Risk: low (agent's grade).** It only reads; the look reads the disk for about two minutes, once per crash. **Agent choices,
owner to revise:** the look runs by itself only after Windows recorded an unexpected shutdown (a half-hourly look would read the
disk for two minutes each time); crashes from the last week show before any was seen; WebView2's cache is left out of the look
(its spare metrics file is zeros by design, and the first look reported it).

**Put back (0.123.0; the owner's answer on the Decisions page, 29 Nov 2026):** the question as put, the answer first:

- **Chosen: "A Put back button, after a yes".** Only files the look named that git keeps; any change since the last commit was
  lost to the crash already. As built: the kit's `zeroed restore --apply` re-checks each file and writes back only those still
  filled with zeros that git keeps; Home asks first, then says what was put back. **Not built from the option's detail:
  "refused while the game runs"**: Put back writes only files inside the repositories, which the game never holds open, and the
  program has no generic way yet to tell which game's program to wait for; the owner can ask for it.
- Keep it to words: the note says what puts each right; an agent session or the command line puts it back.

**A Workshop folder that has gone (0.190.0; phobos-modkit 1.268.0; the owner's request of 16 Dec 2026).** On 15 Dec 2026 a breaker
cut at 20:26 led Steam, when it started again at 20:35, to delete all of RimWorld's Workshop folder and its record of it; the look
said nothing, as it opens only files that are there. The kit's look now counts each listed game's Workshop mods, and Home shows a
note per game, with what is missing and how the mods come back (Steam's download; the safe copies' restore into a new folder). It
only reads.

**The restore button (0.191.0; the owner's answer on the Decisions page, 16 Dec 2026), the question as put, the answer first:**

- **Chosen: "Yes: restore straight into the Workshop folder, on my press and yes".** As built: the kit's `safe-copies
  restore-workshop --game G --apply` (1.269.0), the one game folder the kit's safety rules let the safe copies write; on the note's
  **Restore the … mods from your safe copies…** and a yes naming the game and its number of mods. Refused while Steam runs; a file
  that differs from the copy is left and counted; nothing is deleted. **Not built from the agent's "why"**: keeping Steam's record
  file (`appworkshop_<app id>.acf`) in the safe copies, so a restore could bring it back too; the card says Steam may still download
  again or remove mods it has no record of. The owner can ask for it.
- Restore into a new folder beside it; the owner moves them in.
- No button: Steam's download is enough. **For every game**: the kit's row per game
(`STEAM_WORKSHOPS`) names RimWorld, Project Zomboid, Kenshi and Ostranauts today; a game without a row is never looked at, and a
Workshop game outside Steam would need a reader of its own. **Agent choices, owner to revise:** a folder counts as emptied at half
of what Steam's record or the last safe copy lists, and at least five fewer; a game shows only when something says it had Workshop
mods (Steam's record, the safe copies, or a subscription in Steam's Workshop log); the look runs once per cut as before, so a folder
Steam deletes after it is not seen until the next look.

## Look up one definition (built 27 Nov 2026, 0.106.0)

**The owner's request** (27 Nov 2026), the third of four steps chosen together: "Look up a Def page". The question behind the
C-17 warning that day was "who adds `modExtensions` to this Def?", which only an agent's command line could answer.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Type a definition's name and see who defines and patches it, it as written with its parents, and it as the game reads it |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No command line or agent to see a definition, or what patches did to it |
| What outside it notices? | Nothing: it only reads |

**Risk: none (agent's grade).** **Agent choices, owner to revise:** a tab on Reports rather than a page of its own, since a
23rd page would push the page list past the 940 px window the owner sized its rows for; found by the kit's new `definitions`
surface, so another game's look-up can serve the same tab. Building it found two faults in the kit's `rimworld-defs patched`
(fixed in 1.140.0).

## What players say on the Mod list (built 27 Nov 2026, 0.107.0)

**The owner's request** (27 Nov 2026), the last of four steps chosen together: "Workshop research on Mod list", so that "is this
mod abandoned?" is a press instead of a script (phobos-rimworld's rule: read a mod's latest player comments before suggesting it).

| Question | Answer |
| --- | --- |
| What does it let the person do? | See a Workshop mod's last update, the newest comments that mention problems, and the author's latest replies, from the mod in focus |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No browser trip or script before trusting a mod, or judging whether its author is still about |
| What outside it notices? | Steam's public pages are asked, keyless; nothing is sent about the person |

**Risk: none (agent's grade).** **Agent choices, owner to revise:** under the existing **Workshop pages** switch (now also
steamcommunity.com) rather than a new kind; a dialog over the window, since the preview panel keeps one height so the list never
moves under the pointer.

### The game and its DLCs: Steam's reviews (built 28 Nov 2026, 0.111.0, R5)

**The owner's request** (27 Nov 2026): "We can still have 'what players say' for the actual vanilla game itself and the DLCs,
it'll just be reviews instead." The same **What players say** button on a game mod (the game itself and each DLC) reads the kit's
game-free `steam-reviews` (1.143.0): how many recommend it, all time and in the last 30 days, and for the game the newest reviews,
those that do not recommend it first, reviewers' names left out.

**Engine limits found (observed 27 Nov 2026):** Steam's JSON reviews feed (`appreviews`) now sends every request to its front page,
so the kit reads the store's review histogram and the community page's review cards, as a browser does. A DLC keeps no review
cards there, so a DLC shows its counts alone and says so.

**Risk: none (agent's grade).** **Agent choices, owner to revise:** the same Workshop pages switch (now also
store.steampowered.com) rather than a new kind; the DLC found by every word of the mod's name in the DLC's Steam name, a name
matching none reading the game itself; 50 newest reviews read (about 4 seconds), 8 that do not recommend it shown and 3 that do.
**For a next game:** nothing more than its Steam app ID in the games list.

## Workshop updates waiting (built 28 Nov 2026, kit 1.147.0, 0.114.0; M6d)

**The owner's choice** (card, 28 Nov 2026): "Workshop updates waiting", the last piece of retiring RimSort. What's wrong now opens with
the Workshop mods Steam has not brought up to date, read from Steam's own record of them, and **Fetch them again**.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which mods Steam holds an update for, or never finished downloading; ask Steam for them now |
| What does it stop them doing? | Nothing; Fetch them again is refused while the game runs |
| How does it change the way they work? | No trip to RimSort or Steam's Workshop page to find a stuck or waiting mod |
| What outside it notices? | The Steam client, asked as the game to download the named items, on the press only |

**Observed (28 Nov 2026):** Steam's record (`appworkshop_294100.acf`) keeps each item's files on disk beside the newest version it
knows; with the owner's game running it named two mods with a newer version waiting (Fortified Features Framework and The Dead
Man's Switch - Expedition) and none downloading. Reading it needs no login; the record's account fields are never read out.
**Never run against a real Steam client by an agent:** Fetch them again uses the same Steamworks session as subscribing, which agents never run
on the owner's account; its first real use is the owner's press.

**Risk: none (agent's grade).** **Agent choices, owner to revise:** one button for every item shown; the panel only when something
is not up to date; Steam's holding updates while the game runs is said as its usual behaviour, not confirmed. **For a next game:**
its Steam app ID; the record is Steam's own for every game.

## todds without RimSort, and Start the game (built 28 Nov 2026, kit 1.145.0 and 1.146.0, 0.113.0; M6b and M6c)

**The owner's choices** (card, 28 Nov 2026): "todds without RimSort" and "Save and start the game", the second and third pieces of
retiring RimSort.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Encode textures with their own copy of todds; start the game from the Mod list, saving first |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No trip to RimSort or Steam's library to play after changing the list |
| What outside it notices? | The Steam client, which starts the game as from its library, with its own launch options |

**Observed (28 Nov 2026):** todds 0.4.1's Windows release is byte for byte the todds.exe RimSort ships (SHA-256 9b27def7...), and the
project is archived (MPL-2.0), so nothing newer is coming. The kit looks for todds on the PATH, then in
`%LOCALAPPDATA%\Programs\todds`, then in RimSort's install; Setup's fetch commands may start only winget, dotnet or pkexec, and todds is
on none, so it is put in place by hand (the owner). `mod-list start` refused while the owner's game was running.

**Risk: none (agent's grade).** **Agent choices, owner to revise:** Start sits on Edit the list's bar beside Save, reading **Save and
start** when changes wait; it stays pressable while RimSort is open unless changes wait (Save is refused then); the place for todds
on its own. **For a next game:** its Steam app ID (Start) and, where it has one, its texture encoder as a `PROGRAMS` row.

## The community lists and your rules, without RimSort (built 28 Nov 2026, 0.112.0, M6a)

**The owner's choice** (card, 28 Nov 2026, "Own data + your rules"): the first piece of retiring RimSort. The sorter and What's wrong
read four lists RimSort clones from GitHub (the community's load-order rules, the Steam Workshop database, No Version Warning, Use
This Instead) and the owner's rules made in RimSort; with RimSort gone they would go stale, and the rules would be lost.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Keep their sort and checks current with no RimSort; see how old each list is and whose copy is read; keep their RimSort rules as their own |
| What does it stop them doing? | Nothing: while RimSort is still there, whichever copy is newer is read |
| How does it change the way they work? | Nothing to remember: stale lists are fetched when the Mod list opens; one press brings the rules over |
| What outside it notices? | GitHub's raw file server is asked for public files, keyless, under the new **Community lists** switch |

**Observed (28 Nov 2026):** the first fetch of all four took about 8 seconds (the Workshop database is about 50 MB); again, all
unchanged by ETag, under 2. RimSort's copy of the Workshop database was 40 days old. With the newer lists the owner's list still
sorted with nothing moved, and Use This Instead grew from 2,846 replacements to 2,883. 18 of the owner's RimSort rules would come over.

**Risk: none (agent's grade).** **Agent choices, owner to revise:** a list counts as stale after 7 days; stale lists fetched once a
run when the Mod list opens, before its first check; a new Going online kind, Community lists, on by default; Bring them over
without a yes (it only adds to the owner's rules, each can be taken away, and RimSort's file is never changed); RimSort's copy of
the rules stops being read once brought over, until it changes there. **For a next game:** its lists as `Database` rows in its
kit adapter; nothing in the Companion.

## The Mod list's Edit the list, rebuilt (built 27 Nov 2026, 0.108.0)

**The owner's request** (27 Nov 2026): "The mod list page needs a total redo in my opinion and we need to take lessons from
RimSort ... how the players move mods around and how mods are displayed. Right now, we are asking way too much of them." Their
choices by card: "Sort first, then screen" (the sort came first, 0.107.2) and "Hold until Save".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Move and switch mods freely, as in RimSort (two lists, a filter each, drag, Ctrl and Shift choosing, double-click), see each mod's warnings change as they go, and write once with Save |
| What does it stop them doing? | Writing a half-finished list by accident: nothing reaches the game until Save; Save refuses a list the game or another manager changed meanwhile |
| How does it change the way they work? | No carry mode, find-to-place or place numbers to learn; one Save instead of a backup per move |
| What outside it notices? | The game's list of active mods, on Save only; the kit's backups and history log |

**Risk (agent's grade): low.** Save keeps a backup and Go back on the last change undoes it. **Agent choices, owner to revise:**
rows warn from the mod's own files only (the full check runs after Save); a switched-on mod goes before the first that needs it,
else last; unsaved changes last for the run of the program, not across restarts.

## Home in three tabs (built 27 Nov 2026, 0.109.0)

**The owner's request** (27 Nov 2026): "We might have to start putting things under tabs within the Home page, as it is getting
quite long", and "Is there anything you can suggest that can be merged ... to tidy-up the aesthetics". Their choice by card:
"Inbox + 2 tabs". Home had about 22 panels, a dozen of them one-line notes each drawing a box of its own.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See everything that needs them in one short list, first; reach recent work and the repositories' state a tab away |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No scrolling past a dozen boxes to find what waits; "Nothing needs you right now" when nothing does |
| What outside it notices? | Nothing: it only reads |

**Risk: none (agent's grade).** **Agent choices, owner to revise:** your games moved to Recent work (the game picker at the top
of the window still switches games); safe copies are a card on Repositories, not a row; a clean look after a crash adds no row;
the count on the tab is the last one seen while Needs you was open.

**What was left, and by whom (0.169.0; the owner's "Absolutely!" of 9 Dec 2026 to an unfinished-work board):** Home → Recent work
already had Left unfinished, Not released yet, Open work and the claims board, so this extends that tab rather than adding a page.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See how long each repository's uncommitted work has sat, who claims it, and every handoff still waiting with where it says it stands |
| What does it stop them doing? | Nothing: it only reads |
| How does it change the way they work? | Leftover work (a ChatGPT session's, an ended session's, a handoff whose work shipped) is seen on Home instead of found by chance |
| What outside the program notices? | Nothing |

**How:** the git reading (`companion_core::git`) stats each path `git status` names and keeps the newest change time; the window
matches the claims board's claims to a repository by its name at the start of a claim ("phobos-companion 0.169.0") or a path in
it. `handoffs.rs` lists `docs/handoff*.md` (not `docs/history/`), with the date in the name, or else the file's time, and the
paragraph that opens with a bold "Where it stands", "Status" or "State", plain and cut at 360 characters.

**Agent choices, owner to revise:** "last changed" from the newest file, not the oldest; no claim shown as "No session claims it"
rather than a guess at who; a handoff's status quoted, never judged built; handoffs oldest first; no button to open a handoff yet.
**What a next game needs:** nothing; it reads any repository on the list.

## Search: one key for everything, one for the page (built 28 Nov 2026, 0.110.0)

**The owner's request** (27 Nov 2026): "Many parts of Companion could dearly do with a Search tool and at that, we could also make
the case for a global Search. What do you recommend?" The agent recommended growing Go to anything and adding one shared filter;
the owner's card: "Both, one key each".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Find a mod, a commit, a definition or anything the Guide says from one box (/); narrow any long list on the page they are on (Ctrl + F) |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | No scrolling through 400 mods or 700 test rows; two keys to remember, the same on every page |
| What outside it notices? | Nothing: it only reads |

**Risk: none (agent's grade).** **Agent choices, owner to revise:** commits searched are each repository's newest 40; one
matching rule everywhere (every word typed, anywhere in the thing's words); Ctrl + F with no list on the page opens /.

## Speed: kept answers, a queue, reading ahead (built 28 Nov 2026, 0.116.0; kit 1.147.1 to 1.147.3)

**The owner's request** (28 Nov 2026): "What can we do to improve the performance of Companion? It has become more and more sluggish
with each newer version and now, it's quite rather awful … it's becoming quite a dire need."

**What was measured first** (the window's own timings of each request, then each read alone and profiled): every press started
a second Python process for the kit's manifest (696 KB, 0.4 s); the page-list scan started about a dozen slow readings at once, at
start and on coming back to the window after five minutes, and beside each other they ran three to four times slower (the
Mods page's 10.6 s alone took 40 s); the Mods page also read everything again on every return to the window; and the kit had slow
loops: the test list's 1,077 parts each scanned all 97,000 notes, four saves were read afresh every time, the code map remade a
table for each of 2,520 methods, the C# reader went a character at a time, and the update reports' decompiles were trimmed to 12
and made again (patch targets: 281 s). phobos-rimworld's settings history stripped every C# file four times, a character at a time.

**The owner's cards, each as put** (the chosen one first and marked):

1. *Which fixes to build in this round?* (several allowed) **Chosen: all four.** Faster tools (the kit's and the settings script's
   slow loops; same answers) (recommended) · Manifest kept in memory (read again only when the kit's files change) · Remember
   answers (each page's last answer kept on disk and shown at once while a fresh one is read) · Queue heavy work (a few at once,
   the page in front first).
2. *If Companion remembers each page's last answer, what should a page show?* **Chosen: Old at once, then fresh** (recommended):
   shown at once with when it was read, the fresh answer replacing it; buttons that change things locked until it lands. Others:
   Old at once, refresh on press (shown with its age, read again only on Read again) · Always read fresh (as before).
3. *The Mods page re-reads on every focus. What should it do?* **Chosen: Only if something changed** (recommended): a quick look
   at the installed mods' folders and the repository's last commit and changed files. Others: Never on focus · Keep as now.
4. *Warm up the slow pages in the background?* **Chosen: Yes, one at a time** (recommended): after start, behind anything asked,
   with a setting to switch it off. Others: Only while the game is closed · No warm-up.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open Tests, Mods and Mod list at once, and keep using the window while the slow readings run |
| What does it stop them doing? | Pressing a change on an old answer: those buttons wait for the fresh one |
| How does it change the way they work? | Pages are ready when opened; coming back from the game no longer starts a long read; a bar says when a reading waits its turn |
| What outside it notices? | Nothing: it only reads, and the kept answers are never records |

**Risk: none (agent's grade)**: reading ahead only reads, so its setting starts on. **Agent choices, owner to revise:** three slow
readings at once, readings ahead one at a time; which readings keep their answers (Tests and its code places, Mods' installs,
textures and settings, the Mod list's check); with reading ahead off, the page list's slow numbers come only from kept answers and
the patch and sort numbers wait for their pages; the quick look cannot see the game start or close (the next read, or Read again,
does); the waiting bar's words are the host's, in English, as the kit's own progress lines are.

**Measured after, on the owner's repository** (the kit alone, not yet the window on screen): test list 44 s → 15 s, then 2 s once
each save's answer is kept; test code 38 s → 11 s; patch targets 281 s → 21 s warm; settings history about 3 s; a press saves the
0.4 s manifest read.

**What a next game needs:** nothing new. The queue, the kept answers and the quick look are game-free; the quick look reads the
folders its game's `installs status` names.

### Start-up: fewer slow readings at once (built 7 Dec 2026, 0.157.0)

**The owner's choice** (card of 7 Dec 2026, **"Start-up: fewer slow readings at once"**): reading ahead runs one slow reading at a
time; presses still go first. Asked after the window's own timings showed the start-up readings landing together and slow
(installs 81 s, test lists 72 s, mod list check 70 s, settings 53 s; the test list 9 s alone).

**What was wrong:** a reading ahead took its Background turn for each kit run, not for the whole reading, so the four readings ahead
took turns about, run by run, and all finished near the end; the window's timings count from asking to answer, so each looked as
slow as all of them. The page list's own sort and its watched reports (the save checks) were asked in the Read lane, beside them,
and a second scan (a new game shown, agent features found, Look again) started every slow reading again beside the first.

**What was built:** a reading ahead holds one turn for the whole reading (`lanes::whole`), and readings ahead go in the order
asked; the scan asks its sort and watched reports ahead too, and never starts a second slow scan for a game while one reads; the
same kept reading asked ahead again joins the one already asked (`lanes::READINGS`); a page's reading still never waits behind a
reading ahead, joins the same one already running ahead, and stands in for one still waiting its turn.

**Measured** (agent, 7 Dec 2026; each kit command timed on the owner's PC, phobos-rimworld and its private repository, warm disk
cache): alone, installs 14.8 s, test lists 6.9 s, mod list check 3.7 s, settings 8.1 s (33.5 s in all). Run by run as before,
they landed at 20.9, 24.6, 33.9 and 34.0 s (mean 28.4 s); a whole reading at a time, at 14.3, 20.8, 24.4 and 32.7 s (mean 23.1 s),
the same 33 s to finish all four. A page's own reading beside one reading ahead took 6.7 s, as alone (7.0 s). **Run all together
they finished in 14.9 s, each about as fast as alone**: on this PC the readings do not slow each other, so the long figures came
from waiting, and from the readings asked twice. **Agent's note for the owner:** a reading ahead two or three at a time would finish
the warm-up in about half the time here; one at a time is kept as chosen.

**The owner's choice since** (card of 7 Dec 2026, after these measurements, **"As a setting"**; built in 0.158.0): how many
readings ahead run at once is the person's, in Settings → Games, **Slow readings ahead at once**: **1**, **2** or **3**, as buttons,
**starting at 2**. This replaces "one at a time" as the rule. Presses and the page on screen still never wait behind them; readings
ahead still hold their turn for the whole reading and start in the order asked; a choice takes effect at once, for the next to start.
Measured again (agent, the same commands and repositories, warm cache; installs had become faster meanwhile): one at a time, all
four done at 28.0 s (mean landing 17.8 s); **two at once, 15.8 s (mean 10.2 s)**; three, 13.2 s (mean 8.1 s).

**Agent choices, owner to revise:** a page's reading for one still waiting its turn runs at once rather than moving it up; a page
that joins a reading ahead hears no progress lines from it (its bar fills against the time it took before); Look again while a
scan still reads lets that scan finish rather than starting another.

### Round three: pages kept in memory, and what else is left (designed 22 Dec 2026; under way)

**The owner's request** (22 Dec 2026): where the Companion's own speed can still be improved, "maybe by even caching things",
and one new setting, to keep the page just left in memory so going back does not reload it. **Built so far:** the
page rules (0.207.0), each page's opening timed (0.208.0), pages kept in memory (0.210.0), answers kept (0.213.0) and the tool kit begun beforehand (0.215.0). The
record is phobos-rimworld's `docs/development/companion-speed.md` (rows SP1 to SP13), its slices are that repository's
`config/designs/sp.json`, where this program's other designs are listed. **It
gives every page three rules** (its place holds still while hidden, it sleeps while hidden, it is never let go with unsaved work
or a running job), which go in `AGENTS.md` in the commit that builds them.

## Starting the game, with arguments (built 28 Nov 2026, 0.117.0; kit 1.150.0)

**The owner's request** (28 Nov 2026): "How do you start the game from the Mod List page though? There should also be a way to
parse arguments to the executable, like, `-harmony-detours`", and, while it was being asked: "There should be a way to launch games
via the Companion, to lessen user confusion, especially if they are moving away from tools like RimSort which allow exactly that."
Start had been only on Edit the list's bar, through Steam's Play, which takes no arguments of ours.

**The owner's cards, each as put** (the chosen one first and marked):

1. *How should it start the game when you've chosen arguments?* **Chosen: Always the game's program** (run its own program directly,
   with or without arguments, as RimSort did) · Steam, or direct with arguments (recommended) · Always through Steam (Steam likely
   asks to confirm each launch with arguments; a guess, never tried).
2. *Where should launch arguments be chosen and kept?* **Chosen, in the owner's words: "Both a single line in Settings and a field
   on the Mod List bar."** · Named sets beside Start (recommended) · One line in Settings · A field on the Mod list bar.
3. *A key for Start?* **Chosen: Yes, a key** (recommended) · No shortcut.

**What was built:** the kit's `mod-list start` runs the game's own program (RimWorld 1.7's `RimWorld.exe`, found on the owner's
install; `RimWorldWin64.exe` before 1.7) detached, with the line `mod-list launch --set` keeps per game beside the mod list's memory;
it says when Steam is not running. In the window, one Start (GameStart) on Home and above every Mod list view; Edit the list's bar
keeps its own, which saves first. One line per game (launch.svelte.ts, shared), changed beside Start on the Mod list or in Settings →
Games, Starting each game. **Shift+S** wherever a Start shows (agent's choice of key: the only Shift letter free in every scope).
Agent's choices: Home shows the button without the line (it says the line when one is kept), to keep Home short; a game the kit
cannot start shows no Start at all.

**What it lets the player do, stops, and changes:** start the game, with arguments, from wherever they look first; it stops nothing;
RimSort's Run game is no longer needed. **What outside notices:** the game itself, given the arguments; Steam sees the game start
as any directly started game.

**What a next game needs:** its mod-list adapter's `program()` (Project Zomboid's names are there but unconfirmed); nothing in the
window.

## More colour, throughout (built 29 Nov 2026, 0.126.0)

**The owner's request** (29 Nov 2026): "I think that the Companion could REALLY do with a splash of more colour, just throughout."
What was found first: the House D'thorga theme has about fourteen colours, and the window drew with about two. Lines, surfaces and
amber made up nearly every colour used; the eight chart colours were used nowhere outside charts, and the shades of 0.47.0 in only
28 places. The owner then said "Let's proceed with your suggestions", and a mock-up drew one window four ways
(https://claude.ai/artifact/SoCKfBtcjMV6yx9HbA1ntt, private): Today, Gentle, Medium and Bold, in all three themes.

**The owner's cards, each as put** (the chosen one first and marked):

1. *How much colour should the real window get?* **Chosen, in the owner's words: "All three as sub-choices! Perhaps with Medium as
   the default choices?"** · Medium (recommended: page colours, tinted chips and card headers, filled counts, buttons and keys,
   striped tables) · Bold (Medium plus a tinted header on every page, status edges on cards, tinted groups, solid amber main buttons
   and counts, the crest in the band's colours) · Gentle (only page colours as lines, group squares and a thin top band).
2. *Page colour from its group, or every page its own?* **Chosen: By group** (recommended: Play blue, Code lilac, Tools green;
   three colours, easy to learn; 24 pages and 8 chart colours would repeat anyway) · Each page (neighbours differ, cycling through
   the eight chart colours).
3. *Which band across the top?* **Chosen: Dragon's tail** (recommended: green into teal into blue, after the owner's Dragonself's
   tail; the same on every page) · Eyes and crest (amber into purple) · This page (the open page's colour, fading out).
4. *When to build?* **Chosen: After 0.125.0 lands** (recommended: as 0.126.0, with the mod list's dimming fix folded in) · Ask the
   session holding 0.125.0 to fold it in.
5. *How should the band get its colours?* (asked once it was found the owner uses Phobos D'thorga, where the band from existing
   roles came out pink into orange into red) **Chosen: Band colours in themes** (recommended: three optional colours, all or none,
   as the code colours are; every built-in theme gets the real tail) · Each theme's own roles (no format change).

**What was built:**

- **Settings → Appearance → How much colour**: Gentle, Medium (the default) or Bold, kept in the window's own storage as the theme
  choice is (`src/lib/theme/colourAmount.ts`), drawn as `data-colour` on the root, before the first frame.
- **Each page's colour, by group** (`src/lib/shell/pageGroups.ts`, now the page list's one list of groups): Play `series_1`, Code
  `series_7`, Tools `series_3`, set as `--page-hue` on the root. At every amount: a square beside each group's name, a stripe down
  the open page in the list, a short line under every page title, the open tab's underline. From Medium: a dot for every page,
  the open page and tab on a shade of it, keys on a shade of it, table heads underlined and every other row a little tinted, and
  the top of the page washed with it (8 %, fading over 240 px; 14 % over 360 px at Bold).
- **The band** (`band_1`, `band_2`, `band_3`, new optional theme colours, all or none, held to 3:1 on every surface; a theme
  without them takes `series_3`, `observed`, `series_1`): 3 px at Gentle, 4 at Medium, 6 at Bold. House D'thorga's is its own
  green, teal and blue; Phobos D'thorga and High contrast got a green-teal-blue of their own. The theme maker shows and edits it.
- **Tints** (`--tint`, 0 % at Gentle and the shades' 14 % from Medium): laid over a thing's own background as a background image,
  never replacing it. Every coloured left edge in the pages without a background of its own (47 in 35 files) takes its colour's
  tint; buttons, chosen toggles and waiting counts take the accent's; a press's message (`.told`) takes success or risk.
- **Bold** adds the thicker band, the crest's diamond in the band's colours, solid waiting counts and tab marks, and a soft wash of
  each group's colour behind it in the page list.
- **The theme checks** (host and window) now also hold words to each chart colour's shade, since words sit on a page's colour from
  Medium up. All three built-in themes pass.
- **Fixed on the way**: the Mod list's place numbers and sources named a colour that does not exist (`--colour-muted`), so were
  drawn at full brightness; they are dimmed, as meant.

**Agent's choices, for the owner to revise:** the group colours (Play `series_1`, Code `series_7`, Tools `series_3`); Phobos
D'thorga's band (#3FBF7F, #3CC8C8, #5B9CF0) and High contrast's (#6EFF9F, #59FFBE, #67C8FF); the wash's strength and depth; the
open page keeps its ◆ while the others carry dots. **Left out from the mock-up's Bold:** a filled amber "main button" (the pages
have no shared main-button class) and new status edges on cards (most cards that mark a state already have one). Chips and card
headers are tinted where they already carry a coloured edge; pages whose states are marked only by coloured words are unchanged.

**What it lets the player do, stops, and changes:** choose how colourful the Companion is; it stops nothing and changes no
behaviour. **What a next game needs:** nothing: colours are the program's, for every game.

**Text size (0.168.0; later.md's T8, the owner's "Agreed" of 9 Dec 2026):** Settings → Appearance → **Text size**, 100 to 200 %
in five steps, beside How much colour and kept the same way (`src/lib/theme/textSize.ts`, before the first frame).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read every page at up to twice the size, on tired days, without a theme of its own or the whole window zoomed |
| What does it stop them doing? | Nothing: 100 % is the first choice and draws as before |
| How does it change the way they work? | Words big enough to read without leaning in; the window rearranges rather than running off the side |
| What outside the program notices? | Nothing: it is the window's own choice, like the colour amount; plugins' pages read the root's size as the rest do |

**How:** the size is the root's font size, so all sizes in rem grow, words and the room around them; a control's least height
(44 px) does not shrink. **The window's layout follows the words**: the list of pages and the details are in rem (14 rem, 15 to
20 rem), and every narrow-window step is a container query on the window in rem rather than a media query (a media query's rem
is the browser's, not the root's). So a step comes sooner as words grow: the details move under the page under 60 rem (960 px at
100 %), one column under 44 rem (704 px at 100 %; it was 900 px, and between 704 and 960 px the list now stays beside the page);
each page's own step keeps its width at 100 %. Charts (bar rows too) and Mermaid diagrams read the size as they draw; the
connection maps and a flame graph's boxes keep theirs, being laid out in fixed pictures. The browser check presses 200 %, reads
32 px at the root, finds nothing running off the side, and finds it kept after a reload.

**Agent choices, owner to revise:** five steps of 25 %; the root's font size rather than zooming the whole window (pictures and
lines keep their size, and the layout reflows); the two layout steps and their widths; open charts redrawn only when next drawn.

## Code health (built 1 Dec 2026, 0.129.0; kit 1.164.0)

**Asked:** after a day of gathering repeated rules in the RimWorld mods into single shared places, the owner asked (1 Dec 2026)
"Any way we can automate the findings within our toolkit and possibly, further with the use of Companion too?" and chose by card:
code guards (a gate step that fails on a new copy of a rule kept in one place), a repeat finder (same-shape blocks, and near-copies
that have drifted apart, side by side), and **a Companion page showing them**. The kit's two tools came first (phobos-modkit
1.164.0); this is the page.

**What it shows**, for one of the chosen game's repositories at a time, in two tabs:

- **Code guards**: new copies first (where, the line, the rule, what to use instead), then each guard with its counts, the matches
  its exceptions excuse with why (folded), and exceptions that excuse nothing now. A repository with no `config/code-guards.json`
  is told guards are off and how to turn them on; a file the kit cannot use is shown with the kit's words.
- **Repeats**: every family, drifted ones first and marked in words and by a risk-coloured edge, then by the lines a shared
  version would save; each opens to its places (file and lines, class and method) and, for a drift, the differing lines side by
  side, a column a place. Drifted only, a folder (its first two folders: `src/PhobosRadio`) and the page's filter narrow it;
  families the repository left on purpose are listed apart with why.

**How:** `code_health_page.rs` runs the kit's `code guards --all` and `code repeats --top 0 --all`, each only while the manifest
calls it `reads`, for a repository the games list names; no guards run without the guards file. Both answers are kept
(`kept_answers::KEPT`), so the page shows the last reading at once while it reads again. The kit speaks no progress lines for
either yet, so the bar moves with words; the repeat finder takes about 4 to 9 seconds the first time on a large repository and
well under one after (its own cache).

**Checked on two games:** phobos-rimworld (15 guards, 1,287 files, no new copies, 25 excused, 4 stale exceptions; 392 families,
54 drifted, about 3,950 lines a shared version would save) and phobos-ostranauts (no guards file: guards off; 151 families, 58
drifted). A Project Zomboid repository reads no code yet (Lua), and the page says so in words.

**What it lets the owner do, stops, and changes:** see in one place whether a gathered rule has been copied again, and which
copies have drifted, without running the tools by hand; it stops nothing and only reads. **What outside it notices:** nothing
outside the program: the gate still holds the guards. **What a next game needs:** a language row in the kit
(`python/phobos_modkit/code/languages.py`) for its code (Lua for Project Zomboid), and a `config/code-guards.json` in its
repository; the page needs no change.

**Not built: turning a finding into a question on the Decisions page.** Neither side supports it cleanly yet: the kit's `decisions`
only lists and records answers, and the program writes nothing into a repository outside the Mods page and Starter files. What it
would need is the open decision `finding-to-question` (the Decisions page).

**Not built: opening a place in the code viewer.** The code viewer shows a changelog entry's commit, not a file at a line, so each
place is shown as `path:start–end` for an editor's Go to line.

**Agent choices, owner to revise:** the name Code health and **Shift + H** (every single letter is taken); **J** and **K** to step
through families and **Shift + D** for drifted only; 25 families a page; folders grouped by their first two folders.

## Open in your editor (built 5 Dec 2026, 0.147.0)

**Asked:** the owner, 5 Dec 2026: "I really like how VS Code and I guess, by extension, Visual Studio, outlines your code and
symbollically ties-in its informational services with everything else", for integration between the Companion and VS Code, Visual
Studio "or maybe even other IDEs". **The whole design, the owner's four cards and the kit's language server are in phobos-modkit
[`docs/editors.md`](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/editors.md)**; this section is the Companion's
first half. The owner chose all four parts by card; this part was the agent's recommendation, as "a button and key everywhere
Companion shows a file and line; editors as a data table, every OS".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open any file and line the Companion shows (the code viewer's file and a name's declaration, the Code map's thing, Code health's copies and repeats, Texts and the code beside a text, the code a test row's notes are in, a step of a fault's stack that is their own code) in their own editor, at that line, with one press or **Shift + E** |
| What does it stop them doing? | Finding the same file again by hand in the editor. It stops nothing else: it only opens, never writes |
| How does it change the way they work? | The Companion becomes a way into the code, not only a view of it: read why something matters here, then change it there |
| What outside the thing itself notices? | The editor, which opens; nothing in a repository or a game changes |

**How:** the editors are data, `config/editors.json`: for each, how it is found on Windows, Linux and macOS (whole paths with
environment variables and one `*` for a version folder, names on the search path and the real program a launcher starts, and
Visual Studio's own finder, `vswhere`), and the arguments that open a file at a line. `companion_core::editors` finds them, keeps
the person's choice in `editor.json` and opens a file: **only a file inside one of the games list's repositories**, checked as a
plain relative path and again once every link is followed, **started directly with its arguments and never through a shell**. On
Windows only a `.exe` is started: a `.cmd` launcher, such as VS Code's `code.cmd`, is followed to the program beside it, since
Windows would run a `.cmd` through its command prompt. **Your system's own choice** opens only the text kinds the table names, so a
press never runs a file. Settings → Setup → **Your code editor** (Look and keys before 0.189.0) chooses; the first found is used until then, VS Code first.

**Agent choices, owner to revise:** the name Open in your editor and **Shift + E** (every single letter is taken; E for editor),
offered only for the one place a view is about (the code viewer's file, the Code map's thing in the middle, the text open), so the
key always means one place; the panel on Look and keys, since Settings already has nine tabs, the most a row may hold; the order
of the table (VS Code, its Insiders build, VSCodium, Cursor, Visual Studio, Rider, Zed, Sublime Text, Notepad++, the system's own
choice); the file opened as it now stands, at the line the Companion knows, even in the code viewer at an older commit, where the
line may have moved; in the code viewer, the name pressed, else the thing lit, else the first line the change added; on Logs, the
stack's own line when its file name matches the method's file, else the method's first line.

**Visual Studio opens the file at its top.** Microsoft documents `devenv /Edit` as opening a file in the running Visual Studio, and
`/Command` as running a command "after launching the Visual Studio IDE"; neither page says the two can be joined to send a running
one to a line, so this uses `/Edit` alone and the button says which line to go to (**Ctrl + G**). Rider's `--line` and `--column`,
Zed's, Sublime Text's and Notepad++'s arguments are from each maker's own documentation; **none was tried on this computer**.

**On more than one game:** no kit tool stands behind it, and nothing is a game's own: it opens a file of any repository on the games
list. Its checks were run by tests on stand-in folders, not on the owner's repositories. **What a next game needs:** nothing; a
next editor is a row in `config/editors.json`.
**No editor has been opened by it on the owner's computer.**

## Follow along (built 5 Dec 2026, 0.147.0)

**Asked:** the same request as [Open in your editor](#open-in-your-editor-built-5-dec-2026-01470); the owner chose this part by card
("Companion shows the history, tests and patches of whatever file is open in the editor"). **The kit's language server, the
editors' add-ons and the file contract are in phobos-modkit
[`docs/editors.md`](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/editors.md)**; this is what the Companion does
with the two files the server writes.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See, on the Code map, what the Companion knows of the place their editor is at: the file and line, the thing that holds the line, its connections counted, the test rows that name it and its history with the changelog entries that changed it; and open a place in the Companion from the editor |
| What does it stop them doing? | Switching to the Companion and finding the same place again by hand |
| How does it change the way they work? | The editor and the window move together: the window keeps the history and the tests of whatever they are writing in view |
| What outside the thing itself notices? | Nothing: the Companion only reads the two files the kit's server writes in its own folder |

**How:** `companion_core::follow` reads `editors/following.json` and `editors/open.json` (at most 64 KB each, schema 1, every field
of the contract's shape, anything else unused). `follow_along.rs` looks at both every 750 ms by their time and length and reads one
only when it changed, and tells the window through the channel it gave at its start (`watch_editors`): the place, while **Follow
along** is on, and each new request to open one. A request already there when the program started is never acted on. The window
reads the address with its own `placeOf` (cross-links N3), refuses one it does not know, goes there, and only then asks the host to
bring the window to the front (`editor_come_forward`). **The Follow along panel** sits at the top of the Code map: the connections
(`connections around`) and the history (`connections history`) are asked once the editor has stayed on one thing for 1.5 seconds,
connections once a run for each thing; the test rows come from the Code map's own cheap join (cross-links L3, `WatchingRows`).

**Owner's choice:** Follow along on by default (by card). **Agent choices, owner to revise:** the panel's home on the Code map,
where the same knowledge already lives, rather than a strip on every page; looking every 750 ms (no new library to watch files);
1.5 seconds on one thing before anything slow is asked; **Pause** as the panel's own switch for one run, beside the setting that
keeps; Follow along off stops only following, not opening a place the editor asks for, since that is a press of the person's own;
the patches a thing makes or receives are shown as its connections counted (patches and patched by), not the Code map's fuller
patch badges, which read the game's tools.

**What a next game needs:** nothing here; the server answers for any game the games list names. **Not built:** a strip on every
page; showing a place the window refused anywhere but the Code map's panel; following a file with no thing of the tools' graph
beyond its name and line. **The server has not yet written a file the window read.**

## Easier keys (built 6 Dec 2026, 0.148.0)

**Asked:** the owner, 6 Dec 2026, who lives with arthritis and unreliable dexterity: they type well, but shortcuts that span the
keyboard are hard, and their keyboard needs **Fn** for any of F1 to F12, so F1 is three keys. They asked for two sets, switched in
Settings: the usual set, unchanged, for people with few or no accessibility needs, and an easier set for people like them. **The
owner's card, of three options:**

1. **Alt + a near letter (chosen):** the thumb holds Alt and one finger presses a letter close to it, on the left of the keyboard.
2. One key, then another: a lead key, then a letter (not chosen).
3. Buttons only, keys off (not chosen).

Asked where the switch goes, the owner chose D'thorga Companion and the VS Code add-on, not the Visual Studio add-on; the add-on's half
is phobos-modkit's.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Use every shortcut with one hand's reach: no F-key, no Ctrl, never two held keys, and Alt only with Q W E R T, A S D F G, Z X C V B or 1 to 5 |
| What does it stop them doing? | Nothing: the usual set stays the default and unchanged, and the person's own changes win over either set |
| How does it change the way they work? | The keys they found hard (the Guide, a page's filter, the Mod list's Save and Undo, a pick, tabs six to nine, the in-game mark and recording) become a thumb on Alt and a finger nearby |
| What outside the thing itself notices? | Other programs, for the two keys the system holds: while the Companion runs, **Alt + X** is taken from every program (the recording key), and while a memory watch runs, **Alt + B** (Firefox's Bookmarks menu loses its Alt + B then). Nothing else outside the window changes |

**The table (usual → easier):** F1, the Guide at the page shown → **Alt + G**; Ctrl + F, filter the page's list → **Alt + F**; Ctrl +
Enter, pick the try in focus → **Alt + C**; Ctrl + S and Ctrl + Z, the Mod list's Save and Undo → **Alt + S** and **Alt + Z**; Ctrl + Alt
+ M, mark a memory watch from the game → **Alt + B**; Ctrl + Alt + P, record the game from inside it → **Alt + X**; Alt + 6 to Alt + 9, a
page's tabs six to nine → **Alt + Q**, **Alt + W**, **Alt + E** and **Alt + R** (the row under 1 to 5, read on from it). Every other key
is the same in both sets: single keys, Alt + 1 to 5, and Shift with a letter (Shift + W, Publish, and Shift + E, Open in your editor,
as the brief asked).

**How:** each action in `src/lib/shortcuts/actions.ts` carries its `easierKey` beside its usual `defaultKey` where the usual one is hard;
`bindings.ts`'s `setKey` gives an action's key in a set, and `resolve` lays the person's own changes over it. The choice is kept in
`shortcuts.json` in the program's own folder, with those changes (`"set": "usual"` or `"easier"`; a file from before names none and
reads as usual), and the host refuses any other set (`shortcuts::checked`). Every place that shows a key reads `keysNow`, so it follows
the set: the page list, the tabs, the **?** list, Open in your editor's key, the Memory and Performance pages' in-game keys, the filter
boxes' placeholder and the Picks and Guide leads. **The Guide's entries name a key as `{key:action}`** (`docs/guide-entries.md`), shown
in bold as the person has it, or "no key".

**Never a clash:** a test holds every easier key to the set's rule and to `refusal` (actions that work together never share a key), and
a key the system holds now shares its key with no other action anywhere (`bindings.ts`, `apart`), since the system takes it from the
Companion's own window too. **When switching sets would give an action the key the person chose for another**, the person's key wins,
the set's key gives way, and Settings says which action has no key now.

**Alt in the window, on Windows** (read, not tried on screen): wry 0.57.1 leaves WebView2's keys inside the page (it sets no host input
processing and catches no Alt), so Alt with a letter reaches the window's `keydown` listener with `altKey` set, by the same path Alt + 1
to 9 for tabs have taken since 0.66.0; `dispatch` stops the press once a shortcut takes it. MicrosoftEdge/WebView2Feedback #1703 agrees:
with the page focused, a host's own Alt + letter accelerators never fire, because the page keeps the press (Microsoft's way to hand them
to the host, `AllowHostInputProcessing`, is still pre-release, and wry does not ask for it). **A lone Alt press** is the open question:
the same report says it is passed to the host, which puts a window with a menu bar into its menu while focus stays in the page; the
Companion has no menu bar, so at most Windows' title-bar menu is readied. Whether a lone Alt then swallows the next key is **for the
owner to see on screen**.

**Agent choices, owner to revise:** the letters (G for Guide, F for filter, S and Z as Save and Undo, C for choose, B for the Memory page's
own Mark key; Q W E R for tabs six to nine); **Alt + C** for a pick rather than a single key, since a pick keeps an answer and Ctrl + Enter
was held on purpose; **Alt + X** for the recording key, a letter VS Code, Firefox, Chrome and Windows' own programs give no menu, since the
system takes it from every program while the Companion runs (the letters of their menus, D for a browser's address and Z for NVIDIA's
overlay are left alone); the easier key as a column of the one table rather than a file of its own, so a new action is listed once with
both; **Shift with a right-hand letter left as it is** (Shift + H, Shift + P, Shift + N, Shift + J and K, Shift + U, Shift + M), outside
what the brief named: a question on the Decisions page.

**The owner's answer on the Decisions page (6 Dec 2026):** "Leave them; I'll say once I've used Easier keys a while". The Shift keys
stay as they are until the owner says otherwise; each can still be changed in Settings meanwhile.

**On more than one game:** nothing here is a game's own; the keys are the Companion's. **What a next program needs:** the VS Code
add-on's half is phobos-modkit's. **Not built:** the Mod list board's own keys (Ctrl + click, Ctrl + A, Alt + ↑ ↓), the Chat page's and a
screen note's Ctrl + Enter in a text box, and the system's own Ctrl + C and Ctrl + V; each has a button or a plain-key way too.

Everything proposed and agreed but not yet built is in [later.md](later.md), with each item's status.

## Limits

- Run beside the repository it was built from, it uses that repository's kit and the Python on the PATH; elsewhere it uses the
  Python and kit its installer brought (from 0.36.0), or those `PHOBOS_COMPANION_KIT` and `PHOBOS_COMPANION_PYTHON` name. What
  still stands between it and other people is in the [release audit](release-audit.md).
- `node_modules` sits inside this repository, in a synced folder if the clone is in one, as Observatory's does.
- The Timeline finds a game's history log by the game's ID on the owner's list, which must match the name in each repository's
  `config/installs.json`. A game whose tools write no log shows only what its repositories did, and says so.

## Who chose what

**Each section above names its owner's choices and its agent choices**, with their dates, from 9 Nov 2026 to the newest; the
choices still open for the owner are on the Decisions page. The first ones, before the sections had their own lines:

- **Owner (9 Nov 2026):** the seven decisions in [Read this first](#read-this-first). **Owner (10 Nov 2026):** charts; the colony
  mood report, its snapshot route, advice labelled as such, and colonists, slaves and prisoners together; the atlas as a three.js
  hex globe, with every layer.
- **Agent, with the owner's go-ahead on the order of work:** the stack, the boundary to the tools, the five-band layout as
  borrowed, read-only first, the kit changes (phobos-modkit 1.0.0).
- **Agent defaults, owner to revise:** the palette and what each colour means; system fonts; the empty window's wording.

## Open questions for the owner

| Question | Agent lean |
| --- | --- |
| Do the colours and the crest feel like House D'thorga? | Keep them until the owner says otherwise |
| Should older mods' pages link to Companion once it is public? | Not until it can be handed to someone else |
| In what order do other games get their saves and logs read? | Whichever game the owner is on when step 6 is done |
| Does the mood advice read right for your colony? It is agent-authored | Keep it until the owner edits or asks for changes |
| Do the atlas's biome colours and ramps read right? They are agent-authored | Keep them until the owner asks for changes |

## The editor link, ready to install (built 6 Dec 2026, 0.151.0)

**Asked:** the owner, 6 Dec 2026, of the editor work: "Let's put pygls into the installer. We can also follow along on every page and
put buttons into Visual Studio. If possible, we package it as a ready-to-go, installable thingy, maybe even as a plugin." Follow along
on every page is the next version; the Visual Studio buttons are phobos-modkit's (its add-on 0.2.0).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Install the D'thorga add-on into VS Code, its Insiders build, VSCodium, Cursor or Visual Studio with one press in Settings, with nothing else to install: the Companion carries the Python packages the language server needs, and the add-ons use the Companion's Python when the editor's has none |
| What does it stop them doing? | Nothing: an add-on can still be installed from its `.vsix` by hand, and the Python setting still wins |
| How does it change the way they work? | The editor link works on a PC with no Python, and the editor features can be switched off together as the **Code editors** plugin |
| What outside the thing itself notices? | The editor the add-on goes into, on the press; and the add-ons, which read `editors/runtime.json` in the Companion's folder |

**How:** the installer runs the kit's `lsp runtime` (1.198.0): five wheels pinned by file and sha256 into `runtime/site`, named in
the portable Python's `._pth`, and both add-ons built into `runtime/editors` with the kit's list. `companion_core::editor_addons` reads
that list, each editor's `addon` row in `config/editors.json` (VS Code and the editors built from it run their own program as Node on
their `cli.js` with `--install-extension`, found in either of VS Code's folder layouts; Visual Studio's `VSIXInstaller.exe` beside
`devenv.exe` opens its own window), checks the file's size and sha256, and starts the installer with the file as one argument. At the
start it writes `editors/runtime.json` when the runtime carries pygls and Code editors is on.

**Agent choices, owner to revise:** the add-ons are built when the installer is, not kept as files in a repository; **Code editors is a
plugin that starts on** ("Always"), since Open in your editor and Follow along were in the plain Companion before; off, it hides them
and the add-on panel, and the host refuses to open, follow or install; VS Code's add-on version is read from the editor's own
extensions folder, Visual Studio's is not (its folder is not documented); a VS Code install waits two minutes at most.

## Follow along on every page (built 6 Dec 2026, 0.152.0)

**Asked:** the owner, 6 Dec 2026: "We can also follow along on every page".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what the Companion knows of the place their editor is at from any page, without going to the Code map |
| What does it stop them doing? | Nothing: Pause holds it still, Settings turns it off, and the Code editors plugin hides it |
| How does it change the way they work? | The editor leads and the Companion keeps up on whichever page is open; the Code map is one press away |
| What outside the thing itself notices? | Nothing new: the host reads the same `editors/following.json` |

**How:** `FollowAlong.svelte` sits at the top of the App's right-hand panel (the inspector, on every page) instead of on the Code map,
and takes its game from the place the editor is at rather than from the page. **Show it on the Code map** moves the map's middle when
that game's map is the page shown, and goes there otherwise. What it reads is unchanged: counted connections, test rows and history,
asked once the editor stays on a thing for 1.5 s.

**Agent choices, owner to revise:** the right-hand panel rather than a strip over each page, so no page's own layout moves as the
editor moves; one panel for every page rather than each page reacting in its own way (a page that should, such as Changes showing the
file's history, is a later step); the line saying the file is of another game is gone, since the panel follows any game.

## Make this a question (built 6 Dec 2026, 0.153.0)

**Asked:** the owner's answer on the Decisions page, 6 Dec 2026, to how a finding on Code health becomes a question for them: "The
Companion keeps the question; a session writes it" (the lean).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Turn a drifted family or a rule's new copies into a question on the Decisions page with one press |
| What does it stop them doing? | Nothing: the press writes only the Companion's folder, and a question can be answered like any other |
| How does it change the way they work? | A finding they want looked at reaches the next agent session as a question, not a note in a chat |
| What outside the thing itself notices? | The kit's `decisions list` shows it marked RAISED; a session writes it into `config/decisions.json` and runs `decisions settle` |

**How:** kit 1.199.0's `decisions raise` appends the question to `raised/<repository>.jsonl` beside the answers, `decisions list`
merges it with the repository's own (a raised one keeps two options, fix or leave), and `settle` ends the Companion's copy once a
session has written it into the repository with the same id; an answer already given carries over, being kept by id. The host runs
`raise` only for a repository on the list, only while the manifest calls it `writes`. The id comes from the finding (`family-` and
the shape key, `guard-` and the guard's id), so raising the same finding twice is refused.

**Agent choices, owner to revise:** the two options (Put it right; Leave it as it is, with why); the button beside Ask a session,
shown only where the Decisions page is (with agent sessions); no Take it back button yet (a session can `settle` one to drop it);
the shared rule's new line telling sessions to write and settle RAISED questions.

## Search, overview first (built 7 Dec 2026, 0.160.0)

**The owner asked (21 Nov 2026)** for "some sort of global, search functionality", chose overview first, in the Companion, every
source and switchable contexts by card the same day, and gave the word to build it on 6 Dec 2026. Search took **Shift+S** and Start
the game moved to **Shift+G** (the owner's card of 7 Dec 2026). The design, its four questions, what was built, the times measured,
the agent's choices and where it differs from the design: [search.md](search.md).

**Credit:** filtering with `mod:`, `id:` and `def:`, and building the index once ahead, are ideas from ZIPender's Needle; none of
its code is used or read.

## Install only what's committed and safe (built 17 Dec 2026, 0.195.0)

**The owner's request** (17 Dec 2026): "under, 'Mods', there should be a button that when engaged, it will only install/compile new
updates for you that are both safe and are fully commited to your Git ^ ^ Sometimes I am too impatient or just waiting to start my
game, but the AI has other things in mind." **Their choices by card the same day:** build from **a clean copy of the last commit**
(over leaving out mods with uncommitted files, which a session typing during the build could still slip past); **safe means** no
session holding a claim on the mod's next version, its commits **on GitHub**, and **no save warning** in its update; and **one yes**
listing what goes and what waits. The kit's side is phobos-modkit 1.278.0's `installs committed` and `installs install-committed`
(its `docs/installs.md`).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Install every finished update on one press while agent sessions keep working, without reading which mods are safe to take |
| What does it stop them doing? | Installing a session's unfinished work by accident: files not committed, commits not pushed, a version a session holds a claim on, and an update whose changelog warns about saves (those stay one press away on the mod's own card) |
| How does it change the way they work? | They no longer wait for sessions to finish, or ask them to, before a launch |
| What outside it notices? | The game, as any install: each installed copy becomes a backup first, in the repository's usual backups folder. The history log records `installed-committed`. A clean copy of each repository waits in the kit's cache (`cleanCopiesPath`), about the size of the repository's files (250 MB for phobos-rimworld), and the repository itself is only read |

**How:** the panel part `CommittedInstall.svelte` reads each repository's plan through the host's `committed_plan` (the kit's
`committed`, only while the manifest calls it `reads`, on the owner's press so it never waits in the readings' queue), sums them in
`committed.ts`, and on the yes passes each plan's fingerprint to `install_committed` (only while the manifest calls it `runs`). The
host refuses anything but sixteen hexadecimal digits; the kit reads the plan again and refuses one that changed since the yes, and
refuses while the game runs. A repository the kit refuses (a branch with no upstream) is named in the question in the kit's words.

**For a stranger:** it needs git, a remote the branch pushes to, and `config/installs.json` with an install command, as the Mods
page's other installs do; the claims board, an agent feature, is read only where it holds claims. **Games:** phobos-rimworld and its
private sibling are the only repositories with `config/installs.json` so far, so it was run on those two of the same game; another
game's repository gets it with that file. Its plan on phobos-rimworld on 17 Dec 2026 put six mods in and held one for two sessions'
claims; no install was run, as the game was open.

**Agent choices, owner to revise:** its place, a part of Before you play under the checks, rather than a line among them (it is
offered, never counted as something left to do); its words; a mod never installed is left out, as Install everything that changed
leaves it; which save entries count as a warning (the kit's reading: a sentence saying not safe, a new save or colony, something
lost or failing to load, unless it is about removing the mod; nearly all of phobos-rimworld's say "Safe ..."); the newest commit on
both the branch and its upstream as last seen from this checkout, with nothing fetched.

## One stuck reading never freezes every page (built 22 Dec 2026, 0.205.0; kit 1.309.0)

**The owner's request** (22 Dec 2026, after two pages stood still): "Can we defend against this sort of thing in the future?" One C#
class sent the kit's code reader round for ever (fixed in kit 1.308.1). It held the kit's build lock and one of the three turns for
slow readings; two more readings waited for that lock and held the other two, so every page waited for ever.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Go on using every other page while one reading is stuck, see which reading is in the way and for how long, and stop it |
| What does it stop them doing? | Letting a reading run for hours on end: one is ended after ten minutes of silence or two hours of work, or ten times as long as it ever took since the Companion opened, whichever is longer |
| How does it change the way they work? | A stalled page explains itself, so they no longer have to close the Companion or ask a session to look |
| What outside it notices? | Readings no longer stay behind when the Companion closes in its first seconds, or crashes, so none holds the kit's build lock from an agent session's run or keeps an update's installer waiting |

**How:** three things, each useful without the others.

1. **A reading gives up its turn before it is ended.** After a minute, or three times its usual time, a waiting reading goes first and
   the slow one reads on. The time it waits for a lock counts here, since readings that wait for a stuck one's lock would otherwise
   fill the turns, as they did that day.
2. **It is ended when it will never answer.** Waiting for a lock counts for nothing here, as the one that waits is not stuck: the kit
   says so while it waits (`holder`, kit 1.309.0). Nor does time the computer slept. A reading that asks the kit for progress is
   heard to be alive, so all of them now ask.
3. **Windows ends it with the Companion.** Each reading is in a job that ends when the Companion's last hold on it goes, however that
   comes. A reading that answered by itself is let go of first, so a compiler's server it started stays for other builds.

**Why two readings outlived the Companion:** they had begun in its first two seconds, before the kit's manifest was in memory.
`only_reads` answered no for want of it, so they were never listed and closing the program missed them. It now reads the manifest
first. `stuck_reading.rs` shows a reading left behind when that is taken out again.

**Agent defaults, owner to revise:** a minute, ten minutes, two hours, and the three and ten times (`watched::LEAST`,
`TIMES_ASIDE`, `TIMES_ENDED`); how long a reading usually takes is kept only while the Companion runs; no setting; Stop it asks for no
yes, as stopping a reading changes nothing; a run of someone else's (an agent session's) is named as such and has no Stop it.

**What it does not do yet:** on Linux and macOS a crash can leave a reading behind, as there is no such job there; closing does not. A
page whose request takes no progress shows its plain bar while it waits. The Explorer's long-running kit has its own limit
(`LIMIT_SECONDS`). **Games:** nothing here is about one game; the tests use a made-up kit with none.

## The Companion's own test list (built 22 Dec 2026, 0.206.0; kit 1.310.0)

**The owner's choice** (22 Dec 2026, phobos-rimworld's card `sp-seen-on-screen`, "Companion gets its own test list"; its slice
`dp-s6`, whose go was starting the session). Not chosen: a slice built here stops at built, or its rows go in RimWorld's list.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Say of the Companion itself what worked on screen, on the same page and with the same press as for a mod, and see a design slice built here reach its last step |
| What does it stop them doing? | Losing what they saw work in the Companion, which had nowhere to be written |
| How does it change the way they work? | A new version comes with a few rows to look at, so "what is there to see?" has an answer on the Tests page |
| What outside it notices? | A design list in any repository can name these rows, and its Designs row counts the verdicts given here |

**How:** [`test-list.md`](test-list.md) and `config/test-evidence.json`, read by the kit's `test-pass` as every other list is. A
design list names a row elsewhere as `{"repository": ..., "row": ...}` (kit 1.310.0). The host adds to the Designs answer which entry
on the owner's list each repository is under (`games`), so a row or a build in another repository opens under its own entry; until
now a build in another repository opened Changes under whichever game was chosen. A repository on no entry gets no button.

**For a stranger:** any repository on the games list can do this, with a Markdown list and one small file; nothing is about this
program. **Games:** run on phobos-rimworld's list, whose slices name rows here and at home, and on this repository's own.

**Agent choices, owner to revise:** the list starts with the pages design slices built and the newest changes, not every page; the
column is still headed "Seen in play" for a tool; the Companion writes no seen-working notes about itself, so every row waits on the
owner's word; a verdict here keeps no version, as the kit reads installed versions only for games.

## The page rules (built 22 Dec 2026, 0.207.0; phobos-rimworld's slice sp-s2.1)

**The design is phobos-rimworld's `docs/development/companion-speed.md`, SP3**; the rules are in `AGENTS.md`, "The page rules". The
owner chose this first (cards `sp-first-slice`, `sp-page-rules-order`) and gave the go by starting the session on 22 Dec 2026. **No
page is kept yet, and there is no setting**: that is `sp-s2.2`.

Agent choices, for the owner to revise:

- **A hidden page leaves the document**, rather than only being made invisible. Nothing that looks through the window (Go to
  anything, a screen note's picture, keys, a screen reader, the window checks) then has to know that hidden pages exist.
- **A hidden page's place is where the trail last left it**, for each game. A choice a hidden page makes late is kept for its return
  and never moves the page in front.
- **What the owner asked to end on leaving a page still ends**: Chat's agent, Explorer's snapshot, Memory's key in the game.
- **The globe gives its graphics memory back while hidden**, and is drawn again from where it was looked at.
- **The check keeps every page alive at once**, on made-up answers, from a test page of its own that is not in the program.

**Left for `sp-s2.2`**, and built in 0.210.0 (below): how far the whole page was scrolled (boxes inside a page keep theirs), Back and
Forward over kept pages, and what a kept page checks on return.

## Pages kept in memory (built 22 Dec 2026, 0.210.0; phobos-rimworld's slices sp-s2 and sp-s4)

**The design is phobos-rimworld's `docs/development/companion-speed.md`, SP4, SP5 and SP13**, which holds the owner's cards with
every option. How it works is in [architecture.md](architecture.md), "Pages kept in memory".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Go back to the page they were on at once, with its tab, filters, choice and place as they left them |
| What does it stop them doing? | Nothing. At 0 every page is read afresh, as before |
| How does it change the way they work? | Looking something up on another page and coming back no longer costs a wait |
| What outside it notices? | The window's memory, which grows by what each kept page holds; the timings on About, which mark such a return apart |

**Risk: low.** A kept page could show an old fact as a new one: it takes no press until the look is in, and the buttons that change
something wait until what changed is read again. What cannot be told counts as changed.

**The owner's answers (22 Dec 2026):** built before the memory figure is known, with the panel showing the cost from the person's own
openings; Explorer's snapshot is let go on leaving, as before; pages are let go under 10% free memory; the check on return built with it.

**Agent choices, owner to revise:**

- **Pressing a page's name goes back to where it was left** while it is kept; pressing it again on the page itself goes to its start.
- **Five pages come back as left, unchecked**: Guide and Explorer read nothing that changes under them, Chat is a conversation, and
  Performance and Memory ask for themselves on return.
- **Seven are made afresh when something changed**, at the same place, since they have no quiet way to read again: Home, Code map,
  Saves, Search, Publish, Mod list and Safe copies. (Since 0.217.0 only Safe copies is: the others read again in place.)
- **A page holding something unsaved is told, not read again.** (Look again, 0.217.0, does read it, and keeps what is unsaved.)
- **A game's kept pages go when another game is shown**, unless they hold something.

## How fast pages open (built 22 Dec 2026, 0.208.0; kit 1.311.0; phobos-rimworld's slice sp-s1.2)

**The design is phobos-rimworld's `docs/development/companion-speed.md`, SP1 and SP2.** The owner gave the go for this piece by
starting the session on 22 Dec 2026. How it works is in [architecture.md](architecture.md), "A page's opening, timed".

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which pages cost them the most time, why, and whether a new version made them faster |
| What does it stop them doing? | Nothing. A speed-up can no longer be claimed without a figure |
| How does it change the way they work? | Nothing to switch on: they use the program, then look |
| What outside it notices? | The watch on stuck readings takes its usual times from here; Clean up, the records copy, one setting, and Phobos Scope, which can open any capture |

**Risk: low.** It only watches. What it costs is Scope's own figure for each opening, shown under the table, beside two short
messages from the window and one small file. When a page is not opening, nothing is recorded.

**What a figure means:** *One opening* runs from the choice of the page until its last answer is drawn, told by the window as a gauge,
since it crosses threads. *In the tools* adds the kit's runs up, waits for another run's lock included, so runs side by side can pass
the whole opening. *Window memory after* is the working memory of the window engine's processes, read a moment later: it holds what
earlier pages left too, so only many openings say what a page costs.

**Agent choices, owner to revise:**

- **One capture for each opening**, so each can be opened in Scope by itself, and an opening cut short spoils no other.
- **The middle opening stands for the page**, not the average, and a change is said only from three openings in both versions, and
  only past a tenth and 50 ms.
- **Ranked by the time waited in all**, so a page opened often counts for more than a slow one opened once; the other order is a choice.
- **The program's start is a row of its own**, and a change of game on a page is kept but counted nowhere.
- **An opening while the window was hidden is not timed**, since a hidden window draws nothing. What is read ahead counts for no page.
- **No switch**: it is small, local, and holds no names of games or repositories.
- **Captures of a version unused for two weeks are offered on Clean up**; the figures stay in `page-speed.json`.

**For a stranger, and other games:** nothing here is about a game or this PC. Memory is told on Windows and Linux only; elsewhere
that column is a dash.

### Something to read after (built 23 Dec 2026, 0.214.0)

0.213.0 shows a page's last answer first, and *One opening* runs to the fresh one, so its gain could not be seen. *Something to read
after* runs from the choice of the page until that last answer is drawn.

**What it costs:** one more figure in the same capture. The window sends the same two messages, and the host writes the same one file.

**Agent choices, owner to revise:**

- **The note above a last answer is what tells it** (`KeptNote.svelte`), since every page draws the two together.
- **Openings left early count**, unlike in *One opening*: a person may leave because they had read it.
- **Empty, not a dash or a nought, where no opening showed one**, and how many did is said where not all did.
- **An opening cut short by closing the program does not say it.** That would take a message of its own.

## More pages show their last answer, and nothing is read twice (built 23 Dec 2026, 0.213.0; phobos-rimworld's slice sp-s3.5)

**The design is phobos-rimworld's `docs/development/companion-speed.md`, SP18**, which holds the owner's cards with every option. How
it works is in [architecture.md](architecture.md), "Last answers, and the same question asked twice".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read a page's last answer at once instead of a bar, on every page whose reading usually takes over a second |
| What does it stop them doing? | Changing something from an old answer: those buttons wait, as they did on Tests, Mods and Mod list |
| How does it change the way they work? | Going back and forth between pages while nothing changes costs no reading |
| What outside it notices? | A few more small files in `answers/`, and up to 32 MB of answers' text in memory |

**Risk: low.** An old answer could be taken for a new one: it says when it was read, its buttons wait, and one held in memory is given
only when a look at everything it reads found nothing changed. **Read again** always reads.

**The owner's answers (23 Dec 2026):** every page that usually takes over a second; an answer from an older tool kit is still shown,
unless its layout changed.

**What was found asked twice:** as the Mods page opened, the page list's own scan asked for the installed mods and the textures a
moment later, and only readings asked ahead could be joined. A page's can be now.

**Agent choices, owner to revise:**

- **"Usually" is the middle one of the last five readings on this PC.** So a page's first opening after this version shows no old answer.
- **Seven readings are held in memory**: Changes, both of Code health's, what the Code map opens with, Make-up, where the code notes
  each test, and what Texts opens with. The installed mods say whether the game runs, the Timeline reads this PC's history log and
  Tests reads the game's notes, which no look sees whole, so those are always read.
- **32 MB of text** at most, all let go when under a tenth of the PC's memory is free.
- **Designs and Settings never wait in the queue**: each takes about a second or less.
- **Saves and Search show no last answer**, since they read what the person chose there; nor does Game files, which is quick.

## The tool kit, ready before it is asked (built 23 Dec 2026, 0.215.0; kit 1.318.0; phobos-rimworld's slice sp-s5)

**The design is phobos-rimworld's `docs/development/companion-speed.md`, SP7 and SP20 to SP26**, with the owner's card and why a run
answers once rather than staying up. How it works is in [architecture.md](architecture.md), "Runs begun beforehand".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open pages of small readings a little sooner, and see Home fill sooner |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | Hardly at all: it is a small gain |
| What outside it notices? | Three small Python processes in Task Manager, and one more folder in the tools' cache and on Clean up |

**Risk: low.** Each answer comes from a process that has had no other question.

**Timed on 23 Dec 2026** with the installer's own Python and a kit with no compiled files beside it, middle figures of four runs on the
owner's PC while other work ran, so other days will differ:

| Reading | As before | Compiled files kept | Begun beforehand too |
| --- | --- | --- | --- |
| `claims list` | 0.13 s | 0.12 s | 0.02 s |
| `decisions list` | 0.15 s | 0.11 s | 0.03 s |
| `settings list` | 0.39 s | 0.26 s | 0.16 s |
| `manifest` (never begun beforehand) | 1.40 s | 0.69 s | |

**Agent choices, owner to revise:**

- **The environment is in a run's key.** Setup reads the PATH afresh after a program was installed, and a run begun before would not
  find that program.
- **The compiled files are in the tools' cache, by version of the Companion**, not in its data folder: the cache is where the person
  put what can be made again, and Clean up lists it already. By version, since Python tells a changed file only by size and time.
- **Three gone in a row stop new ones for ten minutes**, so a guard on the PC that ends them is not fed for ever.
- **They begin again after memory was short** at the next look, every half minute.
- **No setting.**

## Look again reads the page (built 24 Dec 2026, 0.217.0; phobos-rimworld's slice cg-s1)

**The design is phobos-rimworld's `docs/development/companion-seven-things.md`, CG1 to CG6.** The owner gave the go for the whole
order on 23 Dec 2026. How it works is in [architecture.md](architecture.md), "Pages kept in memory".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Press one button, or R, on any page and know that what they see was read just now, a mod subscribed to a minute ago included |
| What does it stop them doing? | Nothing. What they have not finished stays |
| How does it change the way they work? | No more leaving a page and coming back, or restarting, to see a change |
| What outside it notices? | The timings on About, where a page read again is a row of its own |

**Risk: low.** It only reads. The danger is to unsaved work, so each part that holds some keeps it and says so.

**Agent choices, owner to revise:**

- **A press asks nothing first**, even with work unsaved, since nothing is lost: the Edit board carries its changes over the new
  reading, and Publish leaves out only the text, order or cards being changed.
- **A mod gone from the PC leaves the Edit board's changes**, named in a line.
- **Memory and Performance read again too**, though the design had them read nothing: they answered R before, and a page that
  answers a press with nothing looks broken.
- **Chat, Explorer, the Guide and an added plugin's page say there is nothing to read again.** Explorer's snapshot is let go and
  taken by its own buttons.
- **It goes online only where that page's own switch is on.** Steam's page cache and the community lists keep their own ages; their
  own buttons fetch them now.
- **The games are read before the page**, so the page's time does not count them.

## The panel on the right stays in view (built 24 Dec 2026, 0.218.0; phobos-rimworld's slice cg-s3)

**The design is phobos-rimworld's `docs/development/companion-seven-things.md`, CG7 and CG8**, with the owner's card of 23 Dec 2026
("Stays in view").

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read a thing's history beside the page, wherever the page is scrolled to |
| What does it stop them doing? | Nothing. In a narrow window or at big text the panel is under the page, as before |
| How does it change the way they work? | A short page stays short while a long history is beside it |
| What outside it notices? | Pictures of the window, which open the panel out so they hold all of it |

**Risk: low.** It is the panel's place on screen alone.

**Agent choices, owner to revise:**

- **It is a stop for the Tab key only while it holds more than shows.**
- **At the top of a long page its last lines sit just under the window's edge**, as much as the bar above takes: scrolling on brings
  them up.

## A mod's pages and numbers (built 24 Dec 2026, 0.219.0; phobos-rimworld's slice cg-s2)

**The design is phobos-rimworld's `docs/development/companion-seven-things.md`, CG9 to CG14**, with the owner's card of 23 Dec 2026
("Steam, browser, Copy link").

| Question | Answer |
| --- | --- |
| What does it let the person do? | Open or copy a mod's page wherever it is named, copy its package ID and Workshop number, and find it by either |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | A link someone sends finds the mod at once, and two copies of a mod are seen before they confuse |
| What outside it notices? | The Steam client or the browser, on a press |

**Risk: low.** It reads and opens pages. A mod's own address comes from its files, so only a plain web address a listing gave is
opened, and only on a press.

**Agent choices, owner to revise:**

- **A mod with no Workshop page keeps the first button, greyed, with the reason.**
- **Copy link copies the web address**, which opens for anyone, not Steam's own.
- **Unsubscribe shows for the Workshop's copy even when your own copy is the one that loads.**
- **Each copy is an answer of its own in Go to anything.** Both lead to one row, with the copy named in the panel.

## Settings in play (built 24 Dec 2026, 0.220.0; phobos-rimworld's slice cg-s4)

**The design is phobos-rimworld's `docs/development/companion-seven-things.md`, CG23 to CG28**, on the owner's go of 23 Dec 2026.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what every mod's settings hold, what changed and when, and put a mod's settings back |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | "Which setting did I change last week?" is answered without the game |
| What outside it notices? | On a yes, one settings file in the game's own folder |

**Risk: medium, in one place.** Putting a file back writes into the game's folder. So it shows what would change first, waits for a
yes, refuses while the game runs or when the file is no longer the one it showed, and keeps the file it replaces.

**Agent choices, owner to revise:**

- **Mod list's views are tabs now**, as on the other pages. Older links still open the right one.
- **The page reads a summary, then one mod at a time.** Every value at once is about 28 MB on the owner's list.
- **A value that looks like a key is hidden by its name or its shape**, and stays with the host until Show it is pressed.
- **What changed goes back as far as the safe copies do**, and says the times are when they looked.
- **Files left behind are only listed.** The game never clears them, they do no harm, and a mod may come back. **The owner agreed** (card
  `cg-left-behind`, 27 Dec 2026); not chosen: putting one away on a press and a yes, or a group in Clean up.

**No other game's settings for now** (the owner, card `cg-settings-next-game`, 27 Dec 2026). Offered: Project Zomboid, Ostranauts, Kenshi.

## Packed copies and backups on their pages (built 24 Dec 2026, 0.221.0; phobos-rimworld's slice cg-s5.8)

**The design is the same record's CG22**; the packing itself is the tool kit's (CG14 to CG20).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Give most of the safe copies' and the backups' room back, seeing first how much |
| What does it stop them doing? | Opening an older save copy or backup straight from Explorer: Restore, or Go back, unpacks it |
| How does it change the way they work? | After one press the daily run keeps up |
| What outside it notices? | Nothing |

**Risk: medium, and held by the kit**: a plain copy or an older backup goes only after its packed twin was read back and matched.

**Agent choices, owner to revise:**

- **Packing is for the whole PC**, as the daily run is, and shows on every game's Safe copies.
- **The size after is a guess**, from the largest copy that waits.
- **Keeping files small in place will take only the big files**, save copies and indexes (the owner, card `cg-small-files`, 27 Dec 2026), when
  slice `cg-s8` is built. Not chosen: the many small decompiled files too.
- **Older backups pack together, not one by one.**
- **Clean up gives what removing a group frees, with what it holds beneath.** A packed backup alone frees little, since others share its files.

## Accepted tests, and the week's spot check (built 27 Dec 2026, 0.222.0; kit 1.334.0; phobos-rimworld's slice ta-s5)

**The design is phobos-rimworld's `docs/development/accepting-tests.md`, TA4 and TA7.** The kit decides what is accepted, what a fault
takes back and which rows the week draws; the page shows it and records the owner's word, with `spot` on an answer to the spot check.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Leave most rows alone, judge only what needs eyes, ears or taste, and check the machine's word on three rows a week |
| What does it stop them doing? | Nothing. Any row can still be passed, failed or taken back |
| How does it change the way they work? | The list stops growing at them: the number beside Tests is at most ten looks and the spot check |
| What outside it notices? | Designs, Changes and Make-up, which no longer count an accepted row as waiting |

**Risk: medium.** A row accepted wrongly goes unseen. The spot check, Take back and the stop after three wrong are there for that.

**Agent choices, owner to revise:** the looks' order (a proven row's look, then what is seen, heard or felt, then wording); a row taken back
by its owner stands with those a fault took; **Seen working** stays a shelf, asking nothing; the badge never counts looks past ten.

## Temporary patches that could not be checked (built 27 Dec 2026, 0.222.1; kit 1.337.0)

**The owner's request** (27 Dec 2026): "fix Companion's page to show not-found rows". Six rows of phobos-rimworld's list named mods that had
been renamed or forked, so nothing was compared, and the page's tick said they stay.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which temporary patches no update is being watched for, and which mods the tools keep that file from |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | A renamed mod is noticed at the next check, and its row corrected |
| What outside it notices? | Nothing; the row is corrected in the repository |

**Risk: low (agent's grade).** Of the seven lines for a screen: the list has its own opening sentence (1), a diamond and words rather than
colour (2), and counts only what was checked (3); there are no steps (4) or new keys (6).

**Agent choices, owner to revise:** listed before the touched ones; no **I've read it**, since reading can't mend it; an unknown answer is
shown with whatever the kit said. No test list row: it shows only while a row of the list is wrong.

## Rows accepted but for their wording (built 27 Dec 2026, 0.223.0; kit 1.338.0; phobos-rimworld's slice ta-s11)

**The owner's answer to card `ta-often-words`** (27 Dec 2026): "Accept them but for their words". 111 rows had run often with no fault and waited
only for somebody to say their wording is right. The kit now accepts them and keeps the wording as what is left.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Leave wording for last, or for ever, without holding a row back |
| What does it stop them doing? | Nothing. Such a row can still be passed, failed or taken back |
| How does it change the way they work? | Yours to look at starts with what must be seen, heard or felt; its last pages are reading |
| What outside it notices? | Changes, which no longer names such a row as waiting on its version |

**Risk: medium, as for every accepted row.** So the spot check draws these rows too: with their wording last on a long shelf, nobody might
otherwise ever look at one. A **No** there takes back every row accepted on the same note, which wrong wording alone does not deserve, so
the page says to press **Failed** under Yours to look at for that.

Of the seven lines for a screen: the shelf's own line says wording comes last (1, 5), the kind of claim is a word, never a colour (2), and
the count beside Tests counts a row once (3). There are no steps (4) and no new keys (6), and the shelf's empty line is as it was (7).

**Agent choices, owner to revise:** the spot check draws them; a proven row with only wording left is read last too, where 0.222.0 put it
first; the Accepted shelf still holds only rows with nothing left for you, so its number is smaller than the kit's count of accepted rows.

## Finished designs folded away (built 27 Dec 2026, 0.224.0)

**The owner's request** (27 Dec 2026): "I think the Design files for both phobos-rimworld and phobos-companion need a bit of a cleanup ... Some
have reached feature completition and therefore now need to be either archived or deleted". A design list is never deleted, because the
kit keeps every slice's name findable, so a finished one is put away on the page instead. The documents were tidied in the same change:
four finished ones went to [history/](history/README.md), and [later.md](later.md) holds only what is still to build.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See only the designs that still have work in them, and open the finished ones when wanted |
| What does it stop them doing? | Nothing. Every slice is still there, and a link to one opens the fold |
| How does it change the way they work? | The page is a list of what is going on, not of everything there ever was |
| What outside it notices? | Nothing |

**Risk: none (agent's grade).** Of the seven lines for a screen: the fold is named and says how many (1, 3), and its first line says what
finished means and where any look still waiting is (5, 7). There is no colour (2), no step (4) and no new key (6); Enter opens it, as any fold.

**Agent choices, owner to revise:** finished means every firm slice built and **no sketch left**, so a design whose last ideas are still
sketches stays in view; seen in play is not asked for, since Tests holds what waits for a look; the fold is closed each time the page is made
anew.

## Ask a session changes things (built 27 Dec 2026, 0.225.0, kit 1.340.0)

**The design is phobos-rimworld's** [companion-seven-things.md](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/companion-seven-things.md),
rows CG32 to CG37 (slices cg-s6.1 to cg-s6.6), with the owner's go of 23 Dec 2026: "Everything, in order". What the AI is sent is in
[ai.md](ai.md), and Publish's part in [publishing.md](publishing.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have an AI rewrite a text they are editing and compare it line by line; let a session change named files without asking; hand a note over without the clipboard |
| What does it stop them doing? | Saving over a file a session changed meanwhile |
| How does it change the way they work? | A note can end in a change, not only an answer |
| What outside it notices? | Sessions read the mark and the text being edited; Claude Code's panel opens, filled in |

**Risk: high for the text and the tick (agent's grade)**: a wrong text on a public page. So the AI has no tool that writes, its text goes in the
editor unsaved, the kit's check is shown first, the person's own text can be brought back, and the tick is off for every new note.

**Agent choices, owner to revise:** only Publish's Workshop page declares an editor so far; the card list beside it could be next; a text over
10,000 characters is not sent for rewriting; a note goes to Claude Code only through Visual Studio Code, whose address its own registry entry
gives; **Open screen notes in Chat** is a switch of its own, off, though the Chat page has one already.

## Files kept small in place, and mods' settings for an AI (built 27 Dec 2026, 0.226.0, kit 1.341.0)

**The design is phobos-rimworld's** [companion-seven-things.md](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/archive/companion-seven-things.md),
rows CG38 to CG42 (slices cg-s8 and cg-s9). The owner's answers: "Caches and the newest save copies" and "Offered, with marked values hidden"
(23 Dec 2026), and "Only the big files" (27 Dec 2026). How the disk's compression is asked for is in the kit's guide to safe copies, and what
an AI sees is in its guide to the reports server.

| Question | Files kept small | Mods' settings for an AI |
| --- | --- | --- |
| What does it let the person do? | Keep indexes and the newest save copies in less room, still readable by every program | Ask an AI what a mod is set to |
| What does it stop them doing? | Nothing | Nothing |
| How does it change the way they work? | Not at all, day to day | Questions about settings need no pasting |
| What outside it notices? | Clean up's sizes, and the daily run | Help on pages, the AI programs, the Chat page's agent |

**Risk: low for the files (agent's grade)**: the disk does it, a copy is hashed before and after, and a file written again is only large again.
**Moderate for the settings**: a value sent to an online AI can't be taken back. So the switch starts off, and the kit shows only what is
plainly harmless.

**Agent choices, owner to revise:** the first press is on Safe copies and not on Clean up, beside packing, which it resembles; the switch is one
for all three ways an AI asks, with a panel of its own, so it is seen whichever is used; pasted lines are never changed by the Companion,
so the panel says to copy them again.

## What is missing from the Code map (built 28 Dec 2026, 0.228.0, kit 1.342.3)

A follow-up of the kit's own fix: since 1.342.3 every `connections` answer, and the patch targets, carry `limits`, sentences saying which
built assemblies could not be read and why. The Code map drew such an answer as if it were whole.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Know that a picture, a list or "nothing changed" is not the whole of it, and why |
| What does it stop them doing? | Trusting an empty group that was never read |
| How does it change the way they work? | They look again after a build, rather than hunt for a patch that is there |
| What outside it notices? | Nothing: it only reads |

**Risk: low (agent's grade)**: it adds words, and reads again where an answer was kept before.

**Agent choices, owner to revise:** the warning takes the "something went wrong" colour, since the picture can mislead; it shows once a page,
gathered from every part; Follow along and Since you last played show it too, as they draw on the same answers. **Left as they are:** the
calls a commit changed, whose limits always say how they were read and stay under them, and the names in a file, whose limits are not shown.

## What a sort could not read (built 28 Dec 2026, 0.229.0, kit 1.344.1)

The same follow-up for the Mod list: a sort and its rules now carry `limits`, sentences saying which mods' assemblies could not be read, or
that no .NET SDK is here. Sort showed such an order as if every rule had been kept, just before **Use this order**.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Know that an order lacks some rules, and why, before they use it |
| What does it stop them doing? | Nothing: **Use this order** still works, since the rules that were read are still right |
| How does it change the way they work? | They sort again once a download or a build is done |
| What outside it notices? | Nothing: it only reads |

**Risk: low (agent's grade)**: it adds words, and changes no order.

**Agent choices, owner to revise:** the warning is the Code map's, with words of its own for a sort; it also shows after **Use this order**, which
sorts again as it writes; "the list keeps every rule" is never said while some could not be read. **Left as they are:** the page list's number of
mods a sort would move, since those moves are real; and What's wrong, which said it under its notes until 0.230.0 (below).

## What a mod list's check could not read (built 28 Dec 2026, 0.230.0, kit 1.346.1)

The last of the same follow-up. A check said it only among its notes, where the program could not tell it from any other, so an answer with
something missing was kept and shown first the next time. The check now carries `limits` too, and such an answer is never kept.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Know that a list called clean was not wholly looked at, and why |
| What does it stop them doing? | Nothing: every finding and change offered still stands |
| How does it change the way they work? | They check again once a download or a build is done |
| What outside it notices? | Nothing: it only reads |

**Risk: low (agent's grade)**: it adds words, and keeps one answer less.

**Agent choices, owner to revise:** the warning shows above the lists, **instead of** those notes, never both; a list with nothing wrong then
says "in what could be read". **Where no .NET is installed** the warning shows at every check, and no check is kept, as with a sort. **Left as it
is:** Steam not answering stays an ordinary note, and such a check is still kept: it is about the network, not the mods' code.

## Works in stages (built 28 Dec 2026, 0.231.0, kit 1.347.0)

phobos-rimworld's slice sub-yd-s8 (YD31b of its `docs/development/strategic-submarine-yard.md`; the owner's go of 16 Dec 2026): every work
built in stages in the newest save, where it is up to and what it waits for, with what wears beside it.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See the yard, and order a stage's goods ahead, without opening the game |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | They plan the next session from the page: which goods to make first, which refit the dock is wanted for |
| What outside it notices? | Nothing: it only reads |

**Risk: low (agent's grade)**: one more reading of a save, by the kit's own index.

**Agent choices, owner to revise:** a page of its own after Plans, since it is a question about a save and not about an attack; Shift+Y, for
"yard"; the kit's report is drawn as it is, with the totals above it. What a work costs before it is begun (the kit's `bills`) stays on
Reports. **How a page reads one report of the newest save moved from Plans to `newest_save.rs`**, which both now use.

## An older answer, set aside (built 28 Dec 2026, 0.232.0, kit 1.348.0)

A new card in phobos-rimworld reused an old card's id, and the Decisions page showed the old answer as the answer to it, so the owner would
never have been asked. The kit now counts an answer only for the card it was given to, and the page reads that from the kit, as it always did.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Answer a question that would have looked answered already |
| What does it stop them doing? | Nothing: answers given to a card's own question count as before |
| How does it change the way they work? | It doesn't, but for a line on such a card saying why it is open |
| What outside it notices? | Home's count of what waits, and what a session is told to act on, which both leave such an answer out |

**Risk: low (agent's grade)**: it adds words, and writes nothing.

**Agent choices, owner to revise:** one quiet line, not a warning, since nothing is wrong and nothing need be done about it; it does not
repeat the old answer, which belonged to something else.

## What was made and never offered (built 28 Dec 2026, 0.233.0, kit 1.349.0)

The owner, 28 Dec 2026: "make it impossible for a finished picture to go unoffered without the owner being told." Seven pictures were made that day
and two could never be picked. One card's place was a folder another card also gave, so picking that one answered it "none" (the kit refuses
a folder since 1.349.0). The other was refused for the same folder, and only a line in the job's record said so.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See a finished picture that could not be offered, why, and where it is, on Picks and on the plugin's page |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | They no longer count what they asked for against what came |
| What outside it notices? | Nothing: only the job's own record |

**Risk: low (agent's grade)**: it only shows, and keeps one more fact on a job's record.

**What counts** (agent's choices, owner to revise): a pick that was refused, by the Companion or by the kit; one the job made and its plan did
not name; one the plan named and the job made nothing of; and pictures or sounds that came for a job that then failed or was cut short. A
job the person stopped is no news to them. **Until they press Got it, or a later job offers the same**, it is shown, and the job's record and what
came for it are kept past the usual limits. Records from before 0.233.0 count too. It is on Home's Picks note and in the number beside
Picks. **The Companion does not offer it by itself without the place**: a session should know where a picture goes.

## Designs, searched and drawn as scales (built 30 Dec 2026, 0.234.0)

**The owner's request** (30 Dec 2026): "I want to neaten and tidy up the Designs page in Companion, maybe even make it look visually striking that
you are so good with doing ... It definitely needs a search function with filters and the like." With phobos-rimworld's 37 designs and 384
slices the page was 58,642 pixels tall; closed rows make it about 3,200.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Find any slice by a word, a version or a test row; see at once what needs them and what could start now |
| What does it stop them doing? | Nothing: every slice, step, link and handoff is still there, a press away |
| How does it change the way they work? | They start from the counts ("23 ready to build"), not from the top of a long page |
| What outside it notices? | Nothing: it only reads. An address can now name what is shown |

**Risk: none (agent's grade).** The seven lines for a screen: each part has a heading or a label (1); every scale's state has its own shape, and
the counts are its key, in words (2); each count says what it counts, and dates are whole (3); a slice's four steps keep their marks and
words (4); a state has one name on the counts, the rows and in the Guide (5); the tabs and the search box show their keys (6); a search
with nothing found says what to do next (7).

**How it is told apart.** A slice stands at one state only, so the six counts add up to every live slice. **"Ready to build" is stricter than Run
together's**: the kit's plan also calls ready a slice that only follows another ready one, in a later wave; here it still waits.

**Agent choices, owner to revise:** a scale for a slice, coloured along the band; "what needs you first" as the starting order, where the last
worked on came first; designs open by themselves while 40 slices or fewer are found; built slices in a fold; more than three records in a
fold; the filters, order and repository are part of the place, so Back returns to them, and the words typed are not, as on other pages; High
contrast draws what is built in one plain colour, by the owner's "keep it stark". **Left out:** a filter by subject. The only subject a list holds is its
record's folder, and finished designs' records move to an archive folder, so it would have missed them.

## The code behind a change, drawn (built 30 Dec 2026, 0.239.0, kit 1.375.2)

**The owner's request** (30 Dec 2026, with a picture of the code window): "Can we overhaul this and do it in a spectacularly visual manner
befitting of such a page and UI too, please, like the two awesome overhauls before it?" Their answers by card the same day: the window, the
Changes page and the Timeline page, all three ("Both, and Timeline too"); see all three pictures before choosing one ("Show me all three
first"); and it opens on the picture, which folds away once a file is chosen ("Picture first, then it folds").

| Question | Answer |
| --- | --- |
| What does it let the person do? | See how large a change was, where it was and what it took away before reading a line; and read the code with nearly the whole window for it |
| What does it stop them doing? | Nothing. The code is one press further away, and every key still goes straight to it |
| How does it change the way they work? | They choose a file by its size and place, where they read a list of names from the top |
| What outside it notices? | Nothing: it reads the same answer from the tools as before |

**Risk: none (agent's grade).** Before, the commit's words, the entries written with it and what a submodule's pin brought stood over the code, and a
commit of 13 entries left it a strip a few lines high.

**Three pictures of the same facts**, from one model (`src/lib/code/change.ts`): a wing of stained glass, a dragon's hoard and a rose window. Each
file is one piece, larger by the square root of its lines so that a file of one line is still seen; files stand with their folder's; lines
removed are broken glass or dark cracks, never a colour alone; a new file has a star. A folder is named by the deepest one its files share, in
at most seven groups. **The picture is kept from reading aloud and from the keyboard on purpose**: the list beside it says and does all it does.

**All three stay, with the switch in the window**: the owner's answer by card, 31 Dec 2026, "Keep all three".

**Where a picture is not exact.** A break in the wing is drawn smaller than its true share where only a few lines changed, or a commit of many small
edits would look like a ruin. The smallest files share one least size in all three. In a very long file the tools send only the first lines, so
the rest count as one more place in it. With hundreds of files a piece can be too thin to press; the list never is.

**Agent choices, owner to revise:** the wing first until another is chosen; the choice is kept in the window's own storage, not in Settings; **The
picture** is the first of the ways to read, in a row that is always first; O opens and folds it; plain blocks in a stark theme.

## The clutch: the Changes page, drawn (built 31 Dec 2026, 0.241.0)

**The second of the three pages the owner asked for** (their card of 30 Dec 2026, "Both, and Timeline too"). What it is drawn as is the agent's choice,
for the owner to revise.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See at once which versions were large, and whether they added, mended or changed things, and go to one with a press |
| What does it stop them doing? | Nothing. Every button the page had is there, and the page's own turning buttons too |
| How does it change the way they work? | They choose a version by its size and its kinds, where they scrolled through a list from the top |
| What outside it notices? | Nothing: it reads the same answer from the tools as before |

**Risk: none (agent's grade).** Each version of the page is an egg, each entry one band of its shell. Six eggs are a page, as before, and the next page's and
the last page's lie in small nests at the sides. A kind of entry has a pattern as well as a colour, so neither carries it alone; a kind outside
the known ones takes a spare pattern, so it can look different in two changelogs.

**What it cannot show:** how much an entry matters, or how long passed between two versions. **Only entries not yet in a version crack an egg**; a
numbered version marked as a draft in its heading is drawn whole, with the word still in its panel. A shell with no room for every band says how many are
drawn; the small egg at the head of a panel does not. In a stark theme the eggs are flat, with no cavern and no dragon.

## The copies made before each install (built 1 Jan 2027, 0.249.0, kit 1.390.0)

**Each install kept a whole copy of the data folder**, about 234 MB: 61 copies and 11.45 GB by 1 Jan 2027, when the owner had the older 56 deleted.
**What was measured first:** of five copies, 190 MB each could not be made again, yet only 6 to 12 MB was new in each; 106 MB of it was paid pictures.

**The owner's cards of 1 Jan 2027**, with what else was offered:

| Question | Their answer | Also offered |
| --- | --- | --- |
| How should copies get smaller? | In their own words: aren't originals "kept, as a record on GitHub, regardless? We might have missing steps here" | Leave out and keep once; only leave out; leave out pictures too |
| The pictures, once all 75 originals were found on GitHub | **Leave out, and check GitHub** | Keep them, once; leave out, no check; keep them, and check |
| When may repeated files be folded? | **A setting, off at first** | By itself; only on a press |
| How are old copies thinned? | **Asked for and typed** | A setting; both; never |
| Which always stay? | **The newest 5, and the last of each day for two weeks** | The newest 5; 10 and 30 days; with monthly ones |

**The missing step they asked about:** a session puts the originals on the art branches by hand some time after they came, and nothing checked it. Now the kit's
`records originals` looks for each one's very bytes on a GitHub branch, as last fetched, and the panel names any that is not there. Until it is, the live
folder and the records copies every 6 hours hold it.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what the copies take, and have the room back without losing one they may need |
| What does it stop them doing? | Losing a drive to copies nobody looks at; deleting them by hand in Explorer, where a stray press takes the wrong folder |
| How does it change the way they work? | Installs stop costing room worth a thought |
| What outside it notices? | Drive space sees less; the kit's `records restore` writes any folded copy out |

**Risk: high for thinning (agent's grade)**, which deletes for good, so it never runs by itself and has its typed number; low for folding, which loses
no file, and is off at first by the owner's choice.

**The screen's seven lines:** each part has its heading; no colour carries meaning alone; sizes have their unit and copies their date; thinning shows
what would go, then says the whole in one sentence; "copy" and "thin" are the words everywhere; it has no keys of its own; with no copies it says when
the first comes.

**Agent choices, owner to revise:** the timer looks every 10 minutes, and tries a copy that could not be folded again after 6 hours; no note on Home; what a
file looks like to count as paid (`plugins/jobs/*/answers` and `plugins/kept`, by its ending); cut-out versions are left out too, as they can be cut again.
**Limits:** empty folders are not in a folded copy, and a thinning gives back what was folded in the last day only at the next one.

## Open where you left off (built 31 Dec 2026, 0.248.0)

**The owner's cards** (31 Dec 2026): "Words and unsaved edits", "Where you were", "A line until Got it", "Until you decide". The design is SP11 of
[phobos-rimworld's record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/tools-and-code/companion-speed.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Close the window, or lose the power, in the middle of a sentence, and go on from there |
| What does it stop them doing? | Nothing: each half is a switch, and each thing kept can be let go |
| How does it change the way they work? | They need not finish or copy words out before closing. A long page can be written over days |
| What outside it notices? | Copies of their records hold what is half written too |

**Risk: low (agent's grade).** The two dangers are a secret kept, and old changes put over newer ones. A part with a secret box may not use it, which a
check holds; and changes to something that has moved on are set aside until the person chooses.

**Agent choices, owner to revise:** half a second between typing and the disk; ten seconds before a page counts as safe to open again; a page that was
still opening at the end is held once; what is typed on Settings, and in a plugin's settings, is not kept; nor is how far a page was scrolled, or an AI's
answer not yet taken; the panel is on the Games tab, under **When you close the window**; a thing kept is at most 1 MB, and there are at most 500.

## Drive space (built 31 Dec 2026, 0.247.0, kit 1.385.0)

**The owner's go** (31 Dec 2026): "make it a proper part of the toolkit", after D: was down to 7.2 GB free of 932. How it reads a drive, and what each
figure means, is the kit's `docs/drive-space.md`.

| The owner's card | Their answer |
| --- | --- |
| When it warns | "Two steps": getting full under 50 GB or 10% free, whichever is less; nearly full under 20 GB or 5% |
| Where it lives | "Its own page" |
| When it looks | "Also once a day by itself" |
| Its buttons | "Show in folder, Copy path" |

| Question | Answer |
| --- | --- |
| What does it let the person do? | See what fills a drive, level by level, and hear of it before the drive is full |
| What does it stop them doing? | Nothing. It never deletes, and it never says that a thing may go |
| How does it change the way they work? | They look for the few large things first, where they used to hunt through folders |
| What outside it notices? | The disk: a look reads the whole drive, once a day |

**Risk: low (agent's grade).** A look only reads. It took 10 seconds for about a million files and under two minutes for 4.4 million, on this PC's drives,
and the daily one may come while a game runs. It waits in the lane that holds nothing up.

**Agent choices, owner to revise:** its key, the backslash, with **J** and **K** along the rows; its place under Tools; the 60 largest of each level, the rest as one
line; changes from 100 MB; the daily look's times; **Remind me in a week**, which ends sooner if the drive gets worse; Home's line in First
steps too, for someone with no game; names covered in pictures and kept from an AI, and folders as opaque words in an address.

**The seven lines for a screen:** (1) each part has a heading; (2) the bars and the warning marks have words beside them; (3) sizes say their unit, and
the look says when it was made; (4) it has no steps; (5) "getting full" and "nearly full" are the same words on Home; (6) its keys are in the Guide
and on the keys' own list; (7) a drive never looked at says to press **Look now**.

## By the clock, and a note by e-mail (built 31 Dec 2026, 0.246.0)

**The owner's goes** (31 Dec 2026, by card): "Stay by the clock", "Faster start", and, of the notes by e-mail, "Yes, go". The designs are
[companion-squared.md](companion-squared.md) (SQ28 to SQ30) and [notes-by-mail.md](notes-by-mail.md) (SQ37 to SQ47).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Leave the PC and still hear that something waits; close the window without ending what it does for them |
| What does it stop them doing? | Ending it by the cross, unless they chose that: once it stays, **Quit** is on the icon |
| How does it change the way they work? | They look at the phone, not the PC, to learn whether a session is stuck |
| What outside it notices? | A mail server, an address, an entry in Windows' start list if they ask for one, and an update that arrives while they are out |

**Risk: medium (agent's grade)**, for the mail: it is the first thing the Companion sends about the person by itself. So it starts off, holds a count and no
words, and needs an account they set up. The password is in the system's key store. For staying: low, since the first close asks.

**Agent choices, owner to revise:** staying is what the setting starts at, though the question comes first; looking for updates every six hours; "nothing
runs" means no tool at work, reading or changing, and nothing being fetched (a snapshot and a talk with an agent end with the window, as before); away is ten minutes with no key and no mouse; a click opens
and a right-click has the menu, as other programs there do; the settings are on the Games tab, beside what else runs behind the window; the window is
made afresh each time, so by the clock it costs no memory for a page nobody sees.

## The large pictures fold (built 31 Dec 2026, 0.245.0)

**The owner's answer** (31 Dec 2026) to whether the pictures on Changes and the Timeline should stay open: "Let the user decide in settings, maybe?"

| Question | Answer |
| --- | --- |
| What does it let the person do? | Go straight to the list, on one page for now or on both for good |
| What does it stop them doing? | Nothing: one button brings the picture back |
| How does it change the way they work? | Somebody who reads the list each day no longer scrolls past the picture |
| What outside it notices? | Nothing |

**Risk: none (agent's grade).** Settings, Look and keys, has three choices: **Open** (the start, as before), **Folded away**, and **As I left each one**.
The button above each picture works whatever is chosen; under the first two its press lasts until the page is opened afresh. A folded picture
is not drawn at all, so the page opens sooner. The key to the marks stays when the chart is folded, since the days use the marks too.

**Agent choices, owner to revise:** a picture is open or folded, with no smaller size, since both draw their words at reading size; the choice is kept in the
window's own storage, as the text size is; no key of its own, for want of a free one that means the same on both pages.

## The chart: the Timeline page, drawn (built 31 Dec 2026, 0.242.0)

**The third of the three pages the owner asked for** (their card of 30 Dec 2026, "Both, and Timeline too"). What it is drawn as is the agent's choice,
for the owner to revise.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which mods had a busy time and when, which rose, merged or ended, and what sort of day each was, before reading |
| What does it stop them doing? | Nothing. Each day of each mod is still a button, and each name still shows that mod alone |
| How does it change the way they work? | They find a day by its shape on the river, then read it mod by mod, where a day was one long list |
| What outside it notices? | Nothing: it reads the same facts from the tools as before |

**Risk: none (agent's grade).** Each mod is a river, from the day its changelog began to the sea, which is now. The rows are ordered so that no river crosses
another. The hills, the woods and the sea dragon are only there to look at, and the key says so.

**What it cannot show:** a river's width counts things that happened, never how large they were, so one commit that adds a hundred settings makes a very wide
day. Days when nothing happened at all are left out, so length along a river is not even time; two strokes mark each gap. Facts that name no mod, such as a
change to the mod list, have no river and stand in the days alone. A day's sum adds up entries, where one fact holds several.

**Speed:** the whole chart is worked out once for each answer, and its cost to draw was brought from about 41 to 17 thousandths of a second a frame at 2,560
pixels wide (measured in a browser with 7,727 facts of a real history). A history of hundreds of mods over years takes seconds to work out, so the
chart waits until the window's width has held still.

## The page list, one side at a time (built 1 Jan 2027, 0.253.0)

**The owner's words, 1 Jan 2027:** "I feel that we need to reorganize our navigation system too." By card, what bothers them: "Too many at once, Pages are in
odd groups, Game and agent work mix". How to settle it: "Just build your best one". So the layout is the agent's, for the owner to revise.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See only the pages for what they are doing: agent sessions, a game, or the code |
| What does it stop them doing? | Seeing every page at once, unless they choose **Every page at once** in Settings |
| How does it change the way they work? | At most about half the list is read at a time. Decisions and Designs are found beside the sessions that asked |
| What outside it notices? | Search starts in the context of the side the person came from |

**Risk: none (agent's grade).** No page, key or address changed.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | Each side, group and page, for the eye and for a screen reader |
| No meaning on colour alone | The side shown is pressed, bold and filled as well as coloured |
| A figure is never cut | What waits on a side out of sight is counted on its button |
| A step shows its answer | It has no steps |
| One name for one thing | The pages keep their names. The side is **Agents**, as its group was, since **Sessions** is a page |
| The keys that work are shown | Each page's beside it; the next side's in the buttons' tooltip, the **?** list and the Guide |
| An empty screen says what to do | A side with no page is not drawn; a page with nothing says why |

**Left out of the list, with the strong reason `rules/designs.md` asks for:** a page for which the chosen game's tools have nothing cannot exist in that game
(the owner, the same day: "For the Rimworld stuff, can it be enabled when Rimworld is only selected"). Which pages those are is read from the kit's manifest,
by surface, so no game is named here. While the answer is not known, or the game's tools are off or missing, nothing is left out.

**Agent choices, owner to revise:** the three sides and the groups in them; Tests, Texts and Publish with the code; Chat with the agents; Reports, Safe copies
and Drive space folded into Tools; the agents' side first; Alt + T; turning the list leaves the page where it is.

## Quiet while a game runs, texts that changed, and a budget for the start (built 1 Jan 2027, 0.253.0)

**The owner's go, 1 Jan 2027**, by card: "Small finishers", among four pieces for one version. They are phobos-rimworld's slices `sp-s8` and `sp-s10`, and the
count of player texts that want another look, left over from the Texts page.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Play with the Companion open, knowing it asks less of the computer; and see from Home which player texts changed since they were answered |
| What does it stop them doing? | Background readings competing with a game, answered texts going stale unseen, and the start growing unseen |
| How does it change the way they work? | No need to close it before playing. A session whose commit makes the start heavier is told at once |
| What outside it notices? | The page list, Home, the status bar, the activity strip, and every session that runs the gate |

**Risk: none (agent's grade).** To know that a game runs, the program newly reads two values Steam keeps in the registry (which game is running, and where
Steam is) and the name in that game's manifest. It writes neither and sends nothing.

**Agent choices, owner to revise:** 15 seconds of rest after each reading ahead, and a look by the clock one time in three; only games on the list of games
count; texts marked wrong are not counted among those to look at again; the gate refuses a start larger than its budget at once, with about 5% of room, and
only notes a slow page, since a busy computer makes one slow too.

## What only some games have (built 1 Jan 2027, 0.253.0, kit 1.394.0)

**The owner, 1 Jan 2027:** "For the Rimworld stuff, can it be enabled when Rimworld is only selected, unless we can find uses for other games?" Uses were found:
Kenshi, Workers & Resources and Project Zomboid each have one or more. Which game has what is a file of data in the kit, so nothing here names a game.

| Question | Answer |
| --- | --- |
| What does it let the person do? | See whether starts are getting slower, see when and how a game crashed beside what changed that day, and find what they made |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | A slow start or a crash is looked up beside that day's changes, not searched for in folders |
| What outside it notices? | Nothing. The kit keeps starts and crash readings in its own cache, which can be thrown away, and nothing leaves the PC |

**Risk: none (agent's grade).** It reads the games' files and changes none of them.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | The tabs are **Files and space**, **Starting up** and **What you made**; each button names its thing |
| No meaning on colour alone | A crash has its own mark and words, and the chart's figures are in words too |
| A figure says its time and unit | Each start has its day and time, and how long it took in minutes and seconds |
| A step shows its answer | **Read this crash** opens under the crash, and **Show in folder** opens on the file |
| One name for one thing | A start is a start and a crash a crash on both pages |
| The keys that work are shown | The page's ordinary tabs |
| An empty screen says what to do | No tab where a game has none. With fewer than two timed starts, a line says the chart comes with the second |

**What it cannot show:** starts from before the record begins, a crash that left no file, and why a start was slow. A crash near a power cut is never declared to
be one or the other. RimWorld's times come from the Startup Impact mod's own records, so without that mod there are none.

**Agent choices, owner to revise:** the newest 500 starts are kept and 60 drawn; "when made" is the day a file was last saved, and says so; crashes stand in the
day's list and not on the river chart, since they name no mod; a crash from a minute before the PC went off to two minutes after may be the power's doing; copies
of a crash within two minutes count as one; Windows' own crash files show even with a game's tools off, as they need none of them.

## Our own records on Search (built 1 Jan 2027, 0.253.0, kit 1.394.0)

**The owner's choices, by card, 1 Jan 2027:** "Search our records" is in this batch, and who may search notes and conversations is "Me, and sessions if I switch it
on". The idea is theirs of 31 Dec 2026, asking what Elasticsearch would do here; the kit's own Search was found to be enough.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Type a few words and find where something was decided, answered, written down or said, in any repository, and read it with what stands around it |
| What does it stop them doing? | Nothing. It stops notes and conversations being read before their switch is on, and an index outliving its switch |
| How does it change the way they work? | Records sits beside Play and Code on Search, which no longer needs a game |
| What outside it notices? | A session can ask the kit's `record-search` for records and answers. With the third switch on, what it finds in notes and conversations goes to its AI service, and the switch says so |

**Risk: moderate (agent's grade)**, for the two private sources: conversations hold anything a person ever typed. So both are off at first, a command of their
own reads them for the person alone, and it refuses inside an agent's session. **Help on a page and What next's sorting never get them**, whatever is on.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | Each source and each repository is named |
| No meaning on colour alone | A match is marked in the text, and the matching entry says **The match** |
| A figure is never cut | Counts are whole |
| A step shows its answer | A count shows its matches, a match its words, and the last step the entry among its neighbours |
| One name for one thing | **Your own records** throughout |
| The keys that work are shown | Search's own keys work here as before |
| An empty screen says what to do | It says what to type. A source that is off has a button to its switch |

**What it cannot show:** what an agent's helpers wrote among themselves, and which option was picked on a question card inside a session, since that comes back as
a tool's answer and those are never read. The card's question is found.

**Measured on the owner's PC:** the first build took about 20 seconds for the records and 22 for the conversations, and the next ones 2 seconds or less. A
question is answered in under 0.3 seconds. The records' index takes about 206 MB and the conversations' 116 MB.

**Agent choices, owner to revise:** only repositories on the games list are read; every reading the kit keeps from AI programs is now refused in Chat, not only this
one; Chat follows the switch for sessions; a private match's words are dropped when its panel is left; any letters inside a word can be searched for, which
likely accounts for much of the records' index.

## Joined statements on five pages (built 1 Jan 2027, 0.253.0, kit 1.394.0)

**The design is [joined-statements.md](joined-statements.md)**, slices 2 to 5, with the owner's go of 1 Jan 2027 by card.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Know what matters about a row, a version, an error or a mod from the page it is on |
| What does it stop them doing? | Carrying one page's facts in their head to another; trying a row whose version is not in the game; trusting a verdict without knowing its code has changed |
| How does it change the way they work? | A list is read for its lines first, and another page is opened to act |
| What outside it notices? | Agent sessions, through the same report |

**Risk: none to the game, saves or mods (agent's grade)**: it only reads. The risk is a confident sentence that is wrong, so each says how sure it is, and "can't
tell" gives its reason.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | **About this** has a heading naming the thing, and each line's button names what it is about |
| No meaning on colour alone | Every line is a whole sentence; "by time" and "by name" are words |
| A figure is never cut | Counts are in the sentence, and what was not followed is counted too |
| A step shows its answer | It has no steps. While it reads it says so, and shows the last answer with its time |
| One name for one thing | **About this** in the panel, the keys' list and the Guide |
| The keys that work are shown | Alt + V is in the **?** list, Settings and the Guide |
| An empty screen says what to do | With nothing chosen, it says what to press on that page |

**Agent choices, owner to revise:** Alt + V, since Plans has Shift + I; About this stands above Follow along; only errors are followed, not warnings; Workshop updates
go back 30 days; at most six places of code are followed for a row, and the rest are counted; a page's lines leave out the slow question of whether code
changed, which the chosen thing's own answer then adds; "its code changed" is exact only when the verdict kept its version; costs compared across different
saves say so; the Mod list's rows use a few words, with the sentence in the details.

## A theme that changes by itself (built 1 Jan 2027, 0.254.0)

**The owner's idea and go, 1 Jan 2027**: "randomly change your theme to one within a designated list every 24-hours", then "start with daily theme". It is the
first of the ideas in [delights.md](delights.md).

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have a window that looks new each morning, from the themes they like |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | It doesn't. The themes they have are seen, instead of one of them for ever |
| What outside it notices? | Code colours from VS Code are made readable on each new theme; charts, sound pictures, diagrams and the globe are drawn again |

**Risk: none (agent's grade).** It keeps one small file of its own, and uses only themes already on offer, each checked as before.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | **Change by itself** and its two groups of buttons are headed; each tick names its theme |
| No meaning on colour alone | The theme in use is named in words, in the status bar and on its card |
| A figure is never cut | It has none |
| A step shows its answer | Each press says what it did, and **Each day** says that today keeps its theme |
| One name for one thing | **Surprise me**, **Change by itself** and **May come by itself** everywhere |
| The keys that work are shown | It has none of its own |
| An empty screen says what to do | With fewer than two ticked it says to tick two or more |

**Agent choices, owner to revise:** the day turns at 4 in the morning at first; the theme changes when the person comes back to the window, or at their first
press after half an hour, never by a clock; the status bar names it, where the idea had a line with three buttons, so nothing has to be put away each morning;
every theme is ticked at first but for stark ones; a theme chosen by hand stays until the next change; **Keep** switches the changing off.

## Linux, as a preview (built 1 Jan 2027, 0.255.0)

**What works there, what does not, and how it is built: [linux.md](linux.md).** The owner's order of 31 Dec 2026, "Linux next, before signing", and three cards of
1 Jan 2027: the build tools in the Ubuntu on their own computer, "Yes, in my Ubuntu"; a Linux computer of theirs to look on, "Yes, Ubuntu or Debian kind"; the
first release, "As a preview".

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have their agent sessions take turns, and see what they did, on the system many of them work on |
| What does it stop them doing? | Nothing. It keeps them from thinking it finished: each release says it is a preview |
| How does it change the way they work? | It doesn't on Windows. On Linux there is a window where there were only commands |
| What outside it notices? | GitHub: two machines build each release, and a fourth part of each check runs on Linux |

**Risk: low to games, saves and mods (agent's grade)**, which it treats as on Windows. The risk is the promise that the window has no network, which another
engine must now keep; so it is attacked there before each version. A plugin's page that never stops still holds the whole window up on Linux.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | No new part; **Start when you log in** is named for what it does on both systems |
| No meaning on colour alone | Nothing new is shown by colour |
| A figure is never cut | It has none |
| A step shows its answer | The switch says what it did. A copy that can't update itself says so, and where to get the next one |
| One name for one thing | **Start when you log in** on the page, in the Guide and in the test list |
| The keys that work are shown | The same keys, and the same list of them |
| An empty screen says what to do | The same screens as on Windows |

**Agent choices, owner to revise:** those in [linux.md](linux.md#agent-choices-owner-to-revise); starting when you log in is offered only to an AppImage, which is one
file that stays where it was put; a game's tools made for Windows are refused on Linux by what is in them, not by their name.

## Small surprises, and their switch (built 1 Jan 2027, 0.256.0)

**The owner's go, 1 Jan 2027**, for step 2 of [delights.md](delights.md): a smile in Go to anything, petting the sleeping dragon on Sessions, a bird in the night
sky, and one tab that names them all.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Find three small things that are only there to be liked |
| What does it stop them doing? | Nothing. Enter on the greeting goes nowhere, so the smile is not left behind |
| How does it change the way they work? | It doesn't, and must not: no count, no reminder, no reward |
| What outside it notices? | Nothing. Which were found is kept in the window's own storage, for the Secrets tab alone |

**Risk: none (agent's grade).** They read nothing, start nothing and write no file.

- **Hidden from the eye, never from the record.** `src/lib/play/secrets.ts` is the one list; the Secrets tab shows it, and a test holds each to it.
- **Off means not loaded.** `PlayPart.svelte` is the one way onto a page: while Play is off it never fetches the part, and a part that fails shows nothing. What
  stays is the switch, the tab's own words and the six signs of the greeting. A screen test counts what is fetched.
- **What can be pressed is a button over the picture**, since a picture is read as one thing: as large as the sleeping dragon, and 92 by 64 for the bird, which
  waits while it is pointed at or has the keyboard.
- **The dragon's colours and its head live once** now: `.dragon-colours` in `app.css`, and `headShapes` in `levelDragon.ts`.

| A screen's line | How it is met |
| --- | --- |
| Each part has a name | The dragon and the bird are named buttons; what they do is said to a screen reader too |
| No meaning on colour alone | They have no meaning. Found and Not found yet are words |
| A figure is never cut | The one count is a sentence |
| A step shows its answer | The eye, the smoke ring, the smile and the shout are the answers, each for four seconds |
| One name for one thing | **Play** is the switch, **Secrets** the tab |
| The keys that work are shown | The Secrets tab gives the person's own key for Go to anything |
| An empty screen says what to do | With Play off, the tab says so and leads to the switch |

**Agent choices, owner to revise:** Play starts **on**; the tab stays while Play is off, with nothing loaded; the eye and the shout last four seconds; the first bird
comes 5 to 20 seconds after The night's story is opened, later ones 1 to 3 minutes apart, each crossing in 30 seconds; three birds (a pelican, a magpie and a
cockatoo), by chance; none sets off while a game runs; only The night's story has a bird, not the small sky on Sessions; a stark theme gets a plain eye to press, a
bird in outline that sits, and the words without the dragon.
