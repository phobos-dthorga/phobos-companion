# The Companion as a coordination centre: the owner's direction (30 Dec 2026)

**Status (31 Dec 2026):** the direction, recorded on the owner's word the evening the Sessions page was first seen. **Built since**: [the night's
story](night-story.md), [the coordinator](coordinator.md), and [a first run for a stranger](first-run-with-agents.md). **Starting a session from
the queue, and leaving one a message**, are built since 0.244.0 ([record](starting-and-speaking.md), [research](starting-and-speaking-research.md)). Codex is
[researched](codex-research.md), not designed. **Where every goal here stands, and what would meet it, is [meeting-the-goals.md](meeting-the-goals.md).**
**Seeing it from away, on a phone**, is a design of its own from 31 Dec 2026: [companion-squared.md](companion-squared.md).
**What to do next, how sessions are related, and what an AI may suggest**, is built in its first part, the page What next (0.250.0): [what-next.md](what-next.md).
**A handoff that keeps the work of a session grown long** is a plan of 2 Jan 2027: [handoffs-that-keep-the-work.md](handoffs-that-keep-the-work.md).

Marks: **[O]** the owner's words or choice, **[A]** the agent's view or sketch, for the owner to revise.

## Read this first (gotchas)

- **The Companion takes a new identity: a centre that coordinates agent sessions**, across agent programs and editors. Games stay, and
  are no longer what it is first about [O].
- **It is built for other people from the start** [O], so every new coordination page must work for a stranger from its first version:
  no repository of ours, no game, perhaps one agent program.
- **Its rules stay fixed rules.** A line, a claim and a landing are worked out the same way every time; no AI decides who goes next.
  An AI may suggest, on a press, and code checks what it says ([what-next.md](what-next.md)).
- **Most of the work is still the kit's** (phobos-modkit), as [session-coordination.md](session-coordination.md) says: sessions run the kit,
  and the Companion shows it.

## The owner's words

After first seeing the Sessions page ("I audibly gasped at seeing this!"):

> You've given me the idea just now to create an entire coordination centre with this just being one, if not a few of the many beautiful
> pages to come, where Companion will orchestrate its efforts via plugins and the like to a multitude of IDEs and others not supported by
> default, plugins willing, and this will be one of the more centralized focuses of Companion itself. The fact that it does games and right
> now, Rimworld, to such a high degree of focus, will be pushed far into the background as things progress and from now on, Companion is
> going to take on an entirely new identity of its own.

## The owner's answers (30 Dec 2026, by card)

| Question | Answer |
| --- | --- |
| Who is it built for first? | "**Others from the start** and hear me out, depending on where everything heads towards, there's a very slim chance in the future that I might be able to commercialize things if I play my cards right?" |
| Where do the game pages go? | "**Stay as one area** or at the very least, become **plugins with a high degree of autonomy** to them." |
| What does it reach first, beyond Claude Code in VS Code? | **One more agent program** |
| Which agent program second? | **Codex** |
| Which coordination pages next? | All four offered: **the night's story**, **the coordinator, built in**, **start and queue sessions**, **speak to a session** |
| Which is designed first? | **The night's story** |
| If it ever earns money, which shape? | "**Free core, paid extras**, but donations are ALWAYS welcome." |
| Does it keep its name? | **Keep D'thorga Companion** |

## What exists already

All of it is free of any game, and came from [session-coordination.md](session-coordination.md) (list `sc`, built 30 Dec 2026).

| Part | What it does | Where |
| --- | --- | --- |
| The line | One heavy run at a time on the PC, in a fair order, and a run that always lets go | kit `claims run` |
| Claims | Who holds a version, a row or a file, and whether that session still runs | kit `claims` |
| Landing | Finished work checked, committed and pushed in one command, beside others' unfinished files | kit `land` |
| Away | A question turned back to Decisions and a permission answered no, never yes, while nobody is at the PC | kit `away` |
| The report | Every session, what it does and holds, and who goes next | kit `sessions show` |
| Agent programs as data | A row for each program: Claude Code, and the start of Codex | kit `agent-programs.json` |
| Editors as data | Where the person's editor is, for VS Code and Visual Studio | `config/editors.json` |
| The rehearsal | Where two sessions' unfinished work would clash, and who changes theirs | kit `clashes` |
| The story | What every session did while the person was away | kit `story` |
| The set-up | The lines an agent program needs for all of it, with this PC's own paths | kit `sessions setup` |
| The pages | Sessions (the dragon), The night's story, Home's line, Decisions, Designs with its saved handoffs | this program |

## The four pages [O chose them; the sketches are A]

| Page | What it would show | What it needs first |
| --- | --- | --- |
| **The night's story** (first) | A morning page: what each session did, landed, failed and had turned back while the person slept, in order | Little: runs, landings and what was turned back are kept already. How long each is kept (a week now) |
| **The coordinator, built in** | That two sessions' files would clash before they land, said to both, by fixed rules | A rehearsal of each landing against the others'; `config/landing.json` already says how files join |
| **Start and queue sessions** | Saved handoffs, which can run side by side, started by a press | Each agent program must allow being started so; a confirmation step, since it starts work |
| **Speak to a session** | Messages between sessions, and a box to send one a note | What each agent program lets through; a session may refuse or hold a message |

On 30 Dec 2026 a session named "Active sessions coordination" did the second page's work by hand, and was right each time. That is the
proof it is worth building, and the list of what it must see.

## The agent's view [A]

- **The games should stay the proving ground**, even as the identity changes. Every part built on 30 Dec came from a real fault under real
  load: four sessions blocked by one unfinished changelog, a session that jumped the line by queueing twice, run records the sample data
  never had. A centre with no demanding work of its own drifts into a framework nobody tests.
- **"Many IDEs" is two things.** An editor only has to say where the person is. An agent program must be told apart, and must have hooks
  before a question can be turned back. A program without hooks still gets the line, the claims and landing; the page says "cannot tell".
- **A second agent program is the honest test** that the rules are generic, as with a shared library's second user. Codex is half begun.
- **What may be its own**: other tools for many agents, as far as the agent remembers, keep each agent in a separate copy of the code. This
  one coordinates many in one checkout, on one PC, with the person asleep. Looked at on 30 Dec 2026: [other-tools.md](other-tools.md).
- **The risk is the ground it stands on**: one agent program's hooks, whose maker may build coordination of its own. A second program is
  the cover.
- **Each coordination page could have its own living drawing**, as Sessions has the dragon.

## Toward others, and money

- **The licence suits a free core** ([LICENSE](../LICENSE)): MIT, with the names kept. To settle before any paid extra: the licence of
  that extra, and what a contributor's work may be used for ([licences](../external/phobos-modkit/rules/licences.md)).
- **What stands between the Companion and a stranger** is listed in [release-audit.md](release-audit.md). For this direction the first run is
  mended; words that assume a game are still in the README and the installer.
- **What is free and what is an extra is not chosen.** The owner's first idea: everything one person needs stays free; donations always
  welcome.

## What a next step would be

1. **Codex as the second agent program** (slice cc-s7): its trial waits for the owner to run it. Then Copilot CLI.
2. **With the owner's go of 31 Dec 2026**: [the plugin](session-plugin.md), and [Linux and records that name their PC](linux-and-servers.md).

**Start and queue sessions** (cc-s5) and **speak to a session** (cc-s6) are built since 0.244.0: [the record](starting-and-speaking.md).

Each waits for the owner's word. The open choices are cards in `config/decisions.json`. **A fuller order, with signing, the first words,
Linux and giving in it, is in [meeting-the-goals.md](meeting-the-goals.md)** (31 Dec 2026).
