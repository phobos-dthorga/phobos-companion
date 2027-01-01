# Joined statements: what two services can say together (design, 5 Dec 2026)

**Status (1 Jan 2027):** **slices 1 to 5 are built**: 1 on 5 Dec 2026 (phobos-modkit 1.177.0, the Companion 0.145.0), 2 to 5 on
1 Jan 2027 (1.394.0 and 0.253.0), each on the owner's go. [What slices 2 to 5 built](#what-slices-2-to-5-built) says what stands now.
Slice 6 waits for their word. The findings, the counts and the **Today** columns are of 5 Dec 2026, **before** slice 1.

**The owner's request** (5 Dec 2026): "when it comes to creating cross-links of information between one service and others in
Companion, what can we undertake to further enhance the value of information given to the end-user and lessen the need for having to
traverse as many pages as before?" And, the same day, what they meant by value: "It's maybe not so much as providing more information
(although that's absolutely valid in its own right too), because we have plenty of that, but improving the quality of information
given, moreso."

## Read this first (gotchas)

- **This is the second round of cross-links.** The first (0.19.0, [cross-links.md](cross-links.md)) built the roads: addresses, the
  trail, Go to anything, links between pages. Nearly all of them move you. This round says something on the page you are already on.
- **Two faults in today's data come first**, because every statement below would repeat them ([What stands in the
  way](#what-stands-in-the-way)):
  - **More than 530 of the test list's 1,400 or so rows are filed under a D'thorga Framework version they never name.** All but one
    name Radio Framework. Changes lists 423 of them under the wrong mod's versions today.
  - **Four test row numbers each name two different rows**: 41, 42, 881 and 882. Two of those rows have lost their evidence by it.
- **The tool kit makes every join; the window only shows it.** A page never works one out for itself (phobos-modkit
  `docs/first-class.md`, principle 5).
- **"New since" is never "caused by".** A statement made by time says what came first, not what did it.
- **Nothing appears only on hover**, and nothing here adds a page.

## The test for every idea

**Does the join say something neither service can say alone?** If not, it is a plain link, and belongs in
[Plain links still missing](#plain-links-still-missing).

| A link that moves you | A joined statement |
| --- | --- |
| Row 980: open Tests | Row 980: **not in your game yet.** It waits on Medical 0.42.0; you have 0.41.2 |
| This error: open the Code map | This error is in code **changed two days ago** by "Nearest helper goes". It was first noted in the next run |
| This entry: show the code | This entry: **three rows wait for your word** on its version, and it came with one setting you have not looked at |
| This recording: open Mods | This recording was made on Framework 0.397.0. **You now have 0.398.1** |

(The figures are examples, not readings.)

**The model is already in the program**: `CostTag.svelte` (0.119.0) puts one fact from Performance on Mods, the Mod list, the Code
map and other authors' code. You read it where you are, and pressing it is optional.

## Owner's choices (5 Dec 2026, by question card)

Each card as put, the chosen option first and marked.

**Where should a joined statement appear?**

- **Chosen: a line and the side panel.** One short sentence on the thing itself for the verdict that matters most. The right-hand
  panel, which today holds only fixed text for each page, gives the full account of whatever is in focus. One key moves you into it.
- Side panel only: lists stay as they are. Nothing grows taller, but you look across to learn anything.
- Lines and chips only: everything on the thing itself, as the cost chip does. Simplest to read in place, but rows grow taller and only
  two or three facts fit.
- A dialog on one key: "Everything about this" over the page, and Back closes it. Nothing is visible until you ask.

**Should every product get one fixed ID that never changes?**

- **Chosen: yes, a fixed ID each.** The kit keeps one list: each product's ID, with its folder, package ID, changelog, Workshop item and
  every name it has had. Every tool's record carries the ID beside the name it shows, and nothing is matched by words. It works for mods,
  tools and the Companion itself, in every game.
- Use the package ID: it exists today and never changes, but tools, the Companion and games without package IDs would need something
  else.
- Keep names, add a table: least work, but a name missing from the table still fails without saying so.

**How much should the page say about how sure a statement is?**

- **Chosen: only when it is not exact.** Exact statements are plain. One made by time or by name carries a small mark saying so. Where a
  join cannot be made, the page says "can't tell" and why, never "none" or a blank.
- Always say how: a mark on every line, including the many that are exact.
- Show exact ones only: nothing doubtful is shown, but you cannot tell "left out" from "nothing to say".

**Which things most often take several pages to understand?** (more than one could be chosen)

- **Chosen: all four offered.** A version or entry; a test row; a fault in the log; a mod in the Mod list.

## What each thing would say

**How sure** is one of four:

| How sure | Means | Shown as |
| --- | --- | --- |
| **Exact** | Both sides hold the same key: a commit, a version of a known product, a method's full name | Plain |
| **By time** | The nearest thing before or after | Marked "by time" |
| **By name** | Words matched | Marked "by name" |
| **Can't tell** | A key is missing on one side | "Can't tell", and why |

The **Today** column says whether the data can back it now. "After 1" means after slice 1 ([Suggested order](#suggested-order)).

### A version or an entry (Changes, Mods, Publish, Home)

**The line:** the first of these that is true: *not in your game yet*; *new errors noted in its first run*; *3 rows wait for your word*;
*in your game, every row passed*.

| Id | It answers | Joined from | How sure | Today |
| --- | --- | --- | --- | --- |
| JS1 | Is it in my game? | The version, with the install record (`installs status`) and the version the last run loaded (the game's log) | Exact | The install record: yes. The log: not read yet |
| JS2 | Is it tested? | The version, with the test rows naming it and their verdicts | Exact for a version. By name for one entry: rows name versions, and only the changelog's prose names rows | After 1 |
| JS3 | Did it bring settings I have not looked at? | The entry's commit, with the settings history's commit and your Looked at marks | Exact for the commit. One commit can write several entries, so it says "came with", not "added by" | Both keys are there; no tool joins them |
| JS4 | Did errors start with it? | The first run that loaded this version, with that run's new errors (`mod-list` runs). Stronger where an error's stack names code the version changed | By time; the stack's method is exact | After the log's versions are read |
| JS5 | Did it change what the mod costs? | Recordings before and after it (`mod_versions`, kept since kit 1.153.0) | Exact for the version. The cost is a measurement: only like with like | Newer recordings only |
| JS6 | Is it on the Workshop? | The version, with `uploadedVersion` in the Workshop catalogue | Exact | Nothing to show: none of the 9 mods has a Workshop item yet |

### A test row (Tests; also where Changes, Mods and the Code map name one)

**The line:** *not in your game yet: waits on X, you have Y*; *its code changed since your verdict*; *seen working by the game: say
so?*; *ready to test*.

| Id | It answers | Joined from | How sure | Today |
| --- | --- | --- | --- | --- |
| JS7 | Can I test it now? | The versions the row names, with what is installed | Exact | **Would be wrong today** for rows naming Radio Framework. After 1 |
| JS8 | Has its code changed since my verdict? | The verdict's time, with the commits that changed the code noting the row (`test-pass code`, then `connections history`) | By time, until a verdict keeps the versions it was given on. Can't tell for a row no code notes | Every part is there; no tool chains them |
| JS9 | Has the game seen it working, and on which version? | The game's own notes, with the row's versions | Exact | On the page already; the version would join the line |
| JS10 | Did its code fail in the last run? | The log's stack methods, with the code noting the row | Exact, by a method's full name | Both keys are there; no tool joins them |
| JS11 | Which entry and design does it come from? | The version's entries; a design ID in the row's words, such as RD13 | By name | Design IDs repeat between records, so a record's path must go with each |

### A fault in the log (Logs; also Home's and the Mod list's notes of new errors)

**The line:** *first noted in this run, after D'thorga Framework 0.449.1 was installed*; *noted since 24 Nov*; *can't tell when it
started*.

| Id | It answers | Joined from | How sure | Today |
| --- | --- | --- | --- | --- |
| JS12 | When was it first noted? | The error's signature, with each run's new errors (82 runs kept since 22 Nov 2026) | Exact for what was kept. Each run keeps at most 20 new errors, and only compares a run that loaded a save with another that did | Yes, with those limits said |
| JS13 | What changed just before? | The time between that run and the one before it, with installs, mod list changes and Workshop updates | By time | Installs and list changes: yes. Workshop: only each item's newest update is known |
| JS14 | Which version of our mod was running? | **The log's own line**: "[D'thorga Framework] 0.449.0 loaded." Our mods write it at every start (`LoadReport.cs`) | Exact | The lines are there; the kit's log reader does not read them |
| JS15 | Whose is it? | The log's clues (a namespace, a file, a folder), with the mod's package ID | Exact or by name, by the clue | On the page; its sureness is not said |
| JS16 | What last changed that code? | The stack's method in our code, with its commits and their entries | Exact for the commit | Reached by three presses today (L1) |
| JS17 | Is it known already? | The known problems feed, and our temporary patches' members | Exact for a member | Can't tell whether a report is drafted or posted: that is kept in prose, outside the kit |

### A mod in the Mod list (Mod list; also Game files' list of updates)

**The line:** *its last update changed a method we patch*; *named by errors in your last run*; nothing otherwise, since most of a list
of hundreds has nothing to say.

| Id | It answers | Joined from | How sure | Today |
| --- | --- | --- | --- | --- |
| JS18 | Do we patch it, or tie in with it? | Our Harmony targets by the assembly's owner; our mods' optional needs by package ID | Exact | Yes (`rimworld-patches targets`, the generated needs table) |
| JS19 | Did its last update touch what we patch? | The assembly archive's newest two copies, with our targets | Exact for an archived file. Can't tell otherwise | Yes, for archived files |
| JS20 | Do errors name it? | Each run's `error_mods`, with its package ID | By the log's clue: named by an error is not the same as at fault | Yes |
| JS21 | What does it cost? | The newest recording | Exact by package ID | **Built** (`CostTag`, 0.119.0) |
| JS22 | Is its author active? | Its Workshop page | Read on a press, online | **Built** (What players say, 0.107.0) |

### Smaller ones, after the four

| Id | Thing | It would say |
| --- | --- | --- |
| JS23 | A save | Which of our versions last wrote it, and whether you now run older ones (the version ledger in the save: exact) |
| JS24 | A setting | Which change brought it, when, and whether yours still equals the default |
| JS25 | A performance finding | The version it was measured on, and whether the mod has changed since |
| JS26 | A decision | Which record it comes from, opened there; and, once answered, whether it has been acted on (needs the ID kept after the answer) |
| JS27 | A claim | Whether the version or row it names has been committed since (needs claims to hold more than free words) |

## What stands in the way

Each was checked in the files on 5 Dec 2026.

| # | Found | What it does today | What it needs |
| --- | --- | --- | --- |
| W1 | **Rows naming another mod's version are read as the Framework's.** `testpass.row_versions` looks for "Framework 0.97.0" and skips it after another capitalised word, so "Radio Framework 0.97.0" is skipped, but **"(Radio Framework 0.97.0" is not**: the word before it starts with a bracket | More than 530 rows that name no D'thorga Framework version are given one (531, then 540 an hour later, as another session added radio rows). Changes lists 423 of them as waiting under that Framework version. **JS7 would call a row for Radio Framework 0.206.0 "ready to test" because Framework is past 0.206.0** | A fix in phobos-modkit, with the bracket in its test |
| W2 | **Five of the nine mods are not named in the test list's `versionNames`**: Radio Framework, Vehicles, Patches, Chemistry and Water Tap | Their versions never show their waiting rows. By the kit's own reader, 592 rows name a Radio Framework version, 161 Vehicles, 56 Patches and 13 Chemistry | The product list below, which replaces `versionNames` |
| W3 | **Rows 41, 42, 881 and 882 each appear twice** in phobos-rimworld's test list, as different tests | A verdict on one lands on both, and an address opens only the first. No verdict has been given on any of them yet. **The evidence map names 881 and 882 twice too, and JSON keeps only the last**, so The long wire and The SWR meter have lost the notes that would show them seen working | New numbers for one of each, and a check in the test list's own tests |
| W4 | **One mod goes by four names across the pages**: folder (Mods, Publish), display name (Logs, Performance, Explorer, Timeline), package ID (Mod list, textures) and product name (Changes, Timeline) | Pages match words, which breaks silently on a rename | The product list |
| W5 | **A verdict keeps no version**: a row, a verdict, a note and a time (all 55 so far) | "Tested" cannot say on what | The host adds the installed versions to each new verdict; older ones stay by time |
| W6 | **The log's load lines are not read** | JS1, JS4 and JS14 fall back to install times | The RimWorld log reader gives the versions each run loaded |
| W7 | **Report links have ten kinds** (`REF_KINDS`), none of them an entry, a version, a commit, a test row, a setting, a decision or a place in a file | A report cannot point at these | New kinds, each with its page in `refPlace` |
| W8 | **Some joins are made in the window** (`waitingOn` in `tests/links.ts`; a recording found by the words of its label) | Another program or an agent cannot ask for them | They move to the kit when their slice is built |
| W9 | **A row with no evidence mapped is sent with no versions** (`testpass_cli._row_data`) | 304 waiting rows never show on Changes, whatever they name | Versions read for every row |

## How it would be built

### The product list (the kit)

- **One list of products**, each with: a fixed ID; its kind (a mod, a tool, a program); its names, the newest first; its folder; its
  changelog; its package ID where the game has one; its Workshop item; how the test list writes it; and, when it has ended, what took it
  in.
- **Each repository declares its own products** in its `config/`, and the kit gathers them through the games list, so no game is named
  in the kit. `versionNames` goes once the list holds its words.
- **The ID is never shown to a person**, and never reused. People see the newest name, as the brand rule says.
- **Another author's mod is not in the list.** It is known by its package ID or Workshop item, as the game knows it.
- **A check in the gate**: every changelog belongs to one product, and no two products share a name, a folder or a package ID.

### One report that answers "what is known about this?" (the kit)

- **In:** a thing, by its kind and key: a test row, a version, an entry, a fault or a mod.
- **Out:** statements, most important first, each with its kind and values, **how sure**, **where it came from**, **when that was
  read**, what it links to, and whether it is worth the one line. "Can't tell" is a statement too, with its reason.
- **It calls the tools that exist** (`installs`, `test-pass`, `changes`, `history`, `connections`, the log, the runs, the recordings)
  and holds no facts of its own. It only reads, so agent sessions can ask it through the kit's MCP server too.
- **Two speeds.** A page of lines uses only what is quick to join (versions, marks, runs). The slow joins, such as following a
  method's lines through git, are made only for the one thing in focus.

### The line and the panel (the window)

- **The line** sits under the thing's title, one sentence, in the theme's role for its meaning with words that carry it alone. The kit
  chooses which statement it is.
- **The panel** gains **About this** at its top, for the thing chosen on the page: each statement on its own row with its answer first,
  its mark when not exact, and a button where it leads somewhere. The page's source, the colour key and the tools' state stay below it.
- **The thing chosen is the one in the address** (`setFocus`: a row, a fault, a mod), never whatever the keyboard passes over, so the
  panel does not flicker while you move through a list.
- **One key goes to the panel and back** (Alt+V; Shift+I, proposed here, went to Plans first), listed in `actions.ts` and changeable like
  every other. A screen reader is told the panel's heading changed, not the whole of it.
- **In a window under 900 px** the panel already drops below the page. The line carries the main point there.
- **It shows the last answer at once and reads again** (`kept_answers.rs`), saying when the answer is from.
- **Words live in `locales/en-AU.json`**, one message per kind of statement, so a plugin can translate them. A kind the window does not
  know yet is shown in the kit's own words.

### Reused as it stands

`refPlace` and `refWords` (where a statement leads), the trail, `CostTag`'s shape and loading, the Looked at marks, the kept answers,
the slow-reading queue, and the runs the Mod list already judges.

## Plain links still missing

They fail the test above, but each is small, and the key is there on both sides.

| From | To |
| --- | --- |
| Tests, a row | **Built** (0.253.0, from About this): Changes, at the version it names |
| Timeline, a recording or a memory watch | Performance or Memory, at it |
| Performance | Memory, at the watch of that day (it opens the page only) |
| Reports, any row about a mod, method, type, recording or day | Its page (the kit sends the link; the page does not use it) |
| Save explorer, a Def | Reports, Look up |
| Mods, the test rows to look out for | **Built** (0.253.0): Tests, at each row |
| Home: Their code changed, the claims, the Decisions and Publish notes | The thing itself, not only its page |

## Suggested order

Each slice works alone and can be looked at on screen before the next. The order is the agent's; nothing starts without the owner's
word.

| Slice | What | Why here |
| --- | --- | --- |
| 1 | **True first**: W1, W3 and W9 fixed, the product list (W2, W4), a verdict keeps its versions (W5), the log's versions read (W6) | Every later line rests on it. It also corrects what Changes shows today |
| 2 | **A test row**: the report, the line and the panel on Tests (JS7 to JS11) | One kind of thing, read often, with most of its data there: the right place to find out whether the line and the panel suit |
| 3 | **A version or an entry**: Changes and Mods (JS1 to JS6) | The same joins as slice 2, from the other end |
| 4 | **A fault in the log**: Logs (JS12 to JS17) | Needs the log's versions and the runs |
| 5 | **A mod in the Mod list** (JS18 to JS20) | Mostly there already; hundreds of mods at once make it the test of speed |
| 6 | **The smaller ones, and the plain links** | As they earn their place |

**The owner's go-ahead for slice 1** (5 Dec 2026, by card, "Two faults"; each option as put, the chosen one first):

- **Chosen: build slice 1 whole.** The two fixes, and the rest of the first slice: the list of products with one fixed ID each, verdicts
  that keep the versions they were given on, and reading our mods' versions from the game's log. Nothing new on screen yet except the
  corrected rows.
- Fix both now (the agent's lean): the two small fixes, and the mods missing from the test list's names; no new feature started.
- Leave it as a record.

## What slice 1 built

| # | Now | Where |
| --- | --- | --- |
| W1 | "(Radio Framework 0.97.0" is read as Radio Framework. Read again over the real test list, none of the 540 rows is misread | Kit 1.177.0, `testpass.py` |
| W2, W4 | **Each product has one fixed ID**, in its repository's `config/products.json`, with every name it goes by. The kit's `products` reads it, and Changes, Mods and the timeline are sent the ID beside the name. The test list's `versionNames` gives way to it | Kit 1.177.0, `docs/products.md`; this repository's own list |
| W3 | **Each row has a number of its own**: the later of each pair is now 1721 (Names), 1722 (A tune's figures), 1723 (The long wire) and 1724 (The SWR meter), and the last two have their evidence back. The kit says when two rows share a number, or the evidence map names a row twice, and phobos-rimworld's tests refuse both | Kit 1.177.0, `test-pass`; phobos-rimworld, 5 Dec 2026 |
| W5 | **A verdict keeps the versions installed when it was given**, by product ID. One that cannot be read is left out, and the verdict is kept all the same | The Companion 0.145.0, `tests_page.rs` |
| W6 | The log reader gives the version of each mod a run loaded, from the mod's own line | Kit 1.177.0, `log.versions` |
| W9 | Every row is sent with its versions, with or without evidence | Kit 1.177.0 |

**phobos-rimworld's half went in the same day**: its product list (nine mods, and the six that were merged), the new kit, and the numbers
above. Read with this repository's kit that day, 539 waiting rows name a Radio Framework version and 124 a Vehicles one. **The other games'
repositories** get their lists when each is next worked on; until then their verdicts keep no versions.

**The new check found one more fault here:** the changelog of D'thorga Art and Sound had no name in its title, so Changes listed the plugin
as "art-and-sound". It has its name now.

## What slices 2 to 5 built

**The kit's `known`** (its `docs/known.md`) answers for `rows`, `versions`, `faults` and `mods`: a page of lines, or everything about
the one thing named. What only a game knows comes through its adapter (RimWorld's today); for another game it says so in words.

**In the window**, a line stands under each row (Tests), version (Changes), installed version (Mods) and message (Logs), and in the few
mods' rows that have something to say (Mod list). Pressing it puts the thing in the address, and **About this** tells the rest.

| Slice | Statements | Where it differs from the design |
| --- | --- | --- |
| 2, a test row | JS7 to JS11 | JS8 is asked only for the row in focus. JS11's slice is exact, since design lists now name their rows |
| 3, a version | JS1 to JS6 | New errors make the line only when they name the mod. A fifth line, "none of its rows waits for your word", covers accepted rows. One entry is answered by the kit, with no button for it yet |
| 4, a fault | JS12 to JS17 | Errors only, not warnings. Updates from the last 30 days |
| 5, a mod in the list | JS18 to JS20 | A few words in the row, so it grows no taller; the sentence is beside the mod's details |

**What had changed since 5 Dec:** the log's versions are kept with each run (261 runs, 174 of them with versions), so JS1, JS4 and JS14
hold; mods have Workshop items now (JS6); rows can be accepted without a verdict.

**How long the answers take** (the owner's PC, 1 Jan 2027; no page waits for one, and the last is shown at once):

| Asked | First time | After |
| --- | --- | --- |
| The whole Mod list: 455 mods, 18 with a line | 21.7 s | 3.3 s |
| The log: 142 errors | 6.0 s | 0.4 s |
| Every version's line | | 1.1 s |
| A page of test rows | | 0.4 to 0.7 s |
| One thing in focus | up to 24 s (a version's settings) | 0.9 to 7 s |

**W8 is done for test rows**: the kit says what each row waits on, and the window looks it up. **W7 is not**: a statement's link has
kinds of its own, and `REF_KINDS` stays as it was.

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Know what matters about a row, a version, a fault or a mod from the page it is on |
| What does it stop them doing? | Holding one page's facts in their head while they look for another's; testing a row whose version is not in the game; trusting a verdict given on older code |
| How does it change the way they work? | A list is read for its verdicts first, and another page is opened to act, not to find out |
| What outside it notices? | Agent sessions, through the same report; every page that names one of the four things |

**Risk: none to the person's game, saves or mods**, since everything here only reads. The risk is a confident sentence that is wrong,
which is why slice 1 comes first and why each statement says how sure it is.

## Other games

- **Any game with a changelog, a test list or a games list entry** gets versions, entries and test rows: those tools are game-free.
- **A fault** needs the game's log reader to give a signature and a stack (RimWorld's does; the plain reader gives less), and the mods
  to write their version at start. A next game's library would write the same line our RimWorld mods do.
- **A mod in the list** needs the game's adapter to say which mods ours patch. Where it cannot, the page says so.
- **For someone who makes no mods**, the fault and the Mod list statements still work: they need no repository.

## Agent choices, owner to revise

The four words for how sure; the order in which a line picks its statement; a mod with nothing to say having no line; Alt+V; About
this at the panel's top, with today's contents below; products declared per repository and gathered by the kit; the kit's statements
worded by the window; a verdict keeping every installed version rather than only the row's; the order of the slices.

## Open questions

| Question | Agent's lean |
| --- | --- |
| Should a row whose code changed since it passed go back to waiting, or only say so? | Only say so. The owner has the final say on a row (17 Nov 2026), and most changes to a method do not touch what the row tests |
| Should the colour key and the tools' state leave the panel once About this is there? They were kept in 0.66.0 as a candidate for a later tidy | The owner's to say, now that it is on screen |
| Should a design record's IDs carry their record's path, so JS11 and S1 ([later.md](later.md)) can be exact? | Yes, when S1 is built |
