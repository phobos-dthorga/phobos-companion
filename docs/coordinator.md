# The coordinator, built in: design record (30 Dec 2026)

**Status (30 Dec 2026): built.** The report is phobos-modkit 1.374.2 (its `docs/clashes.md`), the panel on Sessions is Companion 0.237.0, and the
warning at the edit (slice cc-s9) is kit 1.375.0. The owner's go of the same day, by card: "As far as the time allows". The slice is cc-s4 in
phobos-rimworld's `config/designs/cc.json`, so the **Designs** page shows it. **The owner has not seen the panel yet.**

It is the second part of the coordination centre (`docs/coordination-centre.md`), after [the night's story](night-story.md).

Marks: **[O]** the owner's words or choice, **[C]** read in the code, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **It rehearses, and changes nothing.** It joins unfinished work in memory by the very rules `land` joins files by later [C].
- **It warns; it stops nobody.** A landing that would clash still goes on, since the other side may never land.
- **No AI decides anything.** The same work gives the same answer, and who changes theirs is a rule.
- **It sends no session a message**, nor leaves one. A session hears of a clash from a command it runs anyway.
- **It cannot see** a change nobody has written yet, or two changes that join as text and are wrong together. The gate finds the second.
- **It must work for a stranger**: git and two worktrees are enough.

## What it is for

On 30 Dec 2026 a session watched the others by hand and told two of them when they were about to use one version number, or to change one
file. It was right each time. Without it, the second session hears of the clash only when its turn comes, after its wait and often after a check
of 10 to 20 minutes.

**The first look at the owner's own repositories** found, in 5 seconds over 23 of them: five files of one piece of work that lay half done in two
places, and two old worktrees that main had long gone past. Each was real, and nobody had noticed.

## What it compares

A **piece** is what one place holds that `main` does not:

| Piece | Whose it is comes from |
| --- | --- |
| The shared checkout's unfinished files | The claims, and the notes a hook makes at each edit. Each file may be another session's |
| Each worktree: its unfinished files, and commits of its own | The notes; else the worktree's folder is its name |
| Each landing kept and not done | The landing says so |

Every piece is joined with `main`, and every two pieces with each other. Left out: a session's own two pieces, a landing and the checkout it came
from (one work going on), the clean copies tools make, and work nobody touched for seven days.

## Choices

| # | The choice | Whose |
| --- | --- | --- |
| CC14 | **The rules are `land`'s own**, from each repository's `config/landing.json`; without one, git's join of text. So what is foreseen is what would happen | A |
| CC15 | **One number given to two things is a clash** (a version, a test row), though the text would join | A |
| CC16 | **Two sessions in one file of one checkout** is told as a kind of its own: nothing but they can tell their lines apart | A |
| CC17 | **A clash with `main` is one row for a piece**, since the checkout is brought forward once | A |
| CC18 | **Who changes theirs**: never one whose landing has its files already; of two landings the later; not one whose session is not running while the other's runs; else whoever changed the file last. Where none settles it, they agree by a message | A |
| CC19 | **Told at three moments**: as a session starts, as it looks at a landing, and as it begins one, before the wait | A |
| CC20 | A session hears only of its own, five places at most, and nothing when there is nothing. **Where nobody is known, the panel asks the person** to have a session look | A |
| CC27 | **Told at the edit too**: one sentence that names the other session and the place, once for each place, asked at most every three minutes. The edit stands (card `cc-tell-at-edit`: "Yes, a warning") | O |
| CC28 | It is asked only where another session noted the same file in the last two days, by the hook that already notes each edit. So the owner's own Claude settings did not change | A |
| CC21 | **It is a warning, never a refusal.** Other tools refuse the edit ([other-tools.md](other-tools.md)); in one small trial there, refused agents twice gave up their task | A |

## The panel on Sessions

**Where work would clash** stands above Checkouts: a sentence that says how many, then each repository with its places. Each says the file, both
sessions, what to do next, and on a press the very lines. It is read by itself, as it takes some seconds, when the page opens and on **Look
again**, and gives the time. What was not tried stands at its foot, with the reason.

The seven screen lines (`rules/designs.md`):

1. **Each part has a name**: the panel's title, each repository's name, each place's file.
2. **No meaning rests on colour**: each kind has a shape of its own, with its words beside it.
3. **Figures** are counts, with what they count.
4. **The first sentence says the whole.**
5. **One name for one thing**: "would clash" in the panel, the kit's report, what a session is told and the Guide.
6. **Keys**: the page's own; the panel adds none.
7. **With nothing to tell** it says that every piece joins, and how many it tried.

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | See trouble between two sessions before it costs a wait, and which of them will mend it |
| What does it stop them doing? | Watching the sessions, and telling each about the others, by hand |
| How does it change the way they work? | More sessions can work in one repository at once |
| What outside it notices? | The sessions: they are told by `land` and as they start |

**Risk: low.** It writes nothing and holds nothing up. The worst it can do is warn of a clash that never comes, as when one side is thrown away.

## For a stranger

| They have no | Then |
| --- | --- |
| Games list | It looks in every repository a session at work stands in |
| `config/landing.json` | Files are joined as text. One number for two things is then seen only where the lines meet |
| Claims or edit notes | Sessions are told apart by their worktrees' folders; in one shared checkout nobody can say whose a file is |
| A main branch on a remote | It says that nothing is on its way there, and looks no further |

## Held against the other designs

- **Checkouts** says whose each unfinished file is; this says which of them would not join. A file with two sessions' work is in both.
- **The line** orders the turns; this never changes the order.
- **The night's story** tells what happened. It could mark a clash that was foreseen, but nothing keeps those yet.
- **Speak to a session** is built since 0.244.0 ([starting-and-speaking.md](starting-and-speaking.md)): "agree by a message" can mean the kit's `messages send`.

## Left open

- **At the edit, a file nobody noted is not asked about**: one another session wrote with a script, say. It hears of that one as it lands.
- **The same name for the work of one session in two places**, where it wrote by scripts and nothing says whose the files are.
- **Two changes that join and are wrong together.** Only checking them together would show it, which costs the PC a whole run.
