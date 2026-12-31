# What a day of landings showed: measurements, and five slices (31 Dec 2026)

**Status (31 Dec 2026): measured; sc-s11, sc-s13 and sc-s14 are built in kit 1.384.0, and sc-s12 in Companion 0.246.0.** sc-s15 is a sketch. The owner asked on 31 Dec 2026: "Is there any further findings
you can add to the research notes and thusly, the design guides?" It adds to [session-coordination.md](session-coordination.md) and
[coordinator.md](coordinator.md). The slices are sc-s11 to sc-s15 in phobos-rimworld's `config/designs/sc.json`, so the **Designs** page shows them.

Marks: **[M]** measured from the PC's own records, **[S]** seen by a session that watched the others, **[A]** the agent's view, for the owner to revise.

## Read this first (gotchas)

- **One landing in three fails its check** [M]. Half of those failures are small text checks that need seconds, run only after the wait.
- **A Companion landing of documents alone costs about 16 minutes** [M]: every slow step runs, though no document can change its answer.
- **`--after` means "I cannot go before this".** Used as a courtesy, it holds a session behind work that fails.
- **These are one busy day's figures**, from one PC with up to 11 sessions. Measure again before leaning on them elsewhere.

## Where the figures come from

`claims-runs.jsonl`, which the kit keeps for eight days: 188 runs from 4:06 pm on 30 Dec to 12:30 pm on 31 Dec 2026. Of these, 109 were landings,
by `land` or by the scripts before it. Why each one failed was read from the gate's own report in the session that ran it.

| What [M] | Figure |
| --- | --- |
| Time the PC was busy | 689 of 1,225 minutes |
| Landings that failed | 35 of 109, taking 172 of 622 minutes |
| With `land` alone | 26 of 84 |
| By repository | phobos-rimworld 23 of 50, phobos-companion 8 of 23, phobos-modkit 4 of 36 |
| A landing that passes, middle one | phobos-modkit 3.3 minutes, phobos-rimworld 4.6, phobos-companion 15.3 |
| From a failure to that session's next pass there, middle one | 16 minutes |

## Why landings fail

| What failed first [M] | Times | Minutes of the PC |
| --- | --- | --- |
| **Small text checks**: doc status 7, doc budget 3, and one or two each of the design lists, doc index, words, picture edges, research tree, format | 17 | 56 |
| Python tests | 9 | 38 |
| The window audit | 4 | 60 |
| The joining itself, or writing tables again | 3 | 1 |
| Web tests | 1 | 1 |
| Ended with no answer | 1 | 15 |

- **"Doc status" alone failed seven landings.** Each one read afterwards was a record whose status had too many words (99 to 129, where 90 is the
  most) or no status line. The check takes 0.3 seconds.
- **Nine of those small checks, run together on phobos-rimworld, took 6 seconds.** Writing the tables again (53) and the reference summaries (25) are slower.
- **An early failure hides later ones**: a failed stage skips those after it, 23 steps in one case. So some landings failed twice or more in a row.
- **Two of the four window audits failed for no fault of the work.** One landing failed after 17 minutes, and passed with the same files on
  the same base. Another found its port, 4173, in use by something else, and heard of it after 13 minutes.

## Documents that pay for a window

Four Companion landings held nothing but documents, decisions and word budgets. They took six runs and **97 minutes**, a seventh of all the time the
PC was busy [M]. The gate can skip a slow step whose files have not changed since it last passed (`inputs`), and phobos-rimworld uses it. **No step
of the Companion's gate names its files.** A search found no page, test or build that reads `docs/`; the program does read `CHANGELOG.md` [M].

## What watching by hand still caught

A session ordered the others by hand in five rounds on 30 Dec, and another did on 31 Dec. The clash report has taken over most of that work.
What it does not see yet:

| Seen [S] | How often | What happened |
| --- | --- | --- |
| **A landing was about to pin a kit version while a newer one stood ahead of it in the line** | Three times | Told by a message, each moved its pin. `land` keeps the newer of two pins, so nothing breaks; the cost is another landing to move it again |
| **A courtesy written as a need** | Once, on 31 Dec | A 15-minute Companion landing let short ones pass by `--after` Framework 0.1040.0. That failed twice, and three landings waited behind it, one directly and two behind that one, until 12:34 pm. The PC was not idle meanwhile, but somebody had to watch and write three messages |
| **Two landings that each raised one page's word budget** | Once, on 31 Dec | The join stopped, and three sessions wrote to each other about that one number |
| **A session's second piece, made on its own first piece before that landed** | Once | It clashed with itself in about 30 files, until the landed commit was taken as the common base |

