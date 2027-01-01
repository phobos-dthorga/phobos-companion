# Meeting the Companion's new goals: where each stands, and what would meet it

**Status (31 Dec 2026): a record of research. Nothing here is built. Nine slices have the owner's go** (the answers below). The owner asked for it on 31 Dec 2026:
"Companion has recently had a huge overhaul of its goals and I wish to do a research and record purview of how we can now meet those." By
card they chose all four parts, "a gap record, slices and cards", and deep reading with a second check. The goals are in
[coordination-centre.md](coordination-centre.md); the slices are list `cc` in phobos-rimworld's `config/designs/cc.json`.

Marks: **[O]** the owner's words or choice, **[C]** read in code or a maker's own pages, **[A]** the agent's view, for the owner to revise.

## Read this first (gotchas)

- **Free signing and paid extras may not fit together.** SignPath, the owner's choice of 23 Nov 2026, forbids a maker's own proprietary part
  [C]. **Ask SignPath before the money shape is fixed.**
- **An unsigned installer never earns Windows' trust**: "Unsigned files must build reputation anew with every update" [C]. Signing is now
  the first thing between the Companion and a stranger.
- **"Start a session" is half built already**: the Chat page starts five agent programs, and Designs has the queue [C].
- **Speaking to a session should be a pointer, never free words**: nobody signs a message, and in Codex one arrives as the person's own [C].
- **Our own hooks may already run inside other agent programs**, which read Claude Code's hook files [C]. Nobody has looked.
- **Each finding carries the day it was read.** This field changes weekly: **look again before 31 Jan 2027**, and before any public claim.

## The owner's answers (31 Dec 2026, by card, the same day)

| Question | Answer [O] | Slice |
| --- | --- | --- |
| When do the first words say agent sessions first? | **Now** | cc-s14 |
| The game pages, for a person with no game? | **Fold Play into one line** | cc-s20 |
| Reword the rule "It is a viewer for every game"? | **Reword it, sessions first**; the words are shown to the owner first | none |
| Which way to a signed installer? | **Ask SignPath, and prepare Certum** | cc-s15 |
| Where may people give? | "GitHub Sponsors and I believe Patreon might be a good fit unless you disagree." The agent half agreed: Patreon keeps 10% and its members expect posts. Recorded as **both**, each link shown only once the owner has signed up | cc-s18 |
| Where is Codex's trial run? | **In VS Code, the Codex extension** | cc-s7 |
| A go for starting sessions? | "**Go**: open in VS Code, I press Enter". A start with no window has no go | cc-s5 |
| A go for speaking to a session? | "**Go**: a pointer, read at its next step" | cc-s6 |

Of the order below: "I want to get a few parts of it done as rapidly as achievable", which also sets cc-s21 and cc-s12 going. **Later the same day, the other five cards**:

| Question | Answer [O] | Slice |
| --- | --- | --- |
| Write the lines into a person's settings? | **Copy only, as now** | none |
| The third agent program? | **GitHub Copilot CLI**, after Codex | cc-s11 |
| The next system? | **Linux next, before signing**, with server features explored: [linux-and-servers.md](linux-and-servers.md) | cc-s16, cc-s22 |
| A plugin from a marketplace of our own? | **Yes, design it**: [session-plugin.md](session-plugin.md) | cc-s17 |
| The first paid extra? | **What is built stays free**; paid work is private | cc-s19 |

Where a section below names an answered card, the answer above stands.

## The goals, in one table

| Goal [O] | Stands at | The nearest step [A] |
| --- | --- | --- |
| A centre for agent sessions | Six parts built and waiting to be seen; two with no design | See what is built; then start in VS Code by a link |
| For others from the start | The first run is mended; unsigned, Windows only, words of games | Sign it; change the first words |
| More programs and editors, by plugins | Codex researched; three places in the code hold Claude Code alone | Codex's trial; open those three places |
| Games as one area | Built, but for one card | The card `cc-game-pages` |
| Free core, paid extras, gifts welcome | Nothing | A Sponsor link; one question to SignPath |

## A centre for agent sessions

