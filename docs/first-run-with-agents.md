# A first run with agent sessions and no game: design record (31 Dec 2026)

**Status (31 Dec 2026): built.** The reports are phobos-modkit 1.376.0 to 1.377.1, the window is Companion 0.240.0. It is slice cc-s10 in phobos-rimworld's
`config/designs/cc.json`. The owner's word for it is their answer by card of 30 Dec 2026: "Others from the start", and that the stranger's first run is
mended as each page needs it. **The owner has not seen it yet.**

Marks: **[O]** the owner's words or choice, **[C]** seen in a trial or the code, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **The person this is for** has Claude Code and git. They have no game, no repository of ours, no Node.js, perhaps no remote, and have never read our rules.
- **On the owner's PC little changes**: everything here is set up already, so the new panel is not drawn.
- **The Companion never writes in Claude Code's settings** [O, by card, 31 Dec 2026: "Copy only, as now"]. It shows lines to copy. A second way, where
  nobody edits that file, is designed: [session-plugin.md](session-plugin.md).
- **Python ends with 2 when a file is gone, and Claude Code takes 2 as "blocked"** [C]. The lines end with 1 for every fault, so a removed
  Companion can never stop a person's questions.
- **Not tried on a second computer** [C]: the trial was an empty home folder on this PC.

## What the trial found

The kit was run as such a person would have it, on 30 Dec 2026, and the pages were read with the same answers.

| Where | What happened | Now |
| --- | --- | --- |
| First steps | It asked for a folder of mod projects, and offered nothing else | Three parts, each for one kind of person |
| Sessions, The night's story | Hidden, since no repository on the list showed sessions at work | Shown where Claude Code has worked on this PC |
| Sessions | It began with "Nobody has the PC" and a sleeping dragon | It begins with the sessions; the line is one folded sentence |
| Checkouts, Decisions | An error, or nothing, with no list | They look where sessions work |
| Away | Nothing was turned back, and nothing said so | It says so, with the lines one press away |
| Decisions | An answer reached no session, and nothing said so | It says so, and has the answer in words to copy |
| A page about a game | An error | It says there is none yet, and where to add one |

**A second reading, of the whole as built, found what the first had made worse** [C]: a session that was set up heard that a question was answered, never
how, since it was told a command this person does not have. Whatever a session is told as it starts now holds the answer itself, and every command whole.
The same reading added the screen notes to the set-up, and the words for `CLAUDE.md`.

## The seven screen lines (`rules/designs.md`)

| Line | How it is met |
| --- | --- |
| Each part has a name | Each panel has a heading; the folded ones say in their one line what is inside |
| No meaning by colour alone | A tick or a dash, and the words Set up or Not set up |
| A figure says its unit | Counts are in sentences |
| A step shows its answer | "Copied." under the button; a folder added is named, a refusal gives its reason |
| One thing, one name | "Let your sessions work together" on the page, in the Guide and from Home |
| Keys are shown | Every control is a button or a fold; the page's own keys are in the Guide |
| An empty screen says what next | Decisions says how a question comes there, Sessions when a session shows, a game's page where to add one |

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Use the pages for sessions on the first day, and set up what makes them work together |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | Answers and times away reach their sessions by themselves, once set up |
| What outside it notices? | Their agent sessions, once the lines are in the settings |

**Risk: low.** It writes one thing: a folder the person picks is added to their list, with the list as it was kept beside it.

## Choices for the owner to revise [A]

| ID | Choice | Why |
| --- | --- | --- |
| CC29 | The lines are copied, never written by the Companion | A person's own settings file; a fault there would stop every session. **The owner's choice** since 31 Dec 2026 |
| CC30 | "Copy for a session" comes first, and asks it to keep a copy of the file and everything in it | Joining JSON by hand is where people slip |
| CC31 | The plugin **Agent sessions** comes on where Claude Code's folder of records holds anything | It asks only whether there is anything, and opens nothing |
| CC32 | A project's folder becomes an entry of its own on the list, with no Steam game | The list already allows one; no new kind of thing |
| CC33 | A game's pages stay in the page list with no game, behind one button, **Games**, since 0.253.0 (one line, Play, from 0.243.0) | The owner's cards of 31 Dec 2026: "Fold Play into one line", and Home "Alone at the top" |
| CC34 | The one session that stands in a folder is named as a guess, and said to be no more | A name to ask is worth more than "nobody known" |
| CC35 | Claims and the line are asked for in words for the person's own `CLAUDE.md`, copied by a button | No hook can make a session take a claim. The words hold this PC's paths, so no repository others read should have them |
| CC36 | The warning as a session edits a file is not in the set-up | It needs Node.js. The kit's `claude-hooks/README.md` has it |

## What a second agent program needs

Everything here that names Claude Code is one row or one function: `signs.programs` in `config/plugins.json`, and the kit's `agent_setup.py`. Codex keeps
its hooks in its own file, and asks its person to trust each one: [codex-research.md](codex-research.md).

## Left out

- **A stranger's trial on Linux or macOS.** The kit's part is written for both and its tests run on both; the window is built for Windows, and for Linux as a preview since 0.255.0.
- **Words that assumed a game**, in the README and the installer, until 0.243.0 (the owner's card: "Now").
