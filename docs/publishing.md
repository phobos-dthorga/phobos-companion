# Publishing to the Steam Workshop

**Answer first.** A **Publish** page in D'thorga Companion takes any game's mods to the Steam Workshop: each mod's state on
Steam, its Workshop page edited with a live preview, the change note built from its changelog, and buttons to prepare, upload
privately, make public and read Steam back. It sits on phobos-modkit's `steam-publish`, which came from phobos-ostranauts'
scripts on 8 November 2026. **Designed and built 23 November 2026 (Companion 0.69.0, kit 1.97.0 to 1.102.0).** **The owner's
checklist for the first uploads** (a private and a public Ostranauts update as proof, then a RimWorld mod's first) is
[first-upload.md](first-upload.md). **The plan as it was, its build order and the planned-against-built table are history:
[history/publishing-plan.md](history/publishing-plan.md).**

## Pictures (0.177.0, kit 1.249.0)

The owner, 14 Dec 2026: the descriptive pictures in the Workshop descriptions "REALLY need updating", and "why not make this a
functional part of Companion?"; their cards chose **the full tab**, pictures loaded from **the release tag** once public, and the
empty tiles filled from **shipped textures first**. The plan and its five steps are
[handoff-2026-12-14-workshop-picture-cards.md](history/handoff-2026-12-14-workshop-picture-cards.md); this is step 4's first slice.

- **How it works.** The kit's page reading names the card list beside the page (`steam-publish page`, `cards`). The tab reads it
  with `workshop-cards check` (reads), shows each card's picture now and what moved; **Draw new pictures** runs `draw --preview`
  (writes only the kit's preview folder, in its cache); **Use the new pictures** and **Use this one** run `accept` (writes the
  pictures and their records into the list's folder in the repository), on a yes. The kit refuses a preview whose card or sources
  changed since drawing, with nothing copied. The window sends only the game, the repository, the mod and card names the last
  check named; the host joins each picture's whole path and hands it over through the screenshot reader.
- **What it lets the person do:** redraw a page's pictures and compare before anything changes. **What it stops:** nothing.
  **How it changes things:** a picture moves only on a press and a yes, and git keeps the old one until a commit. **What else
  notices:** the upload: preparing refuses a picture not committed (kit 1.243.0), so **commit new pictures before preparing**.
- **Every game:** a page with no `cards.json` beside it says so. **Pillow** draws the pictures; the installer carries it in its
  portable Python (kit 1.249.0's `lsp runtime`), and beside the repository the PC's own Python needs it.
- **The card form** (0.178.0, kit 1.250.0; the owner's word of 14 Dec 2026, "the tile editing form"): **Edit the cards** reads the
  list (the host reads only the list the page reading named, inside the repository) and the pictures a tile may take (`workshop-cards
  pictures`, reads: the mod's own, beside its changelog). It edits headings, lines, tile labels and pictures, and typed figures, with
  move, remove and add by button; painted tiles and counted figures are kept as they are. **Save the card list** sends the whole list
  to `workshop-cards save` (writes), which writes it only when the whole list is sound. The window names a tile's picture by its path in
  the repository; the kit refuses one outside it or not a PNG or JPEG.
- **The text under each picture** (0.179.0, kit 1.252.0; the owner's word of 14 Dec 2026): the check names each grid and facts
  card's `text` (the lines its card makes, the lines the page has, and their state), and the window shows it readably under the
  pictures. **Write the text** is `workshop-cards write-text` (writes; on a press and a yes), for the cards the last reading named;
  `accept` now writes the accepted cards' text too. The kit keeps a caption under a picture, leaves a picture the page does not show
  for its author, and refuses a bold lead over 48 characters (the list's `longestLead`), since a welcome kit's setup card reads the
  leads as features. Only the open tab is mounted, and the Page tab reads the page afresh when opened, so it never holds an older copy.
- **The night queue** (0.180.0, kit 1.253.0; the owner's cards of 14 Dec 2026, from
  [handoff-2026-12-15-pictures-night-queue.md](history/handoff-2026-12-15-pictures-night-queue.md)): each reading also asks `workshop-cards
  gaps` (reads) for the grid tiles with no picture, each **gap**, **waiting**, **tried** or **arrived**, matched against the game's
  request files by `art_plan.tile` or, for a request written by hand, its `for` line. **Send the tiles to the night queue** is
  `workshop-cards request --stdin` (writes; on a press and a yes), for tiles the last reading called gaps, each with the subject
  the owner typed; the kit adds entries to the next night's file and never starts a run. **Put the picks in their tiles** is
  `workshop-cards fill` (writes), naming each shipped pick as its tile's icon. How a game's requests are made is its own
  `config/workshop-night.json`. The plan's step 4 is now built whole.
- **The owner's answers (15 Dec 2026):** a request goes into **the next free night, shared by every mod** (as built), and the tab
  **shows each tile's tries too** (0.182.0, kit 1.256.0): `gaps` lists each tile's first twelve `tryFiles` and its `pick` once
  `config/picks.json` offers it; the host names each try as a whole path only inside the repository (`tryWhole`) for the
  screenshot reader, and **Pick on the Picks page** opens `picks` at `repository/id`.

## The preview's pictures (0.171.0, kit 1.233.0)

The owner's screen note of 7 Dec 2026 ("we could improve this page and its layout, visually, by quite a fair margin") showed the
preview printing every `[img]` as its bare address, so "As Steam will show it" was not. The owner chose this fix first, on 13 Dec 2026.

- **How it works.** The kit's page reading and check name each picture's repository file, for an address under the catalogue's
  `imageBase` (`steam-publish page`, `pictures`). The host keeps the files the mod's last reading named, and `publish_page_picture`
  hands over only one of those, still inside the repository, at most 16 MB. The window shows it as a blob; the program's
  `img-src` stays `'self' asset: data: blob:`, so **nothing is fetched from the internet**. An address with no repository file is
  named in a dashed frame instead.
- **What it lets the person do:** see their page's pictures beside its words while editing, including pictures not yet pushed.
  **What it stops:** nothing. **How it changes things:** a wrong or missing picture shows before an upload, not after.
  **What else notices:** nothing outside the page; the kit's existing check still refuses a picture missing from the repository.
- **Every game:** a repository with no `imageBase` (phobos-ostranauts) would show any picture's address in its frame; its pages
  hold none today. **Risk:** none to the player's things; it only reads, so it has no setting (agent's grading).

## Gallery (0.166.0, kit 1.222.0)

The owner's cards of 9 December 2026 chose full gallery control, pictures with a version or alone, automatically shrinking a
copy for inspection, and all four sources: Steam, the game, accepted screen pictures and any file. The Gallery tab keeps this
separate from the existing publishing steps. **Move up** and **Move down** preserve keyboard focus; dragging is an alternative.
The current Steam gallery can be expanded beside the wanted order. The existing screenshot thumbnail and viewer are reused;
the window never fetches a picture URL. Source lists show 24 at a time (agent default) to keep large screenshot collections light.

| Design question | Answer |
| --- | --- |
| What does it let the person do? | Prepare the whole image gallery, inspect exact copies and byte counts, and send pictures alone or with a version for any Workshop game |
| What does it stop them doing? | Overwriting originals, silently discarding changed Steam galleries, sending an edited plan after its yes, or using SteamCMD for pictures |
| How does it change the way they work? | Gallery management joins the mod's Publish card; it no longer needs a separate round through Steam's gallery editor |
| What outside it notices? | Steam's public or private gallery after the owner's send; local kit plans, prepared copies and receipts; no game or save is changed |

**Risk: moderate (agent grade)**, covered by **Workshop uploads**, whose default is unchanged. Refresh asks before joining Steam;
it and retained-image downloads respect **Workshop pages**. Sending pictures requires its own yes naming mod and count, and the
host consumes the fingerprint it last showed; the kit checks it under its per-mod lock and re-reads Steam before removing
anything. Local plans take only starting indexes or files the host listed/picked. The host whitelists paths from kit answers
for the existing picture viewer. Accepted images come only from the game-free `game-runs screens` report and its `accepted`
field; no game launch or capture is requested. A repository without that source says so and offers the others.

The game-free gallery command, Valve references, byte budget, optional **FFmpeg for gallery pictures** path setting and failure
recovery live once in [the kit's guide](../external/phobos-modkit/docs/workshop-publishing.md#gallery-pictures-12220).
The local gallery reading was checked against the RimWorld and Ostranauts repositories; these checks did not contact Steam.

## Original request and choices

**Request** (23 Nov 2026): "I had an excellent set of scripts for Ostranauts that allowed for easy publishing of mods to the Steam
Workshop including things like the CHANGELOGs and so on. I wish to bring that over to the Companion now, especially in a visual way
for the user to modify and upload their mods easily." And, while it was being designed: "The Steam Workshop uploader should be
genericized as far as is possible."

**Owner's choices (question cards, 23 Nov 2026):**

| Question | Choice |
| --- | --- |
| How the Upload button reaches Steam | **Both, chosen per upload**: the running Steam client by default, SteamCMD beside it |
| Which repository first | **Both together**: phobos-ostranauts (10 real items) and phobos-rimworld, which adopts the tool now with every mod held. This lifts phobos-rimworld's "not before the first public beta gate" rule |
| Editing the Workshop page | **In the Companion**, with a live preview and a byte counter; Save writes the file in the repository |
| Other games this round | **Project Zomboid, Kenshi and Workers & Resources** |
| How generic | **As far as is possible** |

## Read this first (gotchas)

- **Only the owner's press uploads.** Agents, tests and CI never send anything to Steam; tests use a stand-in host and a stand-in
  Steam library. The first real upload from this page is the owner's.
- **No password, ever, on the Steam client route.** It speaks to the Steam client already running and signed in, as the Subscribe
  button does (kit 1.77.0). While it uploads, Steam shows the owner as playing that game. The SteamCMD route opens SteamCMD in its
  own console window; the owner types the login there, and the Companion never sees it.
- **New items are always created Private.** Making one public is a second, separate press with a stronger yes, and only from
  committed work.
- **Never create twice.** If Steam gives back no item number, the page says to look on Steam first and settle the receipt; it
  refuses a second create until then (the kit's rule, carried over).
- The original publishing logic matched phobos-ostranauts' records byte for byte (444 release notes, the same 5 of 10 items due).
  Its older PowerShell uploader put up those ten items; the records are in the kit's publishing guide.

## The four questions

| Question | Answer |
| --- | --- |
| What does it let the person do? | See every mod's Workshop state in one place, for any game: the version on Steam against the repository's, the versions waiting, what blocks an upload. Edit the Workshop page with a live preview. Read the exact change note Steam will get. Prepare, upload privately, make public and read Steam back, from buttons. Set tags and Required items without visiting Steam (Steam client route) |
| What does it stop them doing? | Uploading uncommitted work wider than Private; creating an item twice; a page or change note over Steam's limits; sending a version already on the item; going public without the second yes; uploading a held mod except privately with the hold acknowledged (since 0.144.1 the yes under the question, which names the hold, is that acknowledgement; before, the page never passed it on, so no held mod could go up); a mod and its ID file disagreeing |
| How does it change the way they work? | The scripts' sequence becomes one card per mod showing the next step; no console or password on the default route; a changelog entry turns Released after Steam is read back, not by hand |
| What outside it notices? | Steam: the item, its change notes, and every subscriber's next download. The repository: the catalogue, the game's ID file, the changelog's Released date. The Timeline (history log) records each upload. Home notes "versions waiting" |

**Risk (agent's grade, owner to confirm): moderate.** What can be lost: a broken or unfinished version reaching players, or text
published that should not be. Once public, subscribers download it at once; a fix is a new upload, not an undo. It is never sudden:
Private first, then a second press, and every check runs before each. By the shared design rule, a moderate risk has its own setting
that **starts on**: **Workshop uploads** on the Settings page, which hides the upload buttons when off (reading and preparing stay).

## How the kit publishes (moved to the kit's docs, 23 Nov 2026)

**How publishing works for every game is phobos-modkit's `docs/workshop-publishing.md`, its one home**: the game files and what they say as data, the repository's catalogue, the two senders (the Steam client by default, SteamCMD beside it), Steam's limits and our 7,500-byte budget, staging, receipts and reading Steam back. This page's design of those, written before they were built, was taken out in the docs rewrite (the owner's word of 23 Nov 2026: one home per topic); it is in this file's history. This page keeps what is the Companion's own: the owner's choices, the Publish page, its rules and what was built here.

## Who chose what

**Owner (23 Nov 2026):** the page itself; both senders, chosen per upload; Ostranauts and RimWorld together, with RimWorld's rule
lifted and every mod held; editing in the Companion; Project Zomboid, Kenshi and Workers & Resources; as generic as possible.

**Agent choices, owner to revise:** the game file as data with code only where needed, and the plain-folder game; `owner-press`; the
page's layout, tabs and buttons; the risk grade (moderate) and the Workshop uploads setting starting on; the build order.

## Answered (question cards, 23 Nov 2026)

| Question | The owner's answer |
| --- | --- |
| Retire Ostranauts' PowerShell uploader once the kit has made a real upload? | **Yes, after proof**: one private upload and one public update that work |
| Write a Workshop page draft for each RimWorld mod now, every mod held? | **Yes**: agent-written drafts, held for the owner's review |
| Workshop uploads setting: on or off at first? | **On** |
| When to build | **All six steps in one run** |

## Several mods at once (0.156.0, kit 1.210.0)

**Request** (the owner, 7 Dec 2026): "What I really need is some method of publishing and updating ALL or MULTIPLE mods in one go,
with appropriate warnings and such." It replaces **Update all waiting**, which sent every item with a newer version of one
repository and stopped at the first failure. How the kit plans and sends a batch is phobos-modkit's `docs/workshop-publishing.md`,
"Several mods at once".

**Owner's choices (question cards, 7 Dec 2026):**

| Question | Choice |
| --- | --- |
| Visibility | **"Batch may go public"**: updates keep each item's own visibility and new items go up private, but the batch may also make its items public behind a second, stronger yes that lists every item, its version and "everyone" |
| When a mod fails | **"Stop, unless it's unrelated"**: skip every mod in the batch that needs it (directly or through another), carry on with the others, report everything at the end |
| What always leaves a mod out | **Uncommitted or unpushed work**; **needs a newer version of a library than Steam has, and that library isn't in the batch** |
| What the owner made settings | **The installed copy differs from the repository** (leaves it out; **on** by default) and **no verdict on its test rows for this version** (leaves it out; **off** by default): "The last two should be available as settings. Second last enabled by default, very last disabled by default." |

**Agent defaults, owner to revise:** libraries first, in the repository's publication order (the owner saw it on the card); the
default ticks are every mod with a version waiting, **a mod not on Steam yet included** (it goes up private; **the owner's answer on
the Decisions page, 7 Dec 2026: "Tick it"**); a held mod is taken
privately, past its hold, since the yes names each hold, and an item that is held and already wider than private is left out; the
repository's version of a library stands for the version a mod needs (no game states minimums the kit reads yet); a mod with no test
rows for its version is not left out by the verdict check; where a repository does not say where its mods are installed, the plan
says it cannot compare and leaves nothing out for it; a package that cannot be made before the build (Ostranauts' "rebuild first")
is a note, checked again after the build.

**The four questions:**

| Question | Answer |
| --- | --- |
| What does it let the person do? | Send many mods in one go, from one list with ticks: see beforehand which go, in which order and how (new and private, an update keeping its visibility, or made public), and why any is left out |
| What does it stop them doing? | Sending work that is not committed or pushed; sending a mod built against a library Steam has an older version of, unless the library goes too; sending a mod after a library it needs failed; (as settings) sending what is not what they play, or what has test rows with no verdict; saying yes to one plan and sending another |
| How does it change the way they work? | One press and one yes replace a card-by-card round of Prepare and Send, and the failure of one mod no longer stops the unrelated ones |
| What outside it notices? | Steam and every subscriber, for each item sent; the repository's catalogue and release notes; Home's "versions waiting" note goes down |

**Risk (agent's grade, owner to confirm): moderate**, as for a single upload: what goes up reaches subscribers at once, but nothing is
sudden. The plan is shown first, the yes names every mod, going public takes a second yes naming every item, and a fresh reading
is checked against the plan shown. It is covered by the existing **Workshop uploads** setting (on by default), which hides **Send
several at once** with the other upload buttons.

**How the page and the host keep the yes honest:** the window sends only mod names and whether to go public. The host keeps the plan
it last showed for each repository; the yes takes it back (once), must name the same mods and the same public choice, and a fresh
plan must give the same fingerprint, which the host then passes to the kit so the kit refuses any other plan too.

**Checked on two games' repositories** with plans and what-if runs (no upload): phobos-rimworld (a mod left out for uncommitted
shared build files and an installed copy that differs; a new held mod left out because the library it needs was) and
phobos-ostranauts (four mods going, one held and public item left out, installed copies not comparable there).

## The page's layout (0.173.0)

**Request** (the owner's screen note of 7 Dec 2026): "It looks as if we could improve this page and its layout, visually, by
quite a fair margin?" The owner's go-ahead of 13 Dec 2026 took the three changes below, each the **agent's choice**, for the owner
to revise.

- **Send several at once takes the place of the cards and the mod in view** while it is on. Before, the batch panel sat above
  both, so the page held two ways of sending at once.
- **The strip at the top is one band in two groups**: **Sending through** (the Steam client or SteamCMD, and Send several at
  once) and **Is it still on Steam?** (Read Steam back, the two checks, Start over). The two longer explanations fold into **How
  these work**, closed at first.
- **Each card is three lines**: name and next step; the versions; the item and its visibility.

## The page alone (0.227.0, kit 1.344.0)

**Request** (the owner's card, 27 Dec 2026): "Teach the kit page-only uploads". Twelve Workshop pages had been redone on a day nine of their
mods were already on Steam at their current versions. How the kit sends a page, where its pictures stand and what it records is the kit's
`docs/workshop-publishing.md`, "A page on its own".

**Owner's choices (question cards, 27 Dec 2026):** where the mod's own files changed too at that version, **the page goes and the page says
so**; in Send several at once, mods whose page alone changed are **ticked from the start**.

- **A card whose page changed says "Its page changed: send it alone"**, and the mod in view says what changed. **Send the page alone**
  (Shift + U, when no version waits) asks first, naming the item, its version and that nothing else goes.
- **The yes is for the page shown**: the window passes the fingerprint its card held, the host checks its form, and the kit sends nothing if
  the page is another by then. The host runs it only while the manifest calls `send-page` `owner-press` and **Workshop uploads** is on.
- **Home's note** counts pages waiting apart from versions waiting.

| Question | Answer |
| --- | --- |
| What does it let the person do? | Put a better page or new pictures on Steam the same day, for one mod or many |
| What does it stop them doing? | Raising a version with nothing new in it for players; sending a page that is not committed |
| How does it change the way they work? | Page and mod no longer wait for each other |
| What outside it notices? | Steam's page for the item; the catalogue's record of page uploads; a tag for changed pictures. No subscriber downloads anything |

**Risk: low (agent's grade)**: words and pictures only, and sending the older page again undoes it. It sits under **Workshop uploads**.
**Agent choices, owner to revise:** one key for both sends, since a mod only ever has one of them waiting; the button also shows, without
calling it a next step, when the tools can't tell which page Steam has.

## A text the AI proposes (0.225.0, kit 1.340.0)

**Ask for a new text**, in the window Ask a session opens on the Workshop page, has the chosen AI service write the whole page anew. The page
compares it with the person's line by line, lists what the kit's own check finds in it, and **Use this text** puts it in the editor, unsaved.
**Save the page** passes the fingerprint its text was read with, and the kit refuses to write over a file changed since. `docs/ai.md` says
what is sent; the choices are in phobos-rimworld's `docs/development/companion-seven-things.md`, CG32 to CG34.

## Gone from Steam, and starting over (0.159.0, kit 1.213.0)

**Request** (the owner, 7 Dec 2026): "I deleted all of my mods from Steam for Rimworld so I could start over with the CHANGELOGs ...
But Companion seems to have no ability to detect when things are no longer there on Steam! Please rectify this." How the kit asks and
starts over, and which of Valve's results it relies on, is phobos-modkit's `docs/workshop-publishing.md`, "Gone from Steam, and
starting over". Everything below is an agent default, for the owner to revise.

**Why the page could not tell before:** it read Steam only through Valve's keyless public API, which answers "not found" for a
deleted item and for a private or friends-only one alike, so a private item that was deleted looked exactly as it had the day before.

**What the page does now:**

- **Check Steam as you** (Shift + G): the kit's `on-steam --client`, on a press and a yes whose question says Steam shows the owner
  playing the game while it asks. The host runs it only while the manifest calls `on-steam` `owner-press`. The answer names each
  item **On Steam** or **Gone from Steam**; when the Steam client cannot be asked, the kit says why in words and reads the public pages
  instead, and the page says so.
- **Check public pages**: `on-steam` without `--client`, on a press, only while the **Workshop pages** kind of going online is on;
  an item they do not show is **Not visible publicly: deleted, or private**.
- **Each card shows the last word kept** (the kit's `pending` carries it as `onSteam`), with who said it. A gone mod's step is **Gone
  from Steam: start it over**; the kit no longer counts its update as due, so Home's "versions waiting" drops it, and a batch leaves
  it out.
- **Start over** (Shift + O for the mod in view, or **Start over every gone mod**): the kit's `start-over MODS --apply`, on a press
  and a yes naming every mod and item, while the manifest calls it `writes`. **The host takes only mods its own client reading in this
  run named gone**, and forgets each once taken; the kit checks its own record again (a client reading of the last 24 hours, for the
  number the catalogue still holds). The question says a copy is kept and Released marks stay.

**The four questions:**

| Question | Answer |
| --- | --- |
| What does it let the person do? | See which items Steam no longer has, as Steam tells its owner, and start those mods over in one press so their next upload makes new items |
| What does it stop them doing? | Sending an update to an item that is gone; starting over an item Steam still has, or one only the public pages could not see; reading "not visible" as "deleted" |
| How does it change the way they work? | The cards say what Steam last said, not only what the catalogue remembers; after deleting items on Steam, one check and one Start over replace editing the catalogue and ID files by hand |
| What outside it notices? | Steam shows the owner playing the game during a client check; the repository's catalogue and ID files change on Start over (a copy kept); Home's "versions waiting" |

**Risk (agent's grade, owner to confirm): low.** Start over changes only the repository's own records, keeps a copy of each first,
acts only on the owner's own Steam client's word, and changes nothing on Steam; the next upload still needs its own yes. No setting
is added; the check that reaches the Steam client asks every time.

## Open questions for the owner

| Question | Agent lean |
| --- | --- |
| Show each cover's size on its card? The kit would first have to report it | Only if the blockers' words are not enough |
| Timeline marks for uploads? The kit would first have to write a history fact per upload | Yes, once uploads have run a few times |
| Do the page's keys suit you (Shift + W, E, Shift + U, Shift + M, B, Shift + A for Send several at once, O, Shift + G for Check Steam as you, Shift + O for Start over)? | Keep them until you change them in Settings |
| How old may the Steam client's word be for Start over? | 24 hours (agent default): long enough to check, then start over later the same day |