**Built** [C]: the line, claims, landing, away, Sessions, the night's story, clashes (lists `sc` and `cc`). Rows 66 to 74 and 80 to 83 of the
[test list](test-list.md) carry no verdict yet.

**Missing**: starting and queueing sessions (cc-s5) and speaking to one (cc-s6). **Neither is built without the owner's new go** [O, 30 Dec].

**What the research found** ([starting-and-speaking-research.md](starting-and-speaking-research.md)):

- **Starting is documented for both programs** [C]. The safest way is Claude Code's own link into VS Code: the tab opens with the words filled
  in, and the person presses Enter. A start with no window (`claude --bg`) is a research preview, and refuses a folder nobody trusted.
- **A session started by `claude -p` is hidden from the person's usual list** [C], so a page that starts them must show them.
- **The makers' terms** [C]: Anthropic forbids a third party to "offer Claude.ai login" or handle its tokens, and does not prevent a person
  "signing in to the unmodified Claude Code binary with their own Claude subscription". The Companion starts the person's own program and
  never sees a login. No page names a program like ours, or says what "ordinary" use is for many sessions started by one.
- **Speaking**: Claude Code marks a message as from another session, and it "can't approve anything" [C]; but no documented route lets a
  program of ours send one. **A hook's added text is the route we use already**, for notes, answers and clashes.

**Options, my lean first** [A]:

1. **Grow from what exists**: a queued handoff opens in VS Code by the link (sketch `cc-s5`, card `cc-start-route`); a message is a pointer a
   hook hands over at the session's next step (sketch `cc-s6`, card `cc-speak-shape`).
2. Start with no window, by `claude --bg`: only after a trial here, and a yes naming the folder, the mode and the words.
3. Wait for the makers: Anthropic's own list of sessions already starts, shows and answers them.

## For others from the start

**Built** [C]: the first run with no game (cc-s10), the carried Python and kit, updates, plugins anyone may add, a privacy page that names
what the night's story reads.

**What the research found** ([release-for-strangers-research.md](release-for-strangers-research.md)):

- **Signing** matters far more than the audit of 20 Nov knew (gotchas above). The Microsoft Store is no way round it: [signing.md](signing.md)
  says "Free" and "No warning", true only of a kind of package Tauri does not build [C]. Certum sells an open-source certificate for €49 [C].
- **Words**: "One desktop program for every game you mod" stands in the README, the installer's description and two package files [C].
- **Linux**: the kit's coordination parts and much of the host have Linux branches already. The large work is a Python to carry, the build
  itself, and proving again that the window has no network [C].
- **Being found**: winget is open to us now. **A Claude Code plugin marketplace of our own could carry our hooks** [C], which a person copies
  by hand today. That would answer the card `cc-write-settings` a third way: the person installs them with Claude Code's own command.

**Options, my lean first** [A]: ask SignPath, and sign (sketch `cc-s15`, card `cc-signing-route`); the first words (`cc-s14`, card
`cc-first-words`); winget and a marketplace (`cc-s17`, card `cc-marketplace`); then Linux (`cc-s16`, card `cc-next-system`).

## More programs and editors, by plugins

**Built** [C]: a session's ID is a row of data for Claude Code and Codex; editors are rows; Chat's agents are rows.

**What the research found** ([programs-and-editors-research.md](programs-and-editors-research.md), [codex-research.md](codex-research.md)):

- **Nearly every program now has hooks like Claude Code's** [C]. After Codex the cheapest are Copilot CLI, Grok Build's window, and Junie.
- **Three places hold Claude Code alone** [C]: the set-up lines (`agent_setup.py`), the answer that turns a question back (`away.py`), and
  the reader of a program's records (`session_records.py`). Opening them is the real work of any second program.
- **A trap**: in Junie a permission hook that says nothing approves. Ours says nothing while the person is present.
- **A plugin cannot bring a program or an editor today**, and one that could would run inside the person's sessions, outside every lock a
  plugin's tools are held by. The rule that fits is the one for a game's own tools: signed by a trusted key itself [C].

**Options, my lean first** [A]: Codex's trial (card `cc-codex-trial`, waiting); the three places opened as data (`cc-s12`); our hooks made to
say nothing to a program they do not know (`cc-s21`); then a third program (`cc-s11`, card `cc-third-program`); a program or editor brought
by a signed plugin last (`cc-s13`).

