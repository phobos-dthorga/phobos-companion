# Handoffs that keep the work: safe files, known slices, one command: design record (2 Jan 2027)

**Status (2 Jan 2027): a plan. Nothing is built and no slice has a go.** The owner asked for it on 1 Jan 2027, after a session that had grown long saved a
handoff at their word and then wrote six notes on what could be better. The questions wait on Decisions, since the owner was away. Slices cc-s32 to
cc-s36 in phobos-rimworld's `config/designs/cc.json`.

Marks: **[O]** the owner's words or choice, **[C]** read in code, **[M]** measured on the owner's PC on 2 Jan 2027, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **The notes on who edited a file see almost nothing.** In 24 hours sessions ran 3,668 shell commands and used an edit tool 17 times [M]. Only the edit
  tools leave a note. None of the 45 unfinished files in three repositories had one from its last change.
- **A handoff never lets a file go unowned.** It waits for that handoff, then belongs to the session that took it.
- **A guess is called a guess**, and no landing is refused or let through by one.
- **Saving never changes the checkout.** It copies.
- **What stays as it is** [O]: a message approves nothing, a hook never holds work up, and all of it is plain code that never asks an AI.

## What was found

| The note | What is behind it |
| --- | --- |
| 1. Files left belong to nobody | As above. A claim names a version or a record more often than the code |
| 2. A handoff in own words names no slice | **It happens tonight**: wi-s5 stands as ready to build, and waits in the queue in a handoff of its own [M] |
| 3. The suggestion came too late | That session's landing ended at 5:42 pm, its memory shortened six times by then. The owner's message came at 5:46. A word at the landing would have been in time [M] |
| 4. Saving by hand | Eleven folders lie in the handoffs folder, each in its own form; the two largest are 16 MB and 8.5 MB [M] |
| 5. Nothing joins a message to its handoff | Both are records of the kit's. Neither names the other [C] |
| 6. The line was shown twice | **No fault.** It was shown at 5:47:18, the session's memory was shortened before it read the message, and at 5:48:33 it was told again, as designed [M]. Its length is real: about 270 letters of command |

## A handoff owns the files it leaves (cc-s32.1)

| # | The choice | Whose |
| --- | --- | --- |
| CC135 | **A handoff keeps a list of its files**: each path, and a sum of the file as it was left | O, A |
| CC136 | **`claims files` says "waiting for handoff X"** while nobody took it. Afterwards they are the taker's, as if claimed | O |
| CC137 | **Landing, clashes and the Sessions page ask the same one place**, so another session that lands such a file is refused with the handoff's name | A |
| CC138 | **The handing over ends the old session's hold**: its earlier notes on those files count no more. Else each would read as two sessions' | A |
| CC139 | **It ends by itself, file by file**: once a file is committed, or is as the last commit has it. Marked not needed, the files read "left by handoff X, which was not needed" | A |
| CC140 | **Taking one says how its files stand**: as left, changed since, or gone, and where the copy is | A |

## It names its slices (cc-s32.2)

| # | The choice | Whose |
| --- | --- | --- |
| CC141 | **`queue-write --slice ID`**, repeatable. The ID is looked up in every list on the games list, since the work may be in another repository than its list. A piece's ID names its slice and is kept | O, A |
| CC142 | **The brief, Designs and What next say "In a handoff", or "Half built, in a handoff"** where it holds files, and do not offer the slice | O |
| CC143 | **`queue-add` refuses a slice that waits in one**, naming it. One that prepared itself gives way, as now | O |
| CC144 | **`queue-join HANDOFF --slice ID`** adds slices to one that waits already: two in the queue need it tonight | A |

## One command saves it (cc-s32.3)

`design-progress queue-save --by NAME --name "..." --slice fc-s19 -- FILES`, with the words on standard input under three headings: **Done**, **Left**, **Beware**.

| # | The choice | Whose |
| --- | --- | --- |
| CC145 | **It is a landing that is not pushed.** It takes files by `land`'s own rules (`--rows`, `--own`) and writes a folder: `README.md`, `changes.patch`, the new files, the changed ones whole, and the base commit | O, A |
| CC146 | **A file two sessions changed is left out of the patch and never guessed at.** It is copied whole under `shared/`, and the README says whose else it is. The command asks for a word on it under Beware | O, A |
| CC147 | **`--also PATH`** copies what git ignores or does not hold: paid pictures, tools, a screenshot | A |
| CC148 | **In this order**: copies under a temporary name, the patch tried against the base commit apart from the checkout, every copy read back; then the folder gets its name; then the queue; **then the claims**. A stop at any point leaves the claims held | O, A |
| CC149 | **All the session's claims go**, and the README lists them, for the taker to claim again. It is refused while the session has a landing unfinished or waits in the line | A |
| CC150 | **Where**: the repository's own setting `handoffsPath`, else a folder of the Companion's. For phobos-rimworld that is the folder in use now. Too little room on that drive is said before anything is written | O, A |
| CC151 | **Without the list of files it prints what it would take** and writes nothing: what it knows, what it guesses, each marked | A |

## Who probably changed a file (cc-s33)

Two ways were compared, and the owner's card `hk-who` chooses:

