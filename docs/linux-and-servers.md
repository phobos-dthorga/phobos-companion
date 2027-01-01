# Linux, and a Companion with no window: research and an order (31 Dec 2026)

**Status (1 Jan 2027): cc-s22 is built (0.246.0), and cc-s16, the window on Linux, as a preview (0.255.0): [linux.md](linux.md). The rest is research.** The owner's answers of the same day, by card: "**Linux next, before signing**: I would like to
explore server-oriented features that are compatible with our vision as well, when it comes to Linux, for Companion", then all four ideas offered. Slices
cc-s16 and cc-s22 to cc-s24 in phobos-rimworld's `config/designs/cc.json`; **cc-s16 and cc-s22 have the owner's go** ("Both", by card).

Marks: **[O]** the owner's words or choice, **[C]** a maker's own page or our code, read this day, **[R]** others' reports, **[A]** the agent's view.

## Read this first (gotchas)

- **The window cannot run where there is no screen** [C, [its library](https://raw.githubusercontent.com/tauri-apps/tao/dev/src/platform_impl/linux/event_loop.rs)].
  A server needs a second, small program. `companion-core` already holds no part of the window [C], so the ground is laid.
- **None of our records says which PC wrote it** [C]. Every idea but one needs that first.
- **Our folder of records must never be shared between two PCs.** A lock is broken when its process is not running on *this* PC [C,
  `file_lock.py`], so another PC's live lock looks dead, and two heavy checks could meet.
- **Whether a queue that works all night on a personal plan is "ordinary" use was not found.** Ask Anthropic before anything like it is offered to
  others. The way they document for scripts is a token from `claude setup-token` [C].
- **A box with no screen cannot tell that you are away** [C]. It needs a setting, "always away", or no question is ever turned back.
- **An agent alone all night with a right to push is the greatest risk here** [A].

## The four ideas

| Idea | What it reuses | What is new | Its size [A] | The agent's view |
| --- | --- | --- | --- | --- |
| **A. A home server that works at night** | The line, claims, landing, the night's story, held questions; the kit's own tests run on Linux already | A small program with no window, always away, a warning before a login runs out, a start with no window | Medium | **First.** Worth it for our own parts alone: others already keep agents running on a box |
| **B. One place that sees several PCs** | Sessions and the story | Each record names its PC; a joined view | Small to medium, if it only reads | **Second, reading only** |
| **C. The always-on end for Companion Squared** | Its summary, pairing and answers | The box keeps each PC's last summary, and an answer until that PC wakes | Medium | **Third, after the phone app has proved itself.** The sealed note (SQ26) already covers reading while a PC is off |
| **D. A shared server for a team** | | | | Paid work, so it is kept in the private repository |

**Where the agent disagrees with a tempting idea** [A]: B should not give out claims across PCs. Each PC has its own copy of the code, and git finds a
clash when the work meets. Only version numbers and test rows are truly shared. The line for heavy checks belongs to one PC by its nature.

**What a box cannot do**: anything that needs Windows, or a game.

## Agents on a box with no screen [C]

| Way | What the maker says |
| --- | --- |
| `claude setup-token` | "a one-year OAuth token" for "CI pipelines, scripts". It "can't establish Remote Control sessions" ([authentication](https://code.claude.com/docs/en/authentication)) |
| `claude remote-control` | Needs a full login; "outbound HTTPS requests only". It ends after about ten minutes with no network, so something must start it again ([page](https://code.claude.com/docs/en/remote-control)) |
| `claude -p --permission-prompts none` | Refuses whatever would ask, and takes the question tool away. **Our held questions would never be asked** ([page](https://code.claude.com/docs/en/headless)) |
| Codex | "The right way to authenticate automation is with an API key" ([page](https://learn.chatgpt.com/docs/auth/ci-cd-auth)) |

**The terms**: [Anthropic's consumer terms](https://www.anthropic.com/legal/consumer-terms) bar access "through automated or non-human means" except by an
API key or where they say otherwise (read once only: read it again before leaning on it). Plan limits "assume ordinary, individual usage"
([legal](https://code.claude.com/docs/en/legal-and-compliance)). **The Companion never holds anybody's login.**

## What must never be possible through a network door [A]

Each comes from a real fault of 2026 in a tool like ours: [Paseo](https://github.com/getpaseo/paseo/security/advisories/GHSA-2xhx-c69r-qj4j)
(a hostile relay took control), [the same](https://github.com/getpaseo/paseo/security/advisories/GHSA-hh36-64f5-v2qc) (an agent approved its own
permission), [OpenCode](https://github.com/advisories/GHSA-vxw4-wv6m-9hhh) and [Paperclip](https://github.com/advisories/GHSA-68qg-g8mg-6pr7) (commands run by strangers) [C].

- Run a command, or pass on free words that become an agent's orders.
- Approve a permission, or change a setting.
- Read a file, a conversation or a login.
- Publish, delete, install, or force a landing.
- Let in a new device with nobody at the machine.
- Be used by an agent on the same box: **the agents and the door need separate accounts**.

## How it would be built [A]

- **The window on Linux** (cc-s16) is as [release-for-strangers-research.md](release-for-strangers-research.md) lists it: a Python to carry, an AppImage, and the promise of
  no network proved again.
- **The small program** runs as the person's own service, which Linux can start with the machine and keep after they log out. A plain archive first,
  then a deb.
- **Several PCs**: each writes only its own log, and the others read it. Nothing is written by two. Each log is put in order by its own count, never by
  comparing two clocks, and a PC not heard from is said to be so, with when.

## The order

| Slice | What | After |
| --- | --- | --- |
| **cc-s22** | Each record names its PC | |
| **cc-s16** | The Companion on Linux, with its window | |
| **cc-s23** | A trial: the kit on one Linux box, by hand, with no door. Then the small program, always away | cc-s22 |
| **cc-s24** | Several PCs in one view, reading only | cc-s22 |
| **sq-s14** | The box as the phone's always-on end | sq-s6, cc-s23 |

**cc-s16 and cc-s22 touch different files and can run side by side.** A start with no window has no go: cc-s5's go was for a tab where the person
presses Enter.

## What nobody has tried

No Linux box. The Linux build was started in Ubuntu on a screen nobody saw (1 Jan 2027). The owner has a computer with Ubuntu or a system like it to look on (by card, the same day).