## Games as one area

**Built** [C]: page groups, RimWorld's tools as a plugin, a game's tools apart from the installer, game pages that say there is no game yet.
**Missing**: what the page list does with them for a person with no game (`cc-s20`, card `cc-game-pages`, waiting).

**My view stands** [A], and the owner welcomed it: the games stay the proving ground. Every part of the centre came from a real fault under
real load, and the research found no rival with a workload of its own to test against.

## Free core, paid extras, gifts welcome

**What the research found** ([money-research.md](money-research.md)):

- **Giving and selling need two services** [C]. GitHub Sponsors keeps nothing of a person's gift. Polar sells an extra with a licence key and
  no server of ours, and refuses gifts. Lemon Squeezy is closing.
- **Nobody read charges one person for the program on their own computer** [C]. What is sold: sync, the cloud, a phone, teams, the night.
  The night is ours already, and free.
- **What can fairly be sold is what costs us to keep running** [A]: the story sent somewhere, work for teams. A note to a phone need not cost us
  a server, as was thought ([companion-squared.md](companion-squared.md)).

**Options, my lean first** [A]: a Sponsor link in About and the README (`cc-s18`, card `cc-giving`); no extra chosen until SignPath has
answered (`cc-s19`, card `cc-extra-first`).

## The rivals, looked at again

[other-tools.md](other-tools.md) has the day's changes. **The safe public sentence still holds, narrowly** [C]: Kith and Agent Mail each
cover three of our five parts, and neither Anthropic nor OpenAI documents claims, a line for heavy runs or an ordered landing between
separate sessions. Claude Code did gain messages between sessions on one computer.

## A proposed order [A]

1. **The owner sees what is built**: rows 66 to 74 and 80 to 83.
2. **Codex's trial**, the three places opened, and our hooks quiet toward strangers (`cc-s7`, `cc-s12`, `cc-s21`).
3. **Linux** (`cc-s16`, built as a preview in 0.255.0), before signing by the owner's word; the question to SignPath can be asked meanwhile, then a signed installer (`cc-s15`).
4. **The first words, winget and a marketplace** (`cc-s14`, `cc-s17`), and a Sponsor link (`cc-s18`).
5. **Start in VS Code by the link; speak by a pointer** (`cc-s5`, `cc-s6`), each on a new go.
6. A third program, Copilot CLI (`cc-s11`), then plugins that bring one, and a paid extra (`cc-s13`, `cc-s19`).

Steps 2 to 4 touch different files and could run side by side. Each waits for the owner's word.

## Held against the other designs

- **cc-s5 and cc-s6**: unchanged, still sketches with no go. This record adds research beside them.
- **cc-s15 is [later.md](later.md)'s O6** and **cc-s16 is the release audit's C2**: the same work, now on the design list. Neither is new.
- **"It is a viewer for every game"** [O, 19 Nov 2026] still opens `AGENTS.md`'s rules, and "may not work with AI agents" [O, 20 Nov]
  describes the stranger. The direction of 30 Dec puts agent sessions first. A rule is the owner's to reword: card `cc-rule-first-words`.
- **"Copy only, as now"** (CC29) stands; a marketplace would be a third way, and is a card.
- **SignPath** [O, 23 Nov 2026] stands; the card asks only what comes first.
- **`sp-s9`** (reopen where you were): a queue of sessions to start must outlive a power cut the same way. Its list is unchanged.

## Thought through ahead

- **A maker builds its own.** Anthropic's list of sessions starts, shows and answers them already. What stays ours is the joining: claims,
  the line, landing beside unfinished work, questions turned back, the night.
- **A power cut**: a queue and a message are records on disk, each written whole, or they are lost with the window.
- **Secrets**: nothing here opens a login, a token or a conversation. A plugin's reader of records would, which is why it must be signed.
- **Speed**: starting a session is a long run, never a reading; it takes no turn in the queue.
- **Other systems**: every new slice says what Linux needs, since that person is now among the first.

## What nobody has tried

No agent program but Claude Code was run. No second computer, no Linux build, no account with any service. Every finding is a page read.
