# D'thorga Companion contributor instructions

Standing rules for this repository, stated once in their current form. What each version delivered lives in `CHANGELOG.md`; the
design is `docs/design-record.md`. Created on 9 November 2026 at the owner's request, as a sibling of phobos-modkit. Its layout
and method follow Republic Observatory and OnAir WyrmGrid, without their code or identity.

## Rules shared by every repository

**The owner's rules for every game, mod and tool repository live once, in phobos-modkit's `rules/` folder** (owner, 19 Nov 2026).
**Read `external/phobos-modkit/rules/every-session.md` at the start of every session**; `CLAUDE.md` imports it. (On GitHub that
folder is a pointer to the other repository:
[read the rules there](https://github.com/phobos-dthorga/phobos-modkit/blob/main/rules/every-session.md).) This file adds what is
particular to this program. A rule that would hold in another
repository too goes there, on the owner's word (`external/phobos-modkit/rules/README.md` says how), and a rule here that the
shared rules now state is dropped in the commit that moves the pin. The gate's "shared rules" step checks this repository still
reads them.

## Working with the owner

- Author: Phobos A. D'thorga (phobosgekko). **Built for humans and dragons first**; agents keep the command line.
- **It is first a centre that coordinates agent sessions, and second a viewer for every game and every framework a person mods;
  it is built for other people from the start** (owner, 30 Dec 2026: "Companion is going to take on an entirely new identity of
  its own"; 31 Dec 2026: first for people with a lot of agent sessions, second a tool for running mods; the rewording is the
  owner's yes of 31 Dec 2026, `docs/meeting-the-goals.md`. Of the second part, owner, 19 Nov 2026: "any further work designed,
  changed, or removed with the Companion should be done around the fact that this is going to be a multi-game, multi-framework,
  viewer"; owner, 20 Nov 2026: "eventually, I wish to make Companion available to others. That's the greater view we should be
  taking with regard to everything revolving around the Companion"). Before designing, changing or removing anything, ask what it
  does for a person with agent sessions and no game, for a game other than the one in hand, and for a person who is not the
  owner. **When a choice favours one, agent sessions come first.**
  - **Design for two strangers.** One has an agent program and git, no game and none of these repositories. The other mods a
    game, perhaps not RimWorld, and may not work with AI agents. Either may not read English. Features for agent sessions
    (claims, screen notes read by sessions, decisions) and for one game's tools are offered where they apply, never assumed; the
    Guide explains everything in words for both.
  - **What others bring is data, checked by the host** (themes, guide entries, anything a person imports or a repository
    supplies): never markup, scripts or addresses to fetch, and refused in words when it fails a check. **Installable plugins are
    the one exception** (the owner, 3 Dec 2026, by card): tools that only read (0.134.0), pages of their own in a locked frame
    (0.135.0), jobs that change something once the person said yes to that very plan (0.139.0), and facts for Home and the Atlas,
    which the Companion draws itself (0.140.0), from anyone, with a full warning
    before an unsigned one that runs anything (0.136.0; [`docs/plugins.md`](docs/plugins.md)).
  - **Nothing adds to what stands between the Companion and another person**: the release audit (`docs/release-audit.md`) lists
    it, and a change that must add to it says so there.
  - **Build the general thing first.** A page reads what every repository has (a changelog, git history, a config file it opts in
    with), and a game's own knowledge reaches it through the kit's manifest and adapters. A feature that can only ever serve one
    game says so in the design record, with the reason.
  - **Check it on more than one game** before calling it done: run the kit tool behind it on at least two games' repositories and
    say which in the changelog. A game that cannot use it yet is told so on the page in words, never shown a blank.
  - **Nothing personal is built in.** No path, game name, repository name or account of the owner's in code, words or tests;
    they come from `.local/games.json` and the kit's settings. Words name "your mods" and "the repository", not one game's terms.
  - **Removing is a change for every game.** Before taking a page or a field away, say which games lose it.
- **Read the owner's screen notes at the start of every session** (owner's go-ahead, 19 Nov 2026: the "something's off" key,
  `docs/later.md` item 1): `python -m phobos_modkit screen-notes list`, run from `external/phobos-modkit/python`. Each is a page the
  owner flagged, with its picture (`picture.png` in the note's folder: read it), its address and their words. Raise them with the
  owner before other work, and when one is dealt with, `screen-notes resolve ID --how "what was done, and in which version"`.
  **Never delete a note.**
- **Choices for the owner to revise go in `config/decisions.json`**: a shared rule since 25 Nov 2026 (the owner's answer "Yes,
  every repository"; `every-session.md`). Here, read the answers with `python -m phobos_modkit decisions list --root ../../..`
  from `external/phobos-modkit/python`.
- Every new behaviour's design record answers the shared `rules/designs.md` questions; how to work with the owner (slices, testing
  on screen, mouse and saves, labels, plain writing) is in the shared `every-session.md`.

## What the program may do

One bullet per page: what it may change, only when, and what guards it. **How each guard works, and every file and folder the
program or the kit writes, is in [`docs/architecture.md`](docs/architecture.md)** ("Where state lives", "The security gates").

- **The host decides what may run, from the kit's manifest, and checks again when asked to run it**: the window can only request.
  The report viewer runs only reports marked `reads`, with a `question` and nothing required, a game's own or one the manifest
  scopes to the whole PC (`scope: machine`, 0.105.0); its **Look up** tab (0.106.0) runs only the game's `definitions` reports,
  found by surface, while the manifest calls them `reads`, with a checked name after `--`; `reads-online` and typed inputs come
  next; anything else needs a design record and a confirmation step. **`owner-only` is never run**, and **the program holds no
  credentials but keys for AI services the person adds** (0.71.0; the owner, 23 Nov 2026, of the old rule: "willing to bend this
  rule now", and "keys for AI services only"): kept in the operating system's own key store, never in a file, never shown again
  and never sent to the window (`companion_core::ai_keys`); **and one mail password** (0.246.0; the owner's go of 31 Dec 2026), of the
  account the person chose to send their note by e-mail, kept the same way (`companion_core::note_mail`). **Steam passwords and every
  other credential stay never held.**
- **Home's note after a crash only reads, and looks by itself once after each unexpected shutdown** (0.105.0; the owner's choice of
  27 Nov 2026, "Home notices by itself"; `src-tauri/src/crash_look.rs`). It reads the kit's `crash-dump --list` (opens no dump) and
  `zeroed status` at most every half hour, and runs `zeroed check` **only when a fresh `status` says one is due**,
  reaching back the days it names, so once per crash and never otherwise. Since 0.149.0 that check is the kit's power-cut look
  (phobos-modkit 1.193.0; the owner, 6 Dec 2026: "Yes, have Companion auto-run it after a cut"): empty files too, PNGs cut short,
  the games' own places and agents' notes, and who was writing a claimed file. Each only while the manifest calls it `reads`
  (`kit::reads_only`). **It puts a file back only on the owner's press and yes** (0.123.0; the owner's answer on the Decisions
  page, "A Put back button, after a yes"): the kit's `zeroed restore --apply`, only while the manifest calls it a write, reaching
  back as far as the look; it writes the last commit's copy over each damaged file git keeps a whole copy of, inside the
  repositories, and nothing else. **Never by itself.** Got it is remembered in the window's own storage. **It restores a game's
  Workshop mods only on the owner's press and yes** (0.191.0; the owner's answer on the Decisions page, 16 Dec 2026, "Yes: restore
  straight into the Workshop folder, on my press and yes"): when the look names a game whose Workshop went and the safe copies
  hold its mods, the kit's `safe-copies restore-workshop --game G --apply`, after a yes naming the game and the number of mods,
  only while the manifest calls it a write, for a game's name the host checked. The kit refuses while Steam runs, never replaces a
  file that differs from the copy, and deletes nothing. **Agents and tests never press it** on the owner's computer.
- **Mods page: the one place the program changes a game's files**, but for one settings file put back (Settings in play, below) (owner, 18 Nov 2026: a part "dedicated to the updating,
  reversing changes, making backups"). May: the kit's `installs build`, `install`, `backup` and `restore` for a repository with
  `config/installs.json`, and the game's texture `encode`, found by the manifest's `textures` surface, never by name, writing into
  mod folders, Workshop ones included (the owner's choice of 18 Nov 2026). Only when: the owner presses and, except Build (which
  writes only inside the repository), confirms; while the manifest calls it `writes` or `runs`. Guarded: the host checks the
  repository, the move and every name; the kit refuses installing, going back and encoding while the game runs, and never deletes:
  the install it replaces becomes a backup. **Install only what's committed and safe** (0.195.0; the owner, 17 Dec 2026, and their
  cards the same day) reads the kit's `installs committed` on a press, only while the manifest calls it `reads`, and after the
  owner's yes runs `installs install-committed` with the fingerprint of the plan that yes was given to, only while the manifest
  calls it `runs`; the host passes nothing but sixteen hexadecimal digits, and the kit refuses a plan that changed since. It builds
  in the kit's clean copy of the last commit on the upstream, so it only reads the repository.
- **Mod list page: a game's list of active mods, one change at a time** (0.45.0; the owner, 22 Nov 2026: "our own, third-party,
  mod managing", with fixes "on press + confirm, with backup and undo"; design record "Mod list"). **Never a change by itself.**
  - *Fix and Undo*: only after the owner's yes on the card; only a change the last check offered, or a list it named. The kit
    keeps a byte-for-byte backup first, refuses while the game or a mod manager (RimSort) runs, and refuses to undo over a list
    changed since.
  - *Edit the list* (rebuilt in 0.108.0; the owner's choices of 27 Nov 2026, "the mod list page needs a total redo ... take
    lessons from RimSort" and "Hold until Save", replacing 22 Nov's "each change saved at once"): moves and switches change only a
    draft in the window; **Save** writes the whole list at once with the kit's `mod-list write`, the list on standard input, only
    mods and a list the last listing named, while the manifest calls it `writes`. The kit keeps a backup and refuses a list
    changed since the draft began. **Undo** and **Throw away changes** touch only the draft; **Go back on the last change** is the
    kit's undo. Dragging is a shortcut: every move has keys and buttons.
  - *Sort* (0.47.0) shows the moves and writes only on **Use this order**; *Your rules* keeps or takes away one of the owner's
    rules, for mods the last listing named.
  - *Saved lists* (0.48.0) show what loading would change and load only on **Use this list**, for a list the last listing named or
    a file the owner chose in the host's Open dialog; save, forget and export write only on a press, an exported file only where
    the owner chose in the Save dialog.
  - *Subscribe and Unsubscribe* (0.49.0) speak to the Steam client already running and signed in, through the game's own Steam
    library: no credentials held. Subscribe runs on a press for any well-formed Workshop number (it only adds); **Unsubscribe only
    after the owner's yes**, only for mods the last listing or check named, switching them off first. **Agents never press either
    on the owner's account**, in a test or otherwise (the Workshop rule): browser tests stand in a host.
  - *What players say* (0.107.0; the owner's choice of 27 Nov 2026, "Workshop research on Mod list"): the kit's game-free
    `steam-workshop report` for one Workshop number the last listing or check named, on a press, only while **Workshop pages** is on
    and the manifest calls it `reads-online`; shown in a dialog so the list never moves. It only reads.
  - *Reading*: the check reads Steam's public Workshop API only when Ask Steam too is on (`reads-online`, no account); Home's note
    reads without it, at most every half hour. Saves and RimSort's files are only read. **Find on the Workshop** hands the
    Steam client only a search for a missing mod's name in the game's own app.
  - **A mod's pages** (0.219.0) open through one place, `links.rs`, from the one set of buttons, `modlinks/ModLinks.svelte`: Steam,
    the browser, Copy link and the address its own files give. **Only a number or address an answer named in this run opens**; a new
    reading that names mods calls `links::remember_items`. Never write another set of buttons, or another reader of pasted
    Workshop links (`shell/workshopNumber.ts`).
  - *Settings in play* (0.220.0) reads what the mods saved, through the game's own reader; the window never edits a value. **A value
    the kit marks as looking like a key or a password is never sent to the window until the owner presses Show it**, never to an AI,
    and anything that draws one carries `data-secret`, which `capture.ts` covers in every picture. Putting a file back is the
    owner's press and yes, only for a file and time the last answer named. **Agents never press it.**
  - Every write runs only while the manifest calls it `writes`.
- **Workshop gallery plans use the kit's `steam-publish gallery`**, before reading their SQLite state or Steam data by hand.
  Gallery refresh is the owner's press and yes; sending is also behind **Workshop uploads**, for the fingerprint the host last
  showed. Sources are screenshots the kit listed, accepted pictures from `game-runs screens`, or a file the owner chose in the
  Open dialog; the window cannot name an arbitrary file. Gallery edits and copies are local. No agent or test sends to Steam.
- **Publish page: mods to the Steam Workshop, only on the owner's press and yes** (0.69.0; the owner, 23 Nov 2026, for "a visual
  way for the user to modify and upload their mods easily"; `docs/publishing.md`). Upload and update run only while the manifest
  calls them `owner-press`, only while the owner's **Workshop uploads** setting is on (Settings, Publishing; on by default), and
  only after the owner's yes; **making an item public needs a second, stronger yes** naming item, version and everyone. **A held mod
  goes up only privately**, on a yes to a question that names the hold (0.144.1; the kit's `--acknowledge-hold`). **Send several at
  once** (0.156.0; the owner's cards of 7 Dec 2026) runs the kit's `batch-plan` (reads) for the ticked mods and `batch-run`
  (`owner-press`) on the yes: **the window sends only mod names**, and the yes is for the plan the host last showed for that
  repository, once; the host reads the plan again and refuses when anything changed, and passes its fingerprint so the kit refuses
  too. **Send the page alone** (0.227.0; the owner's cards of 27 Dec 2026) runs the kit's `send-page` under the same rules, with the
  fingerprint of the page shown as `--expect`; it changes no version. A batch that makes items public asks a second, stronger yes naming every item, its version and everyone. **Never by
  itself, and never in a test: agents never press it** (the Workshop rule); browser tests stand in a host. No credentials are
  held: the Steam client route speaks to the client already signed in, and SteamCMD runs in a window of its own where the owner
  types the login. **Save the page** and **Prepare** write only the page, the release notes and the kit's staging, on a press,
  while the manifest calls them `writes` and `runs`. **Read Steam back** runs only while the **Workshop pages** kind of going
  online is on. **Check Steam as you** (0.159.0) runs the kit's `on-steam --client` only on a press and yes, while the manifest calls
  it `owner-press` (Steam shows the owner playing the game meanwhile), and **Check public pages** only while Workshop pages is on;
  **Start over** runs `start-over --apply` on a press and yes, while the manifest calls it `writes`, **only for mods the owner's own
  Steam client named gone in this run**. **The preview's pictures** (0.171.0) are read only from files the
  mod's last page reading or check named, inside the repository; nothing is fetched. **Pictures** (0.177.0; the owner's cards of
  14 Dec 2026): **Draw new pictures** runs the kit's `workshop-cards draw --preview`, which writes only its own preview folder, and
  **Use the new pictures** its `accept`, which writes the previewed pictures and their records into the card list's folder in the
  repository, on a press and a yes, each while the manifest calls it `writes`; only the card list the mod's page reading named, and
  only cards its last check named. **Save the card list** (0.178.0) sends the form's whole list to the kit's `workshop-cards save`,
  which writes that one file only when the list is sound, on a press, while the manifest calls it `writes`. **Write the text**
  (0.179.0) runs the kit's `workshop-cards write-text` for cards the last reading named, writing only the mod's page, on a press and
  a yes, while the manifest calls it `writes`. **Send the tiles to the night queue** (0.180.0) runs the kit's `workshop-cards
  request` for tiles the last reading called gaps, writing only one night request file, on a press and a yes, and **never starts a
  run** (a night run waits for the owner's go); **Put the picks in their tiles** runs its `fill`, writing only the card list. Names are checked: a repository of the game that keeps
  `config/workshop-publishing.json`, a mod the last reading named.
- **Memory page: a watch of the running game, only on the owner's press and confirmation** (owner, 19 Nov 2026: memory profiling
  "will be done from the Companion"; design record "Memory"). The game's `memory-watch` tool attaches Microsoft's dotnet-counters
  once unless the owner chose Windows' figures only, only while the manifest calls it `runs`. **Never start one by itself** unless
  the owner chooses that on the Decisions page. Reading a watch only reads; stopping and marking write only into the watch's own
  folder in the kit's cache, while the manifest calls them `writes`. Every length, text and name is checked first.
- **Memory page: a key that marks from the game** (0.98.0; the owner's answer on the Decisions page): while a watch runs, the
  host takes one system key, held with Ctrl or Alt (`game_key::plugin_key` refuses one the game uses alone), and a press runs the
  page's own mark through the manifest. It is let go when the watch ends, the page goes or the program closes.
- **Performance page: a recording of the running game, only on the owner's press** (0.118.0; the owner, 28 Nov 2026,
  `docs/performance.md`). The game's tool by the `performance` surface: `record` only while the manifest calls it `runs`, after
  the owner's yes on the page, or on their key in the game (`game_key::take_record`, held with Ctrl or Alt for the chosen game
  while the program runs: the owner's choice by card that the press is the go-ahead). **Never record by itself.** One recording
  runs at a time (`performance_page::RECORDING`). Every other report it runs only reads; every length, label, recording name,
  method and mod name is checked first and names go after `--`.
- **Save explorer: reads only, and the first page that sends typed words to a tool** (0.122.0; the owner's card of 28 Nov
  2026, `docs/save-explorer.md`). The game's tool by the `save` surface, only while the manifest calls each report `reads`. A
  save's name is one line and never a path, a part is an element path of plain names, a thing's ID is letters, digits, `_` and
  `-`, and a search is one line; the search and the ID go after `--`, the rest as `--option=value`. **The save is never written.**
- **Plans page: reads only** (0.199.0; phobos-rimworld's slice fa-s6, FA124): the game's tool by the `plans` surface, only while the
  manifest calls the report `reads`, for the newest save. Nothing typed is sent, and the save is never written. **Works in stages is held to
  the same, by the `works` surface** (0.231.0; phobos-rimworld's slice sub-yd-s8, YD31b); both run through `newest_save.rs`.
- **Search: reads only** (0.160.0; the owner's request of 21 Nov 2026 and word of 6 Dec 2026, `docs/search.md`). The kit's
  `search`, only while the manifest calls each report `reads` with the `search` surface; building writes only the kit's own cache.
  The words are one line of at most 300 characters with no control characters, the mode, the context and a source come from fixed
  lists, a group is one line, a page a whole number in range, and a save a save's name, never a path; window text goes as
  `--option=value`. The snapshot is searched only while the Explorer holds one, through its checked session: **Search never takes
  one.**
- **Explorer: a snapshot of the running game, only on the owner's press and confirmation** (owner, 20 Nov 2026: debugging tools
  that look at "variables in memory"; `docs/debugging.md`). The game's `look-inside` tool, only while the manifest calls it
  `runs`; it pauses the game for about half a second and writes nothing to the game. **Never take one by itself.** One is held at
  a time, and let go on Let it go, on leaving the page, when the program closes, or after ten minutes (the owner's choice). Every
  request is checked for kind, shape and size first. **Run the checks** (0.91.0) asks the snapshot held the live checks the
  game's repositories keep; its request carries nothing from the window, so the rules come only from the tools. **Run the checks
  with the game frozen** (0.102.0, the owner's request of 27 Nov 2026) runs the game's `look-check --freeze` once, on its own press
  and card, for when Windows has no room for a snapshot: the game stands still for the read, two minutes at most; nothing is held.
  **Browse with the game frozen** (0.103.0, the owner's choice) starts on its own card, then reads each view (the overview, a kind's
  first page, the checks) as one frozen run of its own; nothing is held, so no object is opened or followed.
- **Changes page and the code viewer only read.** The code viewer's **pictures and sounds** (0.50.0; the owner, 22 Nov 2026:
  "display multimedia in parts like this", with Save a copy and Open with its own program) are only files the kit's last answer
  named, at most 64 MB. **Save a copy** writes only where the owner chose in the Save dialog; **Open with its own program** writes
  a copy into the program's own folder and opens it only for a kind the kit named as media, never a program or a kind it did not
  know, **so a press can never run something**. Both only on a press. **Pictures and sounds elsewhere** (0.53.0; the owner's
  choice of 23 Nov 2026: the Mods page, encoded textures, the Mod list's previews) only read, the same way.
- **Open in your editor starts the person's own code editor, on their press, for a file inside a listed repository only**
  (0.147.0; the owner, 5 Dec 2026, by card; phobos-modkit `docs/editors.md`). The editors are data (`config/editors.json`), found
  and started by `companion_core::editors` directly with their arguments, **never through a shell**, and on Windows only a `.exe`;
  the system's own choice opens only the text kinds that file names, so a press can never run a file. A new editor is a row there.
- **Install the add-on hands the add-on this program came with to the person's editor, only on their press** (0.151.0; the owner,
  6 Dec 2026: "Let's put pygls into the installer ... package it as a ready-to-go, installable thingy"; `companion_core::editor_addons`).
  Only a file the kit's list in the runtime names (`editors/editors.json`), of its size and sha256, to the installing program the
  editor's row names (`addon` in `config/editors.json`): the editor's own program, or one beside it, **never through a shell**, on
  Windows only a `.exe`, the file one argument. **Never by itself, and agents and tests never press it** on the owner's computer.
  **By itself** the program writes only `editors/runtime.json` in its own folder at the start, while Code editors is on and the
  runtime carries pygls: where its Python and kit are, for the add-ons, and only when that has changed.
- **Picks page reads, and a press keeps a pick** (0.55.0; the owner, 23 Nov 2026: "Go ahead and build the picks page"). Every
  file a pick names may be shown. **Pick** and **None of these** append the owner's answer in the program's own folder, only on a press, only for a repository the list
  names, only while the manifest calls it `writes`. Nothing in a repository changes on a press: a session applies the pick and
  settles it. **A pick already in the game settles by itself** (0.96.0; the owner's answer "Settle it by itself"): when the kit's
  list says an answered pick's try is the file in use byte for byte, reading the page runs the kit's `picks settle --applied` for
  that repository, while the manifest calls it `writes`; it removes only those picks (and their slot's other cards) from the
  repository's `config/picks.json`, and the page says which.
- **Timeline page only reads.** The history log it shows is written by the tools as they work, never by this program. **A game's crashes**
  (0.253.0) come from the kit's `game-files crashes`, and Read this crash runs `crash-dump` only on a file that list named in this run.
- **Search of the person's own records** (0.253.0, `docs/search.md`, "Our own records"): the window asks the kit's `private-search`, only while the
  manifest keeps it from AI programs. Its one write besides its index is the person's press on a switch (`notes`, `chats`, `sessions`, all off at first).
  Agents' notes and conversations stay under `data-secret` wherever they are shown, and **no route to an AI may call `private-search`**: `record-search`
  answers sessions, by the switch. Help and the sorting never get either source. **Agents and tests never press these switches** on the owner's computer.
- **What is known about a thing** (0.253.0, `docs/joined-statements.md`) comes from the kit's `known`, which only reads. **A page never joins two services' facts
  itself**: a new statement is a kind in the kit with its words in `locales/en-AU.json`. A statement is never more certain than its source: "new since" is
  never "caused by", and a join that can't be made says why. The thing is always the one in the address, and a changed row's verdict stands.
- **Designs page only reads** (0.197.0; phobos-rimworld's slice dp-s3): the kit's `design-progress list`, a report its manifest calls
  `reads`, for every repository on the list that keeps `config/designs`. Home's "Needs you" rows for slices waiting on the owner
  come from the same reading, and its links only move through the trail. **Hand off and Run together only read and copy** (0.202.0;
  phobos-rimworld's slice ho-s4): the kit's `design-progress handoff ID` for a repository that keeps design lists and a slice ID
  the host checked, and `design-progress plan` over every such repository, each only while the manifest calls it `reads`. Copy puts
  the prompt on the clipboard. **Save to the queue** runs the kit's `design-progress queue-add` on a press, only while the manifest
  calls it `writes`: it writes one handoff's file in this program's handoffs folder. The page never writes a list, a card or a claim.
- **Sessions page reads, and one press sets one mark** (0.236.0; phobos-rimworld's slices sc-s7 and sc-s8, `docs/session-coordination.md`):
  the kit's `sessions show` and `sessions checkouts`, and `clashes show` (0.237.0, `docs/coordinator.md`), while the manifest calls them
  `reads`. **Put next** runs `claims next` for a place in
  the line the page last showed; the kit stops no run and passes no stated wait for it. **I'm off to sleep** and **I'm here** on Home
  (sc-s5) run the kit's `away sleep` and `away here`. All three run only on the owner's press, while the manifest calls them
  `owner-press`; **agents and tests never press them** on the owner's computer. The program answers no session, stops
  none and frees no claim.
- **What next only sorts, and keeps the person's word about a slice** (0.250.0; phobos-rimworld's slice cc-s25.2, `docs/what-next.md`): the
  kit's `next-work show`, while the manifest calls it `reads`. **Prepare** is Save to the queue with the person's own words; **It is not ready**, **Put
  first** and the files of a slice run `next-work mark`, `owner-press`, and **agents and tests never press them** on the owner's computer. How far it
  goes is a setting (`how-far.json`): 0 shows, 1 suggests. **No level starts a session, and no AI is asked.** The host refuses a level that is not built.
- **An AI's answer that changes what a page shows is held to the facts by plain code first**, every fault said in a line, and is used only on a press
  (0.252.0; cc-s28): it says what belongs together, never what can run side by side. **An unlisted idea has no go** and starts nothing (cc-s29).
- **Notices are said once, by plain code, and stop nothing** (0.251.0; cc-s27.2 and cc-s30): a new kind needs its words and its switch in
  `src/lib/sessions/notices.ts` and its name in `notices.rs`. **A question's sentence is a piece of a conversation**: under `data-secret`, kept nowhere, never on Home.
- **Sessions opens a tab, and keeps a message; it starts and sends nothing** (0.244.0; phobos-rimworld's slices cc-s5 and cc-s6,
  `docs/starting-and-speaking.md`). **Open in Visual Studio Code** puts a waiting handoff's words in a new tab's box, in its project's own window by
  default, and the person presses Enter there. **No start with no window, and none but by a press. Agents and tests never press what opens a tab**, on
  the owner's computer. The kit's `messages leave` keeps the person's words, and its hook tells the session where they are, **never a word of them**.
  A message counts as arrived only when that hook or the reading command says so, and it approves nothing. **No page or button is named after
  Claude Code.**
- **The night's story only reads** (0.237.0; phobos-rimworld's slice cc-s1.2, `docs/night-story.md`): the kit's `story show`, while the manifest
  calls it `reads`, for a stretch of hours or a time away the host checked. **It never keeps a word of a conversation, and shows one
  only on the person's press of Its last words** (0.238.0; slice cc-s8, the owner's card: "Yes, on a press, never kept"): those stand under
  `data-secret`, and never go in a place's address, a log, a note's text or an AI's. It must go on working with git and one agent program alone: nothing on it may need a repository of ours, a games list or a game.
- **Settings page writes one file, the central settings file**: only when the owner presses Save or Use the default, or chooses a
  path in Windows' own picker (0.29.0; owner, 20 Nov 2026: "file dialog window pickers ... where ever a directory needs to be
  chosen"); only while the manifest calls it `writes`; only a setting the tools list, as one line. It never writes a repository's
  own settings. **Every folder or file a page asks for gets the picker beside its type-in box** (owner's choice: keep both).
- **Settings → AI only reads, and a press of Copy fills the clipboard** (0.70.0; the owner's choice of 23 Nov 2026, `docs/ai.md`,
  A1): the lines an AI program needs to start the kit's MCP server, from the kit's `mcp setup`, shown in full since they must
  name real folders. **The server is started by the AI program the person sets up, never by this program**, and runs only the
  kit's reports the manifest calls `reads` (phobos-modkit `docs/mcp.md`). **Before asking a running AI program anything about
  the kit's reports, read that doc**; never hand a model the kit's `--no-redact` output.
- **Settings → AI services keeps the person's choices and their key** (0.71.0; `docs/ai.md`, A2): the service, its model and the
  answer length in `ai.json`, written whole, on a press; a key only in the system's key store, on **Keep this key**, and gone on
  **Forget this key**. **The services are data** (`config/ai-services.json`), checked by `companion_core::ai` before use: a
  loopback one runs on this computer, one elsewhere must be https and needs a key, and **a program the person logs in to**
  (0.115.0; the owner's choices by card, 28 Nov 2026, `docs/ai.md`, A4) has neither: it is found by name on the search path, as
  the Chat page's agents are, and `companion_core::ai_programs` starts it for one answer **with its tools off by its own
  arguments**, in an empty folder of its own, without the variables that would make it charge per use, and only for a model its
  row names. **The program never holds, reads or passes such a program's login**: its own login check is read for three facts
  only (logged in, plan or key, the plan's name), kept in memory for this run. **Read the models** asks a service on a press,
  through the same gate as a question; for a program it runs that login check. Settings lists the services cheapest first: on
  this computer, programs you log in to, then those charged per use, each marked.
- **Help on pages sends only what the person was shown, on their press** (0.71.0; the owner's choice of 23 Nov 2026: "shown first,
  then my press"; `docs/ai.md`, A2): **Explain this fault** on Logs, and since 0.72.0 **Summarise this version** on Changes and
  **What does this mean for my mods?** under the Mods page's update check, all through `src/lib/ai/AskAi.svelte`. The host builds
  each question from what that page's last reading named (a fault by its id; a repository's changelog and version; a
  repository's update check from this run) and an instruction file kept with the program (`prompts/`); the window never adds
  words, **except where the question is the person's own** (0.144.0; the owner, 5 Dec 2026, of having to save a note to ask about a
  report: "It might be worthwhile providing AI integration there too"): **Ask the AI**, in the window a part's Ask a session or
  Something's off opens, sends their words and that part's text as it stood on screen, never the picture, with the home folder
  written `~`, checked by the host (`ai_help::question_text`) and shown whole first like every other. **A new button adds its instruction file, a `prepare_` function in `ai_help.rs` that reads only what the host itself
  read, and its Guide words, in one change.** **Send** sends that question
  and nothing else, only the one last prepared, after `companion_core::ai::ready` checks the service, its key and, for an online
  one, AI services in Going online. **The model's only tools are the kit's three read-only ones** (0.73.0; the owner, 23 Nov 2026:
  "go ahead with the kit's tools for the model"), unless the person switches them off: `ai_tools.rs` hands each call whole to the
  kit's `mcp call`, which runs only reports the manifest calls `reads`, names repositories only from the games list, refuses
  paths and redacts; at most six a question. **For an online model each report runs first and waits, shown whole, for the
  person's Send this report** (`Step::Waiting`); a no tells the model it was declined. **A program the person logs in to is
  handed no tools** (0.115.0): it asks for a report in plain text (`ai_programs::MARK`), and each report waits for the same yes.
  **A text being edited** goes with a question whole, unsaved changes too, where
  its page marks the editor with `edits` (0.225.0; the owner, 23 Dec 2026, "Everything, in order"), and **Ask for a new text** has the
  model answer with a whole new one: the page compares it line by line, and **only the person's press puts it in the editor, unsaved;
  saving stays the page's own button**. **Never give the model a tool that writes,
  runs code or goes online.** Its answer is shown as text, never acted on, never put into `{@html}`. Each answer's token count is appended to `ai-usage.jsonl`. **Agents and tests never send a real question**:
  tests stand in the service, and a question to a model on the owner's computer loads their graphics card, so ask first.
- **Chat page: a whole agent in a repository, on the person's press, with its switch off until turned on** (0.74.0; the owner,
  23 Nov 2026: "go ahead with A3", and of the switch starting off: "a very good choice"; `docs/ai.md`, A3). The program starts
  only an agent `config/chat-agents.json` names, by its command found on the search path, in a repository from the games list;
  **it never installs an agent, never passes a login and holds no key for one**. Through the Companion the agent may read text
  files inside that repository (each read shown), ask the person's permission (answered only by the person, only with an option
  it offered), and **write a text file there only after the person saw the change line by line and pressed Make this change**
  (0.75.0, slice 5; the owner's answer "reads only at first, then a yes on each"): never inside `.git`, at most 2 MB, its folder
  checked again at the moment of writing, and a no tells the agent it was declined. **Commands** (0.84.0; the owner's choices by
  card, 25 Nov 2026): Settings → AI keeps a mode, **starting on Ask** (Refused, Ask every time, Automatic). Every command the
  agent asks the Companion to run, and every one its own permission questions name, is sorted by `companion_core::commands`
  from the data in `config/chat-commands.json`: **what the shared rules forbid agents is refused in every mode, even with a yes**;
  in Automatic only reading, tests and the kit's reports its manifest marks `reads` run by themselves; everything else is shown
  whole, with why, and runs only on Run it or Allow for this chat. A command runs as its own program in a folder of the
  repository, never through a shell the Companion adds, its output capped and its process tree ended by Stop, End or after 30
  minutes. **A rule about what commands may do goes in that data file, tested in `core/src/tests/commands.rs`; the sorting reads
  text and is never called a sandbox.** It is handed the kit's MCP server (reports that read). **The agent is its own program with the
  person's own access to the disk**, and may change files by itself: the page says so before a first start. **Open screen notes in Chat**
  (0.225.0, starting off) fills the message box with a note's words; the person sends them. One runs at a time;
  leaving the page, starting another, switching off or closing the program ends its whole process tree. **Agents and tests
  never start a real agent on the owner's computer**: tests stand in the agent on pipes; ask the owner first.
- **Settings adds to the games list on one press** (0.31.0, Add a game from Steam; `docs/later.md` item 5, the owner's yes of 19
  Nov 2026): one new entry in `.local/games.json`, after the window showed it whole, with every field checked again, the list's
  order kept and the list as it was kept beside it; nothing is written when a check fails. **It never changes or removes an entry
  already there.**
- **Settings → Setup fetches a missing program only on the person's press, after showing its command whole** (0.87.0; the
  owner's choices by card, 25 Nov 2026: "Show command, run on press", in a Settings tab with a line on Home). The rows and their
  commands are the tool kit's (`programs status`, which only looks); **the window names a program, never a command**, and the host
  takes the command from a fresh reading and holds it to `companion_core::setup::command_of`: the kit's own words for that
  program, still missing, starting only `winget`, `dotnet` or, on Linux, `pkexec` followed by `apt-get`, `dnf` or `pacman`
  (`FETCHERS`, `LINUX_MANAGERS`; 0.92.0), with what it needs first already here. One runs at a
  time, as its own program with no shell, ended by Stop. It installs programs for the person, so **agents and tests never press
  it on the owner's computer**: tests stand in the host. **A new program to fetch is a row in the kit, never a command here.**
  **Starter files** (0.89.0; the owner's choice by card, 25 Nov 2026): Your repositories, on the same tab, may write into a
  repository on the games list **only the starters `config/repository-starters.json` carries**, at their own paths, after the
  window showed each whole and the person ticked it and pressed Write the ticked files: opened as new files, so **nothing there
  is ever replaced**, inside the repository's folder (checked after its folders are made), and **never committed**
  (`companion_core::starters`). A new starter is a row in that file. **A form** (0.93.0) is a starter with `fields` and a JSON
  `template`: each value is checked by its field's kind in `companion_core::starters` (paths inside the repository, a command's
  words, a key, a variable's name, a choice), the file is made again by the host from the values at Write, and the window never
  sends the file itself. **AI, if you want it** (0.90.0): a look for a model running
  on this computer is the AI services' own **Read the models** (loopback only, no key); **Try** starts an agent from
  `config/chat-agents.json` in this program's own folder, only for the handshake, with no terminal, reports, repository or
  conversation, and ends its tree (`chat_page::try_agent`), on the person's press only: **agents and tests never press it**.
- **Their code and What did an update change? read, except one press** (owner's choice of 19 Nov 2026, "Read and compare, on your
  press"). **Decompile runs only on the owner's press, only for an assembly the kit named in this run of the program, and only
  while the manifest calls it `runs`**; it writes only into the kit's cache. Other authors' code is shown, never copied into a
  repository.
- **Keep the new builds writes only into the tools' archive** (0.28.0): on the owner's press, while the manifest calls it
  `writes`; it never touches the game's or the mods' folders.
- **Deleting a person's data is never possible by blind clicking** (0.193.0; the owner, 16 Dec 2026, after a reinstall emptied the
  data folder: "Deleting personal data must never be possible by blind clicking: never on reinstall or update paths, never a tick
  box; type-to-confirm only, and always back up first"). The installer and uninstaller never delete the data folder: the hooks in
  `src-tauri/windows/hooks.nsh` copy it to a dated folder first and clear Tauri's "Delete the application data" box. Anything that
  ever deletes a person's records (verdicts, history, notes, shortcuts, settings, copies) asks them to type what it deletes, and
  copies it first; never on an install or update path, never by a tick box or a lone button. **For the copies made before installs**
  (0.249.0; the owner's cards of 1 Jan 2027, `src-tauri/src/install_copies.rs`), "copies it first" is read as: the newest copy reads whole
  before an older one goes. They are thinned only when asked for, with their number typed; the newest 5 and the last of each day for two
  weeks always stay. Folding, which keeps repeated files once, runs by itself only once switched on. **What the installer leaves out is
  listed in `hooks.nsh`, with the reason, and `scripts/hooks.test.ts` runs it**: a new folder there is copied unless it can be made again.
- **Clean up deletes only what the owner chose and confirmed** (owner, 20 Nov 2026: "some kind of ongoing cleanup process", with
  their yes first). It lists by default; it deletes only the groups the owner chose, after **Clean up the chosen** and a
  confirmation, while the manifest calls it `writes`. The kit deletes nothing its listing did not name and never touches saves,
  game or mod folders or settings. **Never start a clean-up by itself**, and install backups start unchosen. Home's note only
  reads, at most every half hour.
- **Drive space page only reads, and it never says that a thing may go** (0.247.0; the owner's cards of 31 Dec 2026, `docs/design-record.md`,
  "Drive space"; `src-tauri/src/drive_space_page.rs`): the kit's `drive-space`, each report only while the manifest calls it `reads`. What may go
  stays with Clean up and the person. **Show in folder** opens the file manager only at a thing an answer named in this run. **It looks by itself
  once a day, only at a drive somebody looked at once**, in the background lane. **A folder's or a file's name never leaves this PC**: names are
  under `data-secret`, so pictures and what an AI is given leave them out, and an address holds a word such as `f3` in place of a folder.
- **How it connects and the Code map only read.** Their pictures' geometry is in `src/lib/connections/layout.ts`, tested without a
  screen. **Every question to the kit's `connections` names the game** (0.83.0), so a game whose adapter has a table of the names
  between its data files and its code shows the same things in the viewer and on the map; **which text counts as such a name is
  the kit's table, never a rule written here.**
- **Keyboard shortcuts** are written only from the Settings page's shortcuts dialog, whole and checked.
- **Plugins: groups of features a person can do without, each with its switch** (0.133.0; the owner, 3 Dec 2026, for "a more,
  genericized, husk that is kept for mainstream, public, use"; [`docs/plugins.md`](docs/plugins.md)). Five today, rows in
  `config/plugins.json`: Agent sessions, Workshop publishing, Safe copies, Code editors (0.151.0, starting on: agent default), RimWorld
  tools. Each starts as its
  row says, today on only where something on this PC uses it (the owner, 20 Nov 2026: "Hidden unless switched on, or otherwise
  detected"). **Off means off in the host**: its commands leave the manifest every press is checked against
  (`companion_core::plugins::without`). Settings → Plugins writes only the choice, and switching off deletes nothing.
  - **Before building a feature, ask whether everyone needs it.** One that serves a way of working, one game's own tools or the
    owner alone joins a plugin or becomes one: its page in the row's `pages`, its kit commands in `commands`, its notes on Home
    inside `pluginOn`, and the plugin's Guide entry updated.
  - **A feature for agent sessions joins Agent sessions**: its key carries `forAgents` and its Guide entries `for: agents`.
  - **Anything the program does by itself for a plugin asks `plugins::is_on` first.**
  - **Plugins a person adds** (0.134.0; the owner, 3 Dec 2026: "Go ahead with slice 2, the installable plugins"), from a file or the
    public list, under them on the same tab. **Looking at one installs nothing, installing runs nothing, and nothing runs until the
    person allows what it asks for**: three presses, each held by the host (`companion_core::plugin_store`). Its reports only read; its tools
    run as processes of their own told only what was allowed (`plugin_tools`), and are **never called sandboxed**.
  - **An unsigned plugin that runs anything needs the full warning, a tick and a press** (0.136.0; the owner's cards, 3 Dec 2026:
    "Plain and full", "Programs or pages"), and that yes is for the one file. **The warning's words are the owner's**: never change,
    shorten or skip them, in `OwnRiskDialog.svelte` or its messages, without their word.
  - **The public list, `plugins/list.json`, is read by every Companion that has a plugin** (0.136.0; the owner: "Plugins too: found,
    fetched, updated", from "our GitHub repo"): pushing a change to it publishes it. It names only plugins signed by a trusted key,
    and stops what is withdrawn. Newer packages of a game's own tools stand on it too (0.137.0). **Add to it or withdraw from it only on the owner's word**, with the kit's `plugins publish` and
    `plugins withdraw`. **By itself the program only reads that list and brings in a newer version of a signed plugin the person has,
    by the same signer, that asks for nothing more**: it never installs one they don't have, updates an unsigned one, or allows
    anything.
  - **The plugin signing key is the owner's: agents never make, see or hold it**, sign a plugin or an author's card with it, or add a
    public key the owner did not give. Tests make a key for their own run and forget it.
  - **A plugin's own page is held in a locked frame** (0.135.0; the owner, 3 Dec 2026: "Go ahead with slice 3, the plugins' own
    pages"). On Windows Tauri puts its command door into every frame, so **the locks are all that keeps a page from the Companion's
    commands: never loosen the frame's `sandbox`, `plugin_frame::policy`, the window's `frame-src` or `additionalBrowserArgs`, and
    never show any other frame, without `src-tauri/tests/frame_trial.rs` passing**, with an attack added for what changed. A page
    asks only for its own plugin's reports, and for a job to be planned; nothing it says presses anything of the Companion's.
  - **A plugin changes something only as a job, and every job waits for its own yes** (0.139.0; the owner's cards, 4 Dec 2026: "Every
    time, shown whole"; [`docs/plugin-abilities.md`](docs/plugin-abilities.md)). The plan is shown whole by the Companion's window,
    the yes is for that plan once, and **the host puts the planned files in place itself**, keeping what they replace. Never let a yes
    be given ahead, for a plugin as a whole or by anything but the person's press. **What a plugin does by itself (0.140.0) only reads,
    starts switched off, and never spends money** (the owner: "Off until you switch it on"): only `plugin_itself.rs` starts it, so never
    add a plugin's report to a scan, or run one because a page was opened. Nothing here can measure what a job costs,
    so no text may say it is held to its price.
  - **The Companion asks AI services for a plugin, and only as its plan showed** (0.142.0; the owner, 4 Dec 2026: "The Companion asks the
    service for it."; [`docs/plugin-abilities.md`](docs/plugin-abilities.md)). Only `plugin_requests.rs` does: after the yes, with each
    request's words, pictures and price as shown, and settled again first. **No plugin is ever handed a key, and nothing without a price in
    `config/ai-makers.json` is asked.** Those prices are data with the day they were read: change a price or that day only after reading the
    service's own page, and call a maker `measured` only after comparing it with a real bill. **Agents and tests never send a real
    request**: it spends the owner's money.
  - **What a plugin adds as data runs nothing** (0.141.0; the owner, 4 Dec 2026: "Go ahead with slice 8"): its charts are worked out by the
    tool kit from the kit's own reports, the places it names of a game are only ever read from, and a translation changes words alone.
    **A new window whose yes can cost the person something joins `src/lib/i18n/protected.ts` and its test**, so no unsigned translation
    can word it.
  - **The window itself never goes online**: its engine's network is off. Everything online is the host's or the kit's.
  - **A change to what a plugin may hold or ask for** goes in the host's reader, the kit's `plugins` command with its shared cases
    (`fixtures/plugins/manifests.json`, `plans.json` for a job's plan, `facts.json` for Home and the
    Atlas, and `parts.json` for charts, languages and games, which both sides' tests read), the card's words, the Guide,
    `docs/plugins.md` and `docs/plugin-authors.md`. The format may change until the Companion's 1.0 (the owner: "Open now, freeze later"), and a change is
    said in the changelog, since other people's plugins now stand on it.
  - **A game's own tools come apart from the installer** (0.137.0; the owner's cards, 3 Dec 2026: "Fetched when wanted", and own
    updates "Yes, on its own"). The installer carries the plain tool kit; the kit's `games/packages.json` says what leaves it. **The
    program takes a package only as the one it was made with, by its hash, or signed by a key in `config/plugin-keys.json` itself,
    never by an author one of them vouches for**, and joins it only to a kit it names (`companion_core::game_tools`). Beside the
    repository the kit is whole and none of this runs, so **a page never counts on a game's tools being there**: it finds them in
    the manifest, as always. **Signing one and putting it on the public list are the owner's**, as with plugins.
- **Every kind of call to the internet has its own switch, on for the repositories on the games list** (0.61.0; the owner, 23 Nov
  2026: "On for listed repositories with a setting to disable otherwise, with applicable warnings of severe loss of
  functionality"; `docs/online.md`). **Off means off**: no call of that kind, on a press or by itself. A report is passed the flag
  that takes it online only while the manifest calls it `reads-online`; a look the program makes by itself says so
  (`--automatic`), keeping the hour's last keyless GitHub calls for a press. **Nothing is ever sent about the person by
  itself**: calls only read public pages, keyless, **except AI services** (0.71.0; the owner's choice of 23 Nov 2026), which sends
  only text the person was shown and chose to send, with their key or through a program they log in to (0.115.0), on their press, or what a plugin's plan showed them, on their yes (0.142.0); **it starts off** (`Kind::starts_on`);
  **except a note by e-mail** (0.246.0; the owner's go of 31 Dec 2026), which starts off too and sends one count, by itself, from the person's own
  account to the address they typed; and **except Plugins** (0.134.0), where what is sent is each plugin's maker's word, to addresses the person
  allowed one by one. Settings → Going online and About show the same list of kinds (`docs/architecture.md` says what each
  contacts). **A new kind
  joins `companion_core::online::KINDS`, the window's words and the Guide's Going online entry in one change.**
- **Something's off, without agent sessions, opens a GitHub issue to send yourself, and never posts** (0.100.0; the release
  audit's C5; the owner's choices by card, 25 Nov 2026): the host builds the issue only from the person's words, the page's name
  and the versions (`report_page::report`), shows it whole, and on Open on GitHub saves the picture (their home folder hidden in
  its text first) in their Pictures folder and opens only `report_page::ISSUES`, filled in. They submit it on GitHub, or don't.
- **Report links open GitHub in the browser, and never post** (0.65.0; the owner's choice of 23 Nov 2026: the Logs page only).
  Only an address for a repository the kit named: our repository's new-issue form filled in, another author's blank form, or one
  of their issues. **Another author's form is never filled in**: drafts to them go through the owner's tracker (phobos-modkit
  `rules/reports.md`). Listing their issues reads only on a press, while Their reports is on. **One place in the code hands an
  address to the system** (`companion_core::process::open_address`).
- **Otherwise read-only towards games, saves and repositories.** The only other things the program writes, each only on the
  owner's press unless said:
  - the owner's test verdicts (owner, 17 Nov 2026) and, since 0.9.0, their word on notes no row names ("make a row" or "no row
    needed"; owner, 18 Nov 2026, phobos-rimworld's seen-in-play checks), appended in its own folder. phobos-modkit's `test-pass`
    reads both and `apply` writes verdicts into a test list, never this program;
  - **screen notes** (0.22.0; a question too since 0.130.0; since 0.225.0 the text being edited, and the files a session may change,
    ticked by the person and only where the page names them), written whole; only the kit's `screen-notes resolve` writes beside them.
    **A saved note is handed to a session filled in, never sent**: Claude Code's panel in Visual Studio Code, or the Chat page;
  - **Back up now** (0.22.0): a copy of this program's records into a new dated folder in the folder the owner chose, while the
    manifest calls it `writes`; it never deletes a copy. **It also runs by itself** (0.29.0; owner, 20 Nov 2026: "every few hours
    when it's open, and if the schedule is missed, the soonest next opportunity"), under the same check, and Home says when one
    failed and why. **It belongs to no plugin** (0.138.0; the owner, 3 Dec 2026), so nothing switches it off. **It is the one record this program writes without a press;**
  - **Kept answers** (0.116.0; the owner's choices of 28 Nov 2026, `docs/design-record.md`, "Speed"): after each of the slow
    readings `config/kept-answers.json` names, its answer is written whole into `answers/` in this program's folder, without a
    press, so the page shows it at once next time while it reads again, **where the reading usually takes over a second** (0.213.0). **Never a record**: the kit's `records` leaves the folder out. A page
    showing one **holds every button that changes something until the fresh answer lands** (`lockWhile` from `thisPage()`); a new
    slow reading that keeps its answer does the same. **An answer's layout number is raised when its types change** so that an older
    one could no longer be drawn: `keptLayouts.test.ts` fails until the file says so, and one of another layout is never shown. **An answer that says something is missing from it is never kept** (0.228.0; `kept_answers::lacks`, `shell/limits.ts`). **Reading ahead** (Settings → Games, on by default: it only reads) has the window ask those readings by
    itself, in the Background lane; the host refuses one asked ahead while it is off;
  - **Copy now** (0.42.0), for a repository with `config/safe-copies.json`, while the manifest calls it `writes`: into the folders
    the owner chose and marked, and a push of the private repository the owner chose. It deletes nothing at a source and lets go
    only older copies beyond the number a set keeps (the saves, kit 1.68.0); the kit keeps anything made from a game's or the
    owner's private files off every shared place. **Check the copies** only reads;
  - **Restore** (0.43.0), into a folder the owner picked, and **Let go**, for one copy the kit lists as no longer taken: each only
    after the owner's yes on the card, while the manifest calls it `writes`. Restore never replaces a different file unless the
    owner then presses Replace older files, and never a newer one; Let go never touches the file the copy was made from;
  - **Decide** (0.22.0): the owner's answer, appended in this program's folder;
  - **Keep and open the next**, **Nothing wrong with it** and **Take my answer back** on the Texts page (0.146.0; the owner's card of
    5 Dec 2026, "A page in Companion"; `docs/texts.md`): the kit's `words judge`, one line appended per repository in this program's
    folder, only while the manifest calls it `writes`; nothing in a repository changes;
  - **Looked at** on a setting the Mods page lists as new (Settings to look at): the mark, appended per repository in this
    program's folder; nothing in a repository or a game changes;
  - **I've read it** and its **Undo** on a temporary patch the update check asked about (0.104.0; the owner's choice of 27 Nov
    2026, "Finish today's loop"): the kit's `reviews mark`, appended per repository in this program's folder, only for a row and
    build this run's check named, while the manifest calls it `writes`; nothing in a repository changes;
  - **Workshop uploads** (Settings, Publishing; 0.69.0): the owner's On or Off, and since 0.156.0 the two batch checks, in this
    program's folder;
  - **Code colours from VS Code** (Settings, Appearance; 0.77.0, `docs/code-reading.md` step 2): a VS Code theme's code colours,
    read on **Bring in** from a theme the host's own listing of VS Code's themes named (checked against a fresh listing) or from a
    file the person chose in the Open dialog, with the files it builds on only from its own folder; kept, chosen and removed in
    `code-colours/` in this program's folder. **Find VS Code's themes on this computer** only reads;
  - **Save a picture** (P) and **Something's off** (!): a picture of the page into the owner's Pictures folder (a D'thorga
    Companion folder) and the clipboard, or into a screen note above;
  - **First steps** (0.35.0): a new, empty games list where there is none, naming the projects folder the owner chose; it
    refuses when a list is already there. Adding a game to it is the Settings page's, above;
  - **The daily run of safe copies** (Settings; the owner's word of 22 Nov 2026): the kit's `safe-copies schedule`, which sets or
    removes the owner's one Windows scheduled task, "D'thorga Safe Copies", and no other;
  - **Set aside** on Settings → Setup (0.87.0): the keys of the programs the person said they don't need, in `setup.json` in this
    program's folder.

  **The Game files page only reads**; Show in folder opens the file manager on a file inside a folder the last report named,
  on something the person made that the kit's `game-files extras` listed in this run (0.253.0), or an exact picture the host listed or the
  owner chose in the Open dialog, and nothing else.
- **The core never names a game.** A game reaches it only through the manifest's `game` field and the owner's own list,
  `.local/games.json`, which holds personal paths and is never committed.
- **Git is read with `--no-optional-locks` and `core.fsmonitor=false`**, through `companion_core::git`: reading takes no lock and
  starts no background watcher. A test that makes a repository sets `core.fsmonitor false` in it and removes it with read-only
  handling.
- **Tools run as processes through the pinned kit.** Fix a tool in phobos-modkit, then move the pin; never edit the submodule.

## How it is built

The layers, the folder map, a page's parts, how the kit runs and how to add a page are in
[`docs/architecture.md`](docs/architecture.md). The rules:

- **The window presents, the host decides.** Svelte components show what they are given. Only a `desktopClient.ts` may import
  `@tauri-apps/*` (`src/lib/shell/tauriImports.test.ts` holds it). Tauri commands stay thin: each only
  delegates, in a line or a few, through `blocking` in `src-tauri/src/lib.rs`: it may find the data folder and unpack what it was
  given, and every check and decision is in the page's own module. **The one exception is a command sent raw bytes** (`save_picture`,
  `report_open`, `save_screen_note`): a raw body comes only with the request itself, so the command takes the bytes and their headers
  out first, then delegates.
- **Quiet while a game runs** (0.253.0; phobos-rimworld's slice `sp-s10`; `companion_core::playing`): a new look the window makes by the clock goes
  through `lessOften` (`src/lib/shell/quiet.svelte.ts`), as `every(ms, lessOften(look))`. What a person opens or presses never does. Whether a game
  runs is asked of `playing`, never by another list of processes.
- **The start has a budget** (0.253.0; slice `sp-s8`; `config/speed-budget.json`): load a large library on first use with `await import`. Raise the
  number only for ordinary growth, in the same commit, saying why.
- **Slow readings take turns; presses never wait** (0.116.0; the owner's speed round of 28 Nov 2026: a page's reading ran three to
  four times slower beside a dozen others). A command that only reads and can take seconds runs through `queued`, or `reading`
  when its answer is kept, in `src-tauri/src/lib.rs` (`companion_core::lanes`: at most three at once, readings ahead one at a time
  behind them). **A press, a write and a long run (a watch, a snapshot, an agent) stay in the Free lane**, so the queue never holds
  up what the person asked to happen. **What the program asks by itself is asked ahead** (`ahead`: the page list's scan, its sort
  and watched reports too), and **a reading ahead holds one turn for the whole reading, in the order asked** (0.157.0), so they
  never take turns about. **As many readings ahead run at once as the person chose** (0.158.0; the owner's card of 7 Dec 2026, "As a
  setting": Settings → Games, 1, 2 or 3, starting at 2; `lanes::AHEAD_AT_ONCE`). A page's reading never waits behind one, and
  **joins the same reading already running**, ahead or for a page (`lanes::READINGS`), rather than reading it twice, unless something
  changed after that one began (0.213.0). **A reading in `kept_answers::STEADY` is answered from memory while a look says nothing it
  reads has changed**, and Read again always reads (`fresh`). Add one there only when its parts show everything it reads: never one
  that says whether a program runs, or that goes online. The kit's manifest is kept in memory until the kit's files change (`kit::read_manifest`).
- **One stuck reading never freezes every page** (0.205.0; the owner, 22 Dec 2026: "Can we defend against this sort of thing in the
  future?"; `companion_core::watched`). A reading long past its usual time gives up its turn to one that waits, and one that will
  never answer is ended, in words, on its page. **Only what the kit's manifest says `reads` is ever ended, stopped or listed with
  Stop it** (`kit::only_reads`); a run that builds, installs or writes has no limit. `src-tauri/core/tests/stuck_reading.rs` shows it
  with real processes. A new way of running a kit tool that only reads goes through `kit::run_hearing`, or keeps these rules itself.
- **Runs of the kit begun beforehand answer readings only** (0.215.0; phobos-rimworld's slice `sp-s5`; `companion_core::ready`), each
  once. `kit::run_with_input` alone gives one, and only to what `only_reads`; **anything a run is begun with that can change while the
  program is open belongs in its key**, as the kit's files, the games' tools and the environment do. What ends the program or
  replaces its files ends them first (`before_exit`).
- **Every page's opening is timed** (0.208.0; phobos-rimworld's slice `sp-s1.2`; `companion_core::page_times`,
  `src/lib/shell/openings.ts`), so a new page needs nothing of its own. **A new way of running a kit tool that only reads tells
  `page_times::HERE`** (`run`, `wait`, `answered`), as `kit::run_with_input` does, and **work handed to another thread takes its
  opening with it** (`page_times::here`, then `within`). What the window asks by itself, whichever page is in front, is named in
  `openings.ts`, or it counts against the page. How long a reading usually takes is `page_times::usual`, never a second figure. The
  captures and the trend hold names of pages and tools only, never a game's, a repository's or a file's.
- **Code more than one part uses lives once** (owner, 19 Nov 2026; `docs/history/shared-code-audit.md`): in the host, the `companion-core`
  crate (`src-tauri/core`), which holds no Tauri; in the window, `src/lib/shell/`, `src/lib/changelog/` and `src/app.css`. A
  page's own module keeps only what is its own. Every request goes through `ask` (and `BROWSER` outside the program), every kit
  answer through `Outcome`, every change through `allowed_by_manifest`, the window's text to the kit always as one argument
  (`args::Args::given`), every date through `dates.ts`, and every dialog over the window through `WindowDialog.svelte`. **Before
  writing a helper or a style, look there first.**
- **Words live in `locales/en-AU.json`**, never in a component; a test holds every key to it. Fluent, with named variables. Each can be
  translated by a plugin (0.141.0), so it holds words, blanks and choices only, and a changed blank is a new key.
- **Colours come from the theme in use**, by role, never a literal colour in a component. A test holds the program's own themes
  (`themes/*.json`) to the contrast rules. Colour never carries a meaning alone.
- **How much colour is the owner's choice** (0.126.0; the owner, 29 Nov 2026: Gentle, Medium or Bold, "with Medium as the
  default"): `data-colour` on the root, and `app.css`'s `--tint` (0 % at Gentle, 14 % from Medium). A new coloured edge, chip or
  marked row takes its role's tint as a layer over its own background (`background-image: linear-gradient(var(--tint-<role>),
  var(--tint-<role>))`), never a fixed background, so Gentle stays plain. Each page's colour is its side's (`pageGroups.ts`,
  `--page-hue`): lines at every amount, shades from Medium. **A stark theme keeps its plainness** (0.183.0; the owner, 15 Dec
  2026, of High contrast: "keep it stark"): one whose surfaces are all greys (`isStark`) marks the root `data-stark`, and the
  colour 0.183.0 added (panels edged and washed in their page's colour) is written `:not([data-stark])`, as is any added later.
- **A theme is data, never CSS** (0.33.0; the owner, 20 Nov 2026: themes "as OnAir has them", after onair-wyrmgrid's ADR-0009): a
  version, an id, a name, an optional author and exactly the twenty roles as `#RRGGBB`, with the twelve code colours (0.76.0) and
  the three band colours (0.126.0) each all or none, at most 32 KB. A theme with none takes them from its other roles
  (`CODE_FROM`, `BAND_FROM`), so a theme made before stays usable. The
  host's `companion_core::themes` is the authority: it checks the shape and the contrast (words 4.5:1, chart colours 3:1, lines
  1.5:1, on every surface and every shade; band colours 3:1; code colours 4.5:1 on the background and on removed and added lines) before a theme is kept or used, keeps the owner's themes and choice in the program's own folder, opens the Open
  and Save dialogs itself, and falls back to House D'thorga, saying why, when the chosen theme is missing or fails. The window
  sets only `--colour-<role>` from it. A new role is added to the format, every theme file, both checks and the maker in one
  change.
- **Panels share one frame** (0.189.0; the owner's screen note of 15 Dec 2026, "this page can be made tidier and possibly other
  pages in a similar vain", and their card "Every page"; the owner, the same day: "We should be using a shared framework/kit
  wherever possible/reasonable"). `app.css`'s `.panel` draws every panel's box and heading, and `.panel-part` a part inside one;
  a new panel uses `src/lib/shell/Panel.svelte` or puts `class="panel"` on its section, and styles only what is its own (a
  layout, a coloured start edge). `src/lib/shell/panels.test.ts` refuses a component that draws a panel's frame itself.
- **Controls are at least 44 px**, nothing needs a drag or appears only on hover, everything is reachable from the keyboard, and
  the type floor is 12 px. **The page list down the left is the one exception: its rows are 40 px** (the owner's choice of 23 Nov
  2026, so the list shows without scrolling). **It shows one side at a time** (0.253.0; the owner's card of 1 Jan 2027: "Too many at once, Pages are in odd
  groups, Game and agent work mix"): Agents, Games or Code, with Home, Search and the program's own pages always there. A page only some
  games' tools serve is listed in `PAGE_SURFACES`, and is left out for the rest.
- **A page too long to read in one scroll is divided into tabs** (0.66.0; the owner, 23 Nov 2026: "a huuuuuuuge vertical trail of
  information"): `src/lib/shell/Tabs.svelte`, its tabs listed once in `PAGE_TABS` (`src/lib/shell/tabs.ts`), each a step of the
  trail with its own address, and a tab with something waiting says so in words. A new page with tabs adds its row there, its
  `tab` values to `docs/cross-links.md`, and says so in its Guide entry.
- **Failures say what happened, what stayed safe and what to do**, then the technical detail folded away.
- **Charts come from the tools, drawn by one component.** The kit sends a chart block with roles, never colours;
  `src/lib/charts/CompanionChart.svelte` is the only component that draws, and `echartsCore.ts` the only module that imports
  ECharts, on demand. Every chart has a description read in place of the picture, its key in the page's own text, its values where
  a pointer isn't needed, and **Show the numbers** for the table. Motion stops for reduced motion; chart text is 13 px.
- **The globe comes from the tools, drawn by one module.** The kit sends a globe block (phobos-modkit `docs/manifest.md`);
  `src/lib/atlas/globeScene.ts` is the only module that imports three.js, on demand, and `planet.ts` holds the arithmetic, tested
  without a screen. Every move has a button and a key; dragging and the wheel are shortcuts. Colours for a measure come from
  `colours.ts`'s ramps, chosen by the dataviz rules; a category layer brings the kit's own colours.
- **Markdown is read as words, and diagrams are drawn by one module** (0.154.0; the owner's cards of 6 Dec 2026, "Code viewer +
  Guide"). A file's Markdown becomes blocks of text in `src/lib/markdown/document.ts`, shown through RichText, never `{@html}`.
  `src/lib/diagrams/mermaidCore.ts` is the only module that imports Mermaid, on demand, at `securityLevel: "strict"` with no HTML
  in labels, and `Diagram.svelte` shows what it draws **only as a picture (`<img>`)**, so nothing in a diagram can run or fetch:
  never put Mermaid's SVG into the page itself. Colours come from the theme by role (`diagrams/presentation.ts`); a diagram's
  `accTitle`/`accDescr` is read in place of the picture, and its source is one press away. **elkjs stays out** (EPL-2.0 or
  GPL-3.0): `vite.config.ts` points it at `noElk.ts`, and `presentation.test.ts` holds both.
- **Code is coloured by one module, from the theme** (0.76.0: VS Code's grammars; the owner, 24 Nov 2026, `docs/code-reading.md`).
  `src/lib/code/shikiCore.ts` is the only module that imports Shiki, run in a worker by `highlightCore.ts` (in the window only
  where no worker starts), on demand, a grammar at a time; the kit names what a file is and never a colour. Which scope takes
  which of the theme's twelve code colours is one table, `src/lib/code/scopeRoles.json`, from VS Code's Dark+ rules; a test holds
  its roles to the host's `CODE_ROLES`. Pieces become `tok-<role>` spans coloured in `app.css`; the "something went wrong" colour
  is never used for code. A changed line carries a `+` or `−` mark beside it. Code reaches the page escaped (by `piecesToHtml`, or
  by `hunkHtml`): never put file text into `{@html}` any other way.
- **Work that takes time shows a bar and says what it is doing** (owner, 19 Nov 2026). Every request that runs a tool gives the
  host a progress channel, and the host passes on the tool's progress lines; `ProgressBar.svelte` is the one component that draws
  them: filled when the tool can count its steps, moving when it cannot, always with words, and its latest line of output beneath.
  A new tool that can take more than a moment speaks progress lines (phobos-modkit `docs/manifest.md`, Progress) before its page
  is built. **A read again that keeps the page on screen still shows a bar** (owner, 19 Nov 2026: a silent Read again "you ...
  think that the app ... is broken"), and its button says it is working until it is done.
- **Quantities are preset buttons or the game's own kind of control**, not sliders.
- **Every move goes through the window's trail** (owner, 19 Nov 2026: `docs/cross-links.md`, N1 to N3): a link calls `go` or
  `openDialog` (`src/lib/navigation/navigation.svelte.ts`), a choice on a page calls `setFocus` and reads it back from `here()`
  (both from `thisPage()`: the page rules, below),
  and the code viewer and the changelog as it stood are drawn by the App from the trail, never by a page. A new page lists the
  focus keys it reads in `docs/cross-links.md`, and a new kind of thing joins Go to anything (`src/lib/navigation/goto.ts`).
- **The page rules** (0.207.0; the owner's cards of 22 Dec 2026, `sp-first-slice` and `sp-page-rules-order`; phobos-rimworld's
  `docs/development/companion-speed.md`, SP3). A page can be **hidden and still alive**, so every page, and every part that may sit
  in one, asks `thisPage()` (`src/lib/shell/thisPage.svelte.ts`) instead of the window:
  1. **Its place holds still while it is hidden**: `here`, `setFocus` and `goTab` come from `thisPage()`, never from
     `navigation.svelte.ts`. `go` and `openDialog`, which leave the page, still come from there.
  2. **It is asleep while it is hidden**: a clock, a poll or a listener on the window starts in `whileShown` and is stopped by what
     that returns; shortcuts go through `offerKeys`; a chart, the globe or anything else that draws or holds the graphics card is
     drawn only while `inFront()`; `onReturn` catches up. **The one exception is asking after a job the page itself started.**
  3. **It is never let go while it holds unsaved work or a running job**: the part that holds it says so with `keepWhile`.
     **What a person types outlives the program too** (0.248.0; the owner's cards of 31 Dec 2026): a part that takes typed words keeps them
     with `keepUnfinished`, `keepEach` or, for an edit of something stored, `keepEdit` (`src/lib/unfinished/keepUnfinished.svelte.ts`),
     or is listed with its reason in `neverKept.test.ts`, which fails otherwise. **Never beside a password box or a key.** A focus that
     asks a page to do something, rather than show something, joins `REQUESTS` in `src/lib/unfinished/where.ts`.
  4. **It says what it reads, and how it reads that again** (0.210.0): `readsAgain(parts, run)`. A kept page comes back as it was
     left, a quick look (`look_for_changes`) asks whether one of its parts changed, and only then `run` reads again. In `run` the
     page leaves out its "Reading…" (`quietly()`), and shows a failure like any other. Without `run` it is made afresh; with no
     parts it comes back as it was. **A button that changes something is disabled while `locked()`.** A page that says nothing is
     made afresh when anything changed, which is safe and slow.
     **Look again, the button and the R key, runs the same `run`** (0.217.0), with `fresh` true: then nothing is skipped or answered
     from memory. So `run` numbers its asks, where a later one can overtake an earlier, and **keeps what the person has not finished**,
     saying so. A page never takes `look-again` for itself; `readsAgain.test.ts` holds both.
  **Pages kept in memory** (0.210.0; the owner's cards of 22 Dec 2026): Settings → Games, 0, 1, 3 or 5, starting at 1. Which stay is
  `src/lib/shell/keep.ts` alone; `keeping.svelte.ts` holds them for the App.
  `PageFrame.svelte` takes a hidden page **out of the document**, so nothing that looks for words, ids or dialogs finds it: a page
  keeps no element it looks up itself across being hidden. **What the owner chose to end on leaving a page still ends**: Chat's
  agent, Explorer's snapshot, Memory's key in the game. **An added plugin's page is not kept at first.** The gate's "code guards"
  step (`config/code-guards.json`) refuses a new reader of the live place, a new raw clock or listener, and shortcuts offered past
  `offerKeys`; `tests/accessibility/page-rules.spec.ts` keeps every page alive at once and checks that hidden ones run nothing. A
  new page joins the harness it reads, `tests/kept/Kept.svelte`.
- **The Guide is kept with the program** (0.34.0; the owner, 20 Nov 2026: "documentation, or an encyclopedia, into the Companion,
  so I know what to do or how to find something"). **A change that adds or alters a page, a panel or a button updates its entries
  in `guide/` in the same commit**: the page's entry, any How do I…? answer whose steps it changes, and a word it introduces. Each
  entry is a small file (`docs/guide-entries.md` gives the format); write it as the player guides are written: answer first,
  numbered steps, **bold** for what to press, the key beside it, and the button's words exactly as the page shows them.
  `src/lib/guide/entries.test.ts` refuses a page with no entry, a link or See also to no entry, a Take me there a page cannot
  show, and an entry nothing links to.
- **A page's common moves have keyboard shortcuts** (owner, 19 Nov 2026), listed once in `src/lib/shortcuts/actions.ts` with its
  default, and offered by the view while it is on screen (`offerKeys` from `thisPage()`; the window's own parts use `register` in
  `src/lib/shortcuts/registry.ts`). They never act in a text
  box or a part that takes keys itself, and every one can be changed or turned off in Settings. A new page adds its moves there in
  the same change. **Once every letter was taken** (all 26 since 0.50.0), the owner allowed two more ways (23 Nov 2026: "repeat
  where never together (while trying to prevent confusion) and just using Shift, Ctrl, Alt, keys"): **a key may repeat in places
  never on screen together**, given a like move in each (J and K step through items wherever they appear), and **a key may be held
  with Shift, Ctrl or Alt**. A single key stays first where one is free.
  **A key that needs an F-key, Ctrl, two held keys or a far key with Alt also gives its `easierKey`** (0.148.0; the owner's choice by
  card, 6 Dec 2026, "Alt + a near letter"): a single key, or Alt with Q W E R T A S D F G Z X C V B or 1 to 5, for the easier set
  chosen in Settings → Look and keys → Keys. `shortcuts.test.ts` holds it, and a Guide entry names a key as `{key:action}`.
- **Dark first.**
- **A new library has to earn it**: a real need now, less upkeep than a small local version, one place it can be replaced from,
  tests that fit, and safe behaviour when it fails. Record it in `THIRD_PARTY_NOTICES.md`.
- **Everything carried goes out with its licence text** (0.216.0; the owner's screen note of 24 Dec 2026). The gate's "licence texts"
  step reads the lock files; **anything carried that no lock file names** (a program, a font, a file copied in) gets a row in
  `config/licence-texts.json` in the same commit. A page never reads a file of this repository while running: build it in.
- **A new page follows the checklist in `docs/architecture.md`, "How to add a page"**, so it reaches every list it belongs to.

- **What a version adds to see gets a row in this repository's own test list, in the same commit** (0.206.0; the owner, 22 Dec 2026,
  by card: "Companion gets its own test list"): [`docs/test-list.md`](docs/test-list.md), which says how a row is written, and which
  the Tests page shows. A design slice built here names its rows in its design list, so Designs can count it as seen in play. End a
  session that wrote rows with the kit's `test-pass brief`, as the shared rule says. **Never label anything untested.**

- **Every change works on Linux too, or `docs/linux.md` says what does not** (0.255.0; the owner's card of 1 Jan 2027, "As a preview"; the rule is the agent's).
  On GitHub, Verify's `linux` job checks the host there. **Never let the window's engine reach the network on Linux**: `by_the_clock::offline` and
  `close_side_door` hold it, for every window the program makes, and the frame trial proves them.

## Names

Names people see, and every public page, follow the shared `external/phobos-modkit/rules/brand.md`.

## Checks

**Land finished work with the kit's `land start`** (phobos-modkit `docs/landing.md`; `config/landing.json` says how here). **This repository's gate is `python scripts/check-all.py`** (the shared rule: chain the commit on it). It runs the steps in `config/gate.json` and prints only what failed. After
cloning, run `git submodule update --init` and `npm ci`; the browser check also needs `npx playwright install chromium`.

Build output stays out of the repository: `scripts/with-target.mjs` and the gate send it to `%LOCALAPPDATA%\phobos-modkit\target`.

**Each page people read has a word budget** (owner, 23 Dec 2026, by card: "Budget in the gate", after the documentation clean-up): the
README and the pages of `docs/`, in `config/doc-budget.json`. The gate's "doc budget" step fails a commit that takes a page over its
number: **tighten the page first**, and raise the number only when the page truly needs the room, saying why in the commit. The design
record, the test list, what is still to build and dated hand-offs are left out. `python -m phobos_modkit doc-budget list --root ../../..`
(from `external/phobos-modkit/python`) shows which pages have least room.

## Git and versions

- **Public, MIT** (agent default, matching its siblings). Never change the repository's visibility.
- The version lives in `package.json` and `src-tauri/Cargo.toml`, and a test keeps them equal.
- **Tag each version, and publish its release yourself once every check on GitHub passed** (0.85.0; `docs/releases.md`; the owner, 4 Dec
  2026: "I thought I gave you authorization to self-publish with regards to GitHub?", of their "make it the rule for the future" the day
  before, which an agent had read as a word needed for each version). Once a version's commit is pushed, tag it `vX.Y.Z` and push the
  tag: GitHub's Windows and Linux machines build the signed installer and AppImage (0.255.0) and a **draft** release, with the file of each game's own
  tools beside them (0.137.0). **A published release reaches everyone's updater, and can't be taken back from those who have it**, so:
  - **Follow every step under "Publishing a version" in `docs/releases.md`**, and publish nothing when one of them fails: say so.
  - **Tell the owner which version is out**, and what of it nobody has yet seen on screen.
  - **The owner may hold one back**: a version they asked to see first waits for them.
  - **This covers the Companion's own releases on GitHub, and nothing else**: not the Steam Workshop, not a plugin or the public list.

  **Agents never make, see or hold the update key, and never change the repository's secrets.** The owner's one-time setup
  was done on 25 Nov 2026 (both secrets, and the public half in `tauri.conf.json`); should the secret ever go, the release build
  stops at its first step and says why. **Never change `plugins.updater.pubkey`** without the owner's word: every installed copy
  takes only updates signed by the key it carries.
- **Build the installer for the owner after every new version** (owner, 18 Nov 2026: "build it ahead of time for me"): once the
  version is committed, run `npm run installer` and tell the owner the setup file's full path
  (`%LOCALAPPDATA%\phobos-modkit\target\release\bundle\nsis\D’thorga Companion_<version>_x64-setup.exe`), so all they do is run
  it. Run `npm ci` first only when `package-lock.json` changed. **VS Code's Svelte language server holds `node_modules` files open**
  (its esbuild helper and rollup's native module), so `npm ci` fails with EPERM while it runs, after deleting most of
  `node_modules`: stop only that server first (a `Code.exe` whose command line names `svelte-language-server`, never a filter that
  matches the stopping command itself), then run `npm ci` at once; it restarts itself when a `.svelte` file is next opened.