**And what the watcher got wrong**: once it told two sessions of a clash that was really with a third's next piece, since a worktree can already
hold the work after the one being landed. A report that names a clash should say which piece it looked at.

**Messages that worked** [S] gave the fact, the commit or file, one suggested step, and "say no if it does not suit you". Every session that
answered took them up or gave a reason. A round that finds nothing to mend is a good answer, and needs no message.

## The slices

All [A]. Ordered by what they would have saved that day.

| Slice | The choice | What it would have saved |
| --- | --- | --- |
| **sc-s11** | SC67: **the quick checks run before the wait.** `land start` joins the files with `main` in the clean copy and runs the steps a gate marks `quick`, before it joins the line. A failure stops it there, in seconds. The whole gate still runs in its turn, unchanged | Up to 15 failed runs and about 47 minutes, and each session's wait. The other two of the 17 are the slower summaries, and a format check nobody timed |
| **sc-s12** | SC68: **the Companion's slow steps name what they read**, so documents alone run only the text checks. The list must hold everything a step reads, `CHANGELOG.md` among it; `--fresh` and GitHub still run all. SC69: a step that needs a port asks for it first, before the long steps | Most of 97 minutes |
| **sc-s13** | SC70: **a wait that is only a courtesy**, `--let-pass X`: X goes first while it can. Once X fails, leaves or is not running, the wait is over by itself. `--after` stays what it is | The watching, and up to an hour where nobody watches |
| **sc-s14** | SC71: **two raises of one word budget add up**, as a rule of `config/landing.json`: 7,000 raised to 7,150 and to 7,325 becomes 7,475. SC72: `land look` and `land start` say when a newer version of what a landing pins stands in the line. Told, never refused | A stopped landing, about four messages, and a landing for each late pin |
| **sc-s15** | SC73: **a second piece may be landed on the first.** `land start --on LANDING` takes the first one's commit as its base once that is on `main` | A clash of a session with itself |

**Lean** [A]: sc-s12 first, since it is one file and saves the most for the least; then sc-s11. The other three are small, and can wait for the next time
somebody works in those files.

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have more sessions finish in the same hours |
| What does it stop them doing? | Waiting a whole turn to hear that a status has nine words too many |
| How does it change the way they work? | Records can be landed as they are written, with no reason to save them up |
| What outside it notices? | The sessions, the line, and the dragon on Sessions, with fewer dark gaps in its body |

**Risk.** sc-s11, s13, s14 and s15: low, since the whole gate still decides. **sc-s12: moderate**: a file left out of a list would let a fault through on this
PC. Against it, GitHub's own check remembers no runs, and so runs everything.

## Held against the other designs

- **SC3**, "the longest wait first" [O], stands: sc-s13 is a session giving way by its own choice, never a short check put first.
- **SC20 to SC38**: a quick check outside the line is not a second heavy run. Only steps of under about ten seconds may be marked.
- **SC60 to SC66**: a check that needs another's work still says whose, now sooner.
- **CC21**, "a warning, never a refusal" [A]: kept by SC72.
- **For a stranger**: a gate that marks no step `quick` works as it does today.

## How sc-s12 was built

- **The type check, the Rust lints and tests, the window audit and the finished program name their files** in `config/gate.json`.
  `scripts/gate-inputs.test.ts` holds each list to the paths written in the code, so one left out fails the web tests, which always run.
- **The web build always runs**: the audit reads what it makes, and that folder is not one git keeps.
- **The changelog runs the Rust tests again** and nothing else that is slow. It is carried in the program, but no word of it can stop a build.
- **The audit's two ports are asked for in the first stage** (SC69), not among the quick steps: there, another landing's audit may hold them rightly.

## Left open

- Why the Python tests failed nine times. Each has its own cause, and nobody read them together.
- Whether the window audit's own faults are one or several: only its unfinished runs would show it.
- **Each checkout remembers its own passed steps** (read in the kit's `gate/inputs.py`), so the clean copy, which lasts, and the owner's checkout each run
  a slow step once before they can skip it.
