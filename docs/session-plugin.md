# The lines for working together, as a Claude Code plugin: design record (31 Dec 2026)

**Status (31 Dec 2026): built, kit 1.384.0 and Companion 0.246.0**, but the winget entry. Its repository is
[dthorga-sessions](https://github.com/phobos-dthorga/dthorga-sessions). By card, 31 Dec 2026: "**Yes, design it**", then "**A small new repository, and go**": a
public repository with only the plugin in it. It is slice cc-s17 in phobos-rimworld's `config/designs/cc.json`. A trial comes first (below), and it is
built if the trial is clean. It was ([what it found](#what-the-trial-found)).

Marks: **[O]** the owner's words or choice, **[C]** read on the maker's own pages on 31 Dec 2026, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **The same hook in a person's settings and in a plugin runs twice** [C, [create a plugin](https://code.claude.com/docs/en/plugins/create)]. The two ways
  must never be on together.
- **A plugin from our own marketplace does not update by itself**, and nothing we write can turn that on [C]. So it must hold next to nothing that
  could ever need changing.
- **Anthropic's own directory refuses a plugin with hooks** unless its maker is Verified [C]. Ours is found through us, not there.
- **A plugin cannot carry a `CLAUDE.md`** that loads [C]. The words about claims need another way in.
- **Other agent programs read these plugins too**: Copilot CLI and Grok Build by their makers' own words, Codex in part [C]. Our hooks already say
  nothing to a program they do not know (cc-s21).
- **Without Git for Windows, one shape of hook can block a question when it fails** [C]. Every line sets `"onFailure": "continue"`.

## What changes for the person

Today they open Sessions, press **Copy**, and join the lines to a file that may hold hooks already. With this they run one command, which the
Companion shows with this PC's own path in it:

```text
claude plugin install dthorga-sessions --marketplace phobos-dthorga/dthorga-sessions --config python="…"
```

Claude Code keeps the plugin, lists it, switches it off and takes it out. **Neither the person nor the Companion edits the settings file**, which keeps
the owner's "**Copy only, as now**" (31 Dec 2026).

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Set their sessions up to work together with one command, and take it all out with another |
| What does it stop them doing? | Nothing. The lines to copy stay |
| How does it change the way they work? | No JSON is joined by hand, the step where people slip |
| What outside it notices? | Their agent sessions; and strangers, since a marketplace is a place to find the Companion |

**Risk: moderate** [A]. It runs at every step of every session, so a fault would be felt everywhere at once. The person sees it in Claude Code's list
and can switch it off there. It starts off: nobody has it until they run the command.

## The choices

| # | The choice | Whose |
| --- | --- | --- |
| CC60 | **One plugin with the same five parts the lines have**: questions turned back while away, answers, notes, what is held, and messages. It is made from the kit's own table (`agent_setup.PARTS`), so the two ways can never drift apart | A |
| CC61 | **It holds only the calls.** Everything they do is in the Companion, which updates itself. So the plugin changes only when an event is added, and one that never updates still does the right thing | A |
| CC62 | **The names of those calls become a promise.** `away judge`, `decisions brief`, `screen-notes brief`, `claims mine` and `messages at-step` answer an old plugin for good, and a test holds each | A |
| CC63 | **It is told where the Companion is as it is installed**, by the command the Companion shows. Where that was left out, it looks in the usual place | A |
| CC64 | **With the Companion gone it does nothing, and says nothing.** How is the trial's first question: the fast shape of hook cannot test for a file, and the shape that can starts a shell at every step | A |
| CC65 | **Never both ways at once.** The set-up panel counts the plugin as set up. Where the lines are there too, it says that each thing runs twice, and which lines to take out | A |
| CC66 | **The words about claims are said as a session starts**, as facts, by the part that says what is held. Today the person copies them into their own `CLAUDE.md` | A |
| CC69 | **The marketplace is a public repository of its own**, holding the plugin and nothing else, since Claude Code copies the whole of it to each person's PC | O |
| CC67 | **The names**: the marketplace is `dthorga`, the plugin `dthorga-sessions`, shown as **D'thorga Sessions**. A name beginning `claude-` is refused by the maker [C] | A |
| CC68 | **The plugin asks for no permission, brings no tool and no server**, and its page says in one line each what the five parts read and keep | A |

## The seven screen lines (`rules/designs.md`)

Only the set-up panel changes. **It names both ways**, One command and The lines to copy, each with a heading. Which is in use is said in words. "Copied."
stands under the button, and the panel then says to start a new session. With neither set up, the command comes first. The rest is as
[first-run-with-agents.md](first-run-with-agents.md) says.

## The trial, before anything is built

On this PC, in a settings folder of its own, so the owner's own sessions are never touched:

1. **With the Companion's path wrong**, what does the person see, in each shape of hook?
2. **What does each shape cost at every step?** A shell that starts in half a second, forty times an hour, is felt.
3. **Does the hook's input reach a program started from inside a shell?** The maker's pages do not say.
4. **What does the fast shape do where the path was never given?** Not said either.
5. Installed, switched off, updated and removed, from the terminal and from VS Code.

## What the trial found

With Claude Code 2.1.358 on Windows, 31 Dec 2026, in a settings folder of its own. **M** marks what was measured there.

| Question | Answer [M] |
| --- | --- |
| 1. A wrong path | The fast shape: one line, "Error occurred while executing hook command: ENOENT", in 1 to 15 ms, and nothing is held up. The shell's shape: "No such file or directory" |
| 2. The cost of a step | The fast shape 51 to 64 ms with a bare Python; a shell adds 30 to 45 ms. Our own calls take 130 to 300 ms each |
| 3. The hook's input, through a shell | It arrives |
| 4. No path given | The install goes through and says one option is not set. Each hook then says: Plugin option "python" isn't set, and where to set it |
| 5. In, off, on, updated, out | All clean from the terminal. VS Code's own page for plugins was not tried |

**CC64 changed** [A]: the fast shape is used, so with the Companion gone each part says one line at every step. A shell at every step would cost more
than that ever does. So the plugin's page and the Guide say to take the plugin out before the Companion.

## Slices

| Slice | What | After |
| --- | --- | --- |
| **cc-s17.1** | The trial, and what it found, in this record | |
| **cc-s17.2** | The plugin and its marketplace, made by the kit from its own table and checked by the maker's `claude plugin validate --strict` | s17.1 |
| **cc-s17.3** | The set-up panel: the command, both ways told apart, and the Guide | s17.2 |
| **cc-s17.4** | A winget entry, so the Companion itself can be installed by one command | |

**cc-s12 moves the same lines** when Codex joins. CC61 keeps that from touching the plugin, so neither waits for the other; whichever comes second
runs the other's tests.

## Thought through ahead

- **A person with our lines and the plugin**: both copies start at the same moment. A test holds that a message is still shown once, and that a
  question turned back is counted once in the night's story.
- **The marketplace's repository goes away**: installed copies should keep working from Claude Code's own copy. That is a reading, not
  something the maker says.
- **An organisation may forbid every hook but its own** [C]. The panel then says so, as it does where all hooks are off.
- **Linux**: the same plugin, with another usual place to look.