| Way | Cost [M] | What it finds |
| --- | --- | --- |
| A note after each shell command, by asking git | About 0.24 s a command here, so **15 minutes a day** of sessions waiting. A command in the background is missed | Two commands at once cannot be told apart |
| **Looking back when somebody asks**: when was the file last written, and whose command ran then and names it? | **Nothing for a command.** 9 s for the first reading, of 2.8 GB. Later readings take only what is new | **41 of 45 files were tied to one session.** Of those, 7 were claimed by name, and all 7 agreed |

| # | The choice | Whose |
| --- | --- | --- |
| CC152 | **Two facts together make a guess**: the command ran at that moment, and its words hold the file's name. One alone says "one of these" | A |
| CC153 | **It says "probably"**, and never counts in who may land a file. It may make `land` say "probably yours too, and not named" | O, A |
| CC154 | **The last writer may only have joined the file** with what came from `main`: one of the 41 was so [M]. What `land` itself wrote is left out | A |
| CC155 | **No words are kept**, only when a command began and ended and which files it named. It reads Claude Code's own records; another program's files stay "nobody's" | A |

## A landing says it is a good moment (cc-s34)

| # | The choice | Whose |
| --- | --- | --- |
| CC156 | **When `land start` or `resume` ends well, for a session grown long, its last lines say so**: all is committed, and what is left would start fresh from a handoff, with the command | O |
| CC157 | **It suggests and stops nothing**, and names no count as a fault. It is silent where another landing of that session is coming (`--more`) | O, A |
| CC158 | **Six, as the notice has it.** In three days of landings 11 sessions would have heard it, and 9 of them worked on for more than half an hour. At three it would be 23 sessions [M]. Card `hk-when` | A |

## The message and its answer (cc-s32.4, cc-s36)

| # | The choice | Whose |
| --- | --- | --- |
| CC159 | **Ask it for a handoff marks its message as asking for one.** `queue-save` by that session then joins the two by itself. `--answers ID` is for any other message | O, A |
| CC160 | **On Sessions the scroll gets a fourth state**: kept, shown, read, **handoff saved**, with its time. A press goes to that handoff on What next, or says who took it | O |
| CC161 | **Waiting to start says what a handoff holds**: its slices, how many files, and **Open its folder** | A |
| CC162 | **No word of a message is added anywhere** | O |

## A shorter command (cc-s35)

| # | The choice | Whose |
| --- | --- | --- |
| CC163 | **A small file in the home folder starts the kit**: `~/.dthorga/kit.cmd messages read`. Tried in Git Bash, PowerShell 7 and Windows PowerShell 5.1: one spelling, no `&`, and it gives back the command's own code [M] | O, A |
| CC164 | **It is made on a press**, in Let your sessions work together, or by `sessions setup --short`. Where it is missing or its kit has moved, every line stays as long as now | A |
| CC165 | **Beware**: the Companion's folder has a curly apostrophe, and without its own line for the letters' code page the file finds nothing [M]. On Linux and macOS it is `~/.dthorga/kit` | A |

## The questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Stop a long session at any moment and lose nothing |
| What does it stop them doing? | Asking whose a file is; starting work that is half done elsewhere |
| How does it change the way they work? | Short sessions become the easy choice |
| What outside it notices? | Claims, landing, clashes, What next, Designs, Sessions, and the next session |

**Risk: low.** It copies, and lets claims go last. A wrong guess costs a question. The card `hk-copies` asks how long copies stay; until it is answered, nothing deletes one.

**The seven screen lines**, for cc-s36: each state is a word beside its scroll, with its time; "handoff" and "saved" are the words used already; a handoff
with no files says "No files: words only"; no new key, and nothing by colour alone.

**For a stranger**: no design list and no repository of ours is needed. The copies go to the Companion's folder, and nothing names a game.

## Held against the other designs

- **[session-coordination.md](session-coordination.md)**, SC7 and SC39 to SC42: the notes stay, as the surest word. A handoff and a guess stand beside them.
- **[coordinator.md](coordinator.md)**: a clash can now be "with handoff X". Its warning at an edit hears only the edit tools, so it is nearly silent: not part of this.
- **[what-next.md](what-next.md)**: an own-words handoff that names slices takes them out of Ready, by the rule for a queued one.
- **[starting-and-speaking.md](starting-and-speaking.md)**, CC47 to CC49: the line keeps its words. CC41's "nobody can tell" becomes a real answer where a handoff names slices.
- **[session-plugin.md](session-plugin.md)**: no new hook, so nothing changes there.
- **Codex** (cc-s7): its reader would bring its own commands to cc-s33.

## Order

1. Kit, one landing: cc-s32, cc-s33, cc-s34, cc-s35. Next free version after 1.395.0, which another session holds, as it does `session_records.py`.
2. Companion, one landing: cc-s36, with the new kit pinned. Next free version after 0.257.0.
3. **The try**: a message, a stop, a saved handoff, and a new session that takes it and owns the files; first in a made-up repository, then once for real by the owner.

**Tests to write first**: a power cut between each two steps of CC148; a file of two sessions; a deleted and a renamed file; a picture; line endings; a worktree; a handoff
written by an older kit, and a new one read by it; a second session that lands a waiting file.
