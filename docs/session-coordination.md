# Coordinating many sessions at once: design record (30 Dec 2026)

**Status (30 Dec 2026): sc-s1 to sc-s8 are built** (phobos-modkit 1.363.0 to 1.371.0, Companion 0.235.0 and 0.236.0), on the owner's goes of
the same day: "I want you to go through, `sc-s2`, towards, `sc-s4`, sequentially", then "I want to get as much of, "Coordinating many sessions
at once", built in one go with the fewest sessions". **sc-s10 is built too**, in kit 1.372.0 (by card: "Design it and build it").
sc-s9 is a sketch. **[What a day of landings showed](landings-measured.md)** adds sc-s11 to sc-s15, built but the last. [What building them changed](#what-building-changed). The slices are in phobos-rimworld's `config/designs/sc.json`, so the **Designs** page shows them.

**The owner's requests** (30 Dec 2026): "It seems as if all the many active sessions could benefit from some coordination"; "see if we can
get Companion to do this deterministically as much as possible in a future feature addition"; of questions that hold a session up,
"infinitely waiting for the end-user to do something yet I'm asleep. What can we do about that?"; and of the page, "I want this to look
visually spectacular as well, like the redesign we just made with Designs".

**[Play with the page](https://claude.ai/artifact/UtYSfYR58pXNgHKzEkx7zN)** (the owner's own private page). Its buttons run the order rules below.

Marks: **[O]** the owner's words or choice, **[C]** read in the code or a program's own documents, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **Most of the work is the kit's** (phobos-modkit). Sessions run the kit, not the Companion; the Companion shows it.
- **An older kit must be able to read the board.** Repositories pin different versions, and an older one that writes the board drops any new
  part beside `claims`, but keeps new fields inside a claim [C]. So a claim gains fields, and **the line gets a file of its own**.
- **`claims run` is for a background command.** A session's ordinary command ends at 10 minutes, and a turn can take longer to come.
- **Exit code 75 means the command never ran.** Any other code is the command's own.
- **No session is ever called "ended"**: a closed one can be resumed days later. It is running, not running, or "cannot tell".
- **Nothing here kills a program, frees a claim or answers a question for the owner by itself.**
- **A guard reaches sessions from the owner's own phobos-modkit checkout, not from a pin.** A push alone changes nothing; the changed hook
  files are then copied into that checkout.

## What it is for: the evidence

Counted from the owner's transcripts of the seven days to 30 Dec 2026, 2:57 pm, in their Phobos and D'thorga repositories:

| What | Count |
| --- | --- |
| Sessions | 252 |
| Waiting loops for "PC heavy run", each written by hand | 221, in 115 sessions |
| Messages from one session to another | about 1,650, from 202 sessions |
| Pushes refused because `main` had moved | at most 28, in 16 sessions |
| Claims taken over by force | 52 commands |

**These replace the first count of the same day** (257, 282 and 3,547), which counted some lines twice. A loop kept in a script file is
missed; a loop written and never run is counted.

**Questions that held a session up** (14 days): the "should this task be stopped?" guard waited over an hour four times: **59.6, 2.4, 2.1 and
1.9 hours**. In three of the four the task had already ended by itself.

**One afternoon done by hand** (30 Dec 2026), which this design is drawn from. One session read the board, told four others the order, and
watched. All four landed in about 20 minutes, from 2:51 to 3:12 pm, the slot changing hands in 20 to 45 seconds. The owner: "we were
able to clear the backlog queue EXTREMELY FAST than had it been otherwise", and it had felt like 10 to 15 minutes. Before that, one full
check had failed twice on other sessions' unfinished files, and one had passed for nothing because `main` had moved.

**The circle no order would have seen.** One piece's check refused a changelog entry that named another piece not yet built, while that other
piece was waiting for the first. The session gave the slot back and asked; a changed word mended it. A line can only see a
circle that somebody has stated (`--after`), which is why sc-s10 is there.

## The owner's answers

By card, 30 Dec 2026. The first option was the agent's lean each time.

| # | The question | The owner's answer | The other options |
| --- | --- | --- | --- |
| SC1 | Read Claude Code's own session files? | **Yes, as an extra**: names, and busy, idle or waiting for you. Shown only | Only our own records; our own notes, by hooks |
| SC2 | Is a place kept after a restart? | **Yes, for a day**; others go ahead meanwhile | One hour; joins at the back |
| SC3 | May a short check go first? | **No, the longest wait first** | Once for each waiting session; always the shortest |
| SC4 | Where is it shown? | **A page of its own, and one line on Home** | A larger Home panel; Designs' Run together |
| SC5 | Landing from a clean copy? | **Only when others have unfinished work there** | Always; never |
| SC6 | A check fails: does it keep the PC? | **"Offer a setting for the user to customize how they wish."** | Let go and keep its place; keep it for 5 minutes; join at the back. All three are the setting |
| SC7 | Who wrote a file nobody claimed? | **A small note at each edit** | Read the transcripts; say only that nobody claimed it |
| SC8 | A session writes its own waiting loop | **A guard refuses, and names the new command** | A warning; a rule only |
| SC9 | "Should this task be stopped?" | **It decides by itself and never asks** | Never asks and always allows; asks while the owner is here |
| SC10 | A question while the owner is away | **Turned back, by itself after 30 minutes or by a press** | Only by a press; only show it |
| SC11 | Mend SC9 at once? | **Yes, make it now** | With the rest |

## A claim knows its session (sc-s2)

| # | The rule |
| --- | --- |
| SC12 | A claim gains `session`: the agent program, the session's own ID, its process number, and when that was last seen. `take`, `release` and `run` refresh it [A] |
| SC13 | **Which program, and where it says so, is data**: `agent-programs.json` in the kit, one row each. Claude Code documents `CLAUDE_CODE_SESSION_ID` and `CLAUDE_PID` [C, [its variables](https://code.claude.com/docs/en/env-vars)]. Codex gives `CODEX_THREAD_ID` and no process number [C]. For Gemini CLI nothing was found [C] |
| SC14 | **Running**: that process is alive, and started before the claim last saw it. A number Windows has given to another program is told apart, as the kit's locks do it today [C] |
| SC15 | **Not running**: the process has gone, or the same process now holds a newer session (`/clear` does that). The board says since when, and "it may be resumed" |
| SC16 | **Cannot tell**: no process number, or a claim from an older kit. It works as today and says so |
| SC17 | Two claims are one session's when their IDs match, else when their typed names do. **A name in use by another running session is refused**, with that session's start time |
| SC18 | **A claim never lets go by itself.** Six of the seven old claims of that afternoon were kept on purpose |
| SC19 | As a session starts or resumes it is told, by one hook, what it still holds and its place in the line (`claims mine --session-start`). A session holding nothing hears nothing |

## The line, and a run that always lets go (sc-s3)

```text
claims run WHAT --by NAME [--after X]... [--lands "PRODUCT VERSION"]... [--more] [--note WORDS] [--limit MINUTES] -- COMMAND
```

It joins the line, waits, runs the command, and lets go. It replaces the hand-written loops. Any claim's name may have a line.

| # | The rule |
| --- | --- |
| SC20 | The turn belongs to a **run**, not to a session: two runs of one session wait for each other. A run inside a run of the same name passes straight through |
| SC21 | The turn is handed **directly** to the next in line, so nobody outside it can step in between |
| SC22 | It lets go on success, failure, an error, a closed window and a crash. On Windows the command and all it started end with the runner (a job object), but for compilers left running after a normal end; Linux ends the command when its parent dies |
| SC23 | **A turn counts as left behind only when the runner and its command have both gone**, so a crash of one never lets two heavy runs meet |
| SC24 | Every 15 seconds a run looks at its own claim, and puts it back if an older kit lost it. If the owner or a session took it over by force, the run finishes, and does not let go of the other's |
| SC25 | **After a failed check, the setting decides** [O, SC6]: let go and keep its place for an hour (the default) [A], keep the PC for 2, 5 or 10 minutes, or let go and join at the back |
| SC26 | A run past three times its usual length is shown as "looks stuck". Only `--limit` ends one, and only the session that set it |
| SC27 | The last 50 runs are kept: who, when, how long, and whether it passed. "Usual" is the middle one of the last five that passed for that repository and command, or "not known yet" |

### Who goes next

Each rule decides only what the one before left open.

| # | Rule | Why |
| --- | --- | --- |
| SC28 | **1. A stated wait is never overtaken**, not even by the owner's press | It would only fail |
| SC29 | **2. What the owner put next** | Their PC |
| SC30 | **3. One that has been passed three times** by sessions that joined after it | So nobody waits for ever [A] |
| SC31 | **4. The lower version of one product**, among those able to go. If two products are numbered crosswise so that nobody could go, this rule is left out | A higher number landing first strands the lower |
| SC32 | **5. The one most others wait for**, counting those who wait on them | It frees the most |
| SC33 | **6. The longest wait** | [O, SC3] |

**These rules have been run**: the mock-up holds them (`rules.js`), and 20,000 random lines were checked another way: everybody who can go
goes once, and never before what they wait for.

**Replayed on that afternoon**, with the waits those sessions had stated, they give gs-s6, hm-s15.1, hm-s15.3, hm-s15.2: the middle two the
other way round from the order chosen by hand. Both work. With "hm-s15.1 after hm-s15.3" stated too, the order is the one chosen. **So what
sessions state matters more than the rules**, and sc-s3's words to them ask for it.

**What playing with it showed** [A]: a small, separate job (a Companion fix) that had waited longest was passed by a chain of three that wait
on each other. Rule 3 is what bounds that: it goes after three such, however long the chain.

### Waiting for something, and circles

| # | The rule |
| --- | --- |
| SC34 | `--after "phobosframework 0.1014.0"` is met **once `origin/main`'s changelog holds that version or a newer one**, not when a run ends |
| SC35 | `--after "gs-s6 build"` is met when that session's run passes, unless it said `--more` (another is coming) |
| SC36 | **A wait nobody in the line can meet is said at once**, with who claims it if anybody does. It is not refused where a claim for it exists |
| SC37 | **A circle is refused at the join that would close it**, naming the ring: "A waits for B, which waits for A". One that arises later wakes the last to join. Nothing is dropped to break it |
| SC38 | **A wait on a session that is not running** wakes the waiting one after 10 minutes with the facts, and its place is kept. It chooses: go without, or keep waiting |

### Crashes, restarts and damaged files

| What happens | What the tools do |
| --- | --- |
| A session closes while waiting | Its place is kept for a day; others go ahead (SC2). Run the same command again to take it up |
| The PC restarts or loses power | No runner is left, so the turn is free at once. Claims stay, places are kept for a day. `power-cut` lists both |
| The board is damaged | As today: the last good copy is read, and writing waits for a person. **The Companion must say so**: today it shows the old copy as if it were current [C] |
| The line's file (`claims-line.json`) is damaged | It is set aside and started empty. Each waiting run puts itself back with its own joining time; nobody takes a turn for three looks (about 6 seconds) |
| The clock moves | Places go by joining number, not by the clock |
| Two sessions join at once | Every change happens under the board's own lock |

### Sessions on the old way

- **`claims take "PC heavy run"` still works when nobody waits.** With a line, the new kit refuses it and names `claims run`.
- **An older pin cannot see the line**, so its loop can still step in. The guard (SC8) refuses such a loop in every repository, whatever its
  pin. The pins move in the same slice.

## The state of a shared checkout (sc-s4)

`claims files --root REPO` answers "whose is this?", for every changed file:

| # | The rule |
| --- | --- |
| SC39 | Each file is **one session's** (claimed), **nobody's**, or **two sessions'** (claimed by one, last written by another) |
| SC40 | The last writer comes from **a note a hook makes at each edit** [O, SC7]: path, session and time, nothing of the file. Kept 7 days, on this PC only. **An edit made by a script is missed, and the report says so** |
| SC41 | Worktrees whose base is behind, with how many commits and whether they hold unfinished work; and a turn left behind |
| SC42 | It never changes a file, and never says a file is safe to discard |

## While the owner is away (sc-s5)

| # | The rule |
| --- | --- |
| SC43 | **Away** is on after 30 minutes with no key or mouse, or at once by the button **I'm off to sleep**. The next key ends the first. The button is ended by **I'm here** on Home, or by the first key after four hours without one, so a bumped mouse at night does not end it [A]. An answer given from a phone will not end it either ([companion-squared.md](companion-squared.md), SQ23: designed, not built) |
| SC44 | **A question card is turned back with words**: write it on the Decisions page with your lean and every option, then go on with what does not depend on it. If all of it does, end the turn and say so. Claude Code documents that its hooks see this tool and may refuse it with words the session reads [C, [its hooks](https://code.claude.com/docs/en/hooks)] |
| SC45 | **A request for permission is answered "no, find another way"**, never yes. What truly needs it is written down for the morning. **To try first**: the same page gives a hook for this, but does not say in so many words that it runs in VS Code, where the owner works |
| SC46 | **A card already open when the owner leaves stays open**: no program can take it back [C]. So the button first lists the sessions waiting for an answer |
| SC47 | Home says on return what was turned back, with a link to Decisions |
| SC48 | The time is a setting: never, 15, 30 or 60 minutes. Where a system cannot tell when keys were last pressed, only the button works, and the setting says so |
| SC49 | No keystroke is read or kept: only how long ago the last one was |

**Risk: moderate** [A]. A session may choose something the owner would have chosen otherwise. It is written on the Decisions page each time,
and nothing that needs permission goes ahead. On by the owner's own choice (SC10).

## Landing as one command (sc-s6)

`land start` carries a session's finished work to `main`. What it needs to know of a repository is data in `config/landing.json`: its gate,
the files joined row by row, and the lines where `main`'s own stands.

1. **Look**: are other sessions' unfinished files in this checkout? If not, commit from it as today, and say so (SC5).
2. **Otherwise copy** only the named files to a lasting clean worktree on another drive, made with git's file watcher off.
3. **Wait in the line**, then bring in the newest `main`.
4. **Join**: ordinary text by git; test lists and evidence by their row numbers. A file two sessions changed is **never split by guess**: it stops,
   and names the place.
5. **Check, commit the named paths, push.** Never `--no-verify`, never force.
6. **`main` moved meanwhile**: join and check again, twice at most, then stop and say so.
7. **Bring the shared checkout forward** without touching a file of anybody else's.

Every step is written down, so `land resume` goes on after a crash or a mended fault. The five lessons of the hand-made script behind it (long
paths, joining by row, whose "built" line stands, renames, rows added at one place) become its tests.

**Effect on an owner's rule**: they like to see changes in their own checkout as they happen (14 Dec 2026). The edits still happen there; only
the check and the commit move, only when they must, and the session says so.

## The Sessions page (sc-s7)

**The day is drawn as a dragon, and the picture is the data.** [A, on the owner's "I love your choices in the matter"]

| Part of the picture | What it shows |
| --- | --- |
| A stretch of the body | One finished run, as long as it took. The time it began stands on the ground below |
| A spine plate | One minute. Every fifth is yellow, for counting |
| A dark gap with a dashed edge | A run that failed |
| The fire | The run going now, longer as it nears its usual length |
| Lanterns ahead | Those waiting, numbered in the order they will go. The next one is lit |
| An unlit, dashed lantern | One that cannot go yet: it waits, mends, or is not running |
| A dotted cord between two lanterns | One waits for the other |
| Eyes, in the list below | A session: open and teal is working, purple is in the line, half closed is finished with its turn, closed is not running, a dashed one with "?" cannot be told, amber with rays **waits for you** |
| Scales, for each checkout | One changed file: filled is one session's, dashed is nobody's, two colours is two sessions' |

| # | The rule |
| --- | --- |
| SC50 | **The dragon is made only from the run records**: the last 75 minutes of running, at most ten runs. The body's length is minutes of work, not the clock, so a quiet hour takes no room |
| SC51 | A free PC: no fire, and the eye half closed. **No run today: asleep**, with "Nothing heavy has run today" and what to do |
| SC52 | Its colours are the theme's: the band across the window from the tail on, as Designs' scales. A stark theme gets plain bars of the same lengths. Motion stops when the system asks for less |
| SC53 | Below it: **Who goes next** (place, name, why, when, for how long, and **Put next**), **Checkouts**, **Every session** with six counts that filter, and the claims list, which moves here from Home |
| SC54 | **Home keeps one line**: who has the PC, how many wait, and how many sessions wait for you. It opens the page |
| SC55 | The names, and "waiting for you", come from Claude Code's own session files [O, SC1]. They are not a promise [C]: read leniently, **never used to decide anything**, and when they cannot be read the page says "names only as typed". Files beside them hold keys, and are **never opened** |
| SC56 | Times stand both ways: "2:51 pm, 6 minutes ago" |
| SC57 | The key is **Shift+Z**, the last free one [C]. With the agent features hidden, page, line and key go too |
| SC58 | The Companion never sends a session a message. **Since 0.244.0 it keeps one for it, and the kit's hook says so** (the owner's go of 31 Dec 2026, [starting-and-speaking.md](starting-and-speaking.md)); it still answers none and stops none |
| SC59 | A damaged board or line is said at the top of the page, with the age of what is shown |

**The seven screen lines** (`rules/designs.md`):

| Line | How it is met |
| --- | --- |
| 1. Each part has a name | Five named parts, and the sentence at the top |
| 2. A key, and never colour alone | Eyes, lanterns and scales differ in shape, with words beside each; the picture has its key below it |
| 3. Figures whole, with time and unit | "3 min of about 6"; "usual not known yet" where it is not |
| 4. A step shows its answer | The sentence at the top is the whole: who has the PC, who is next, and when |
| 5. One thing, one name | "Heavy run", "line", "claim", "session" in the kit, the page and the Guide |
| 6. The keys are shown | Shift+Z in the page list; J and K step through the sessions, as on Designs |
| 7. An empty page says what to do | "No session has joined the line. A session does so with `claims run`", and the Guide's page |

## Putting a session next (sc-s8)

**Put next** marks one waiting session (SC29). One mark at a time; pressing again takes it back. No button where the session
cannot go yet: its reason stands there. It never interrupts a run.

## A failed check that names what it needs (sc-s10)

On the afternoon behind this record, two sessions' checks failed on each other's half-done work, and each ran again and failed again. What was
missing each time was one version, and somebody was making it.

| # | The rule |
| --- | --- |
| SC60 | **A check that finds a fault only another's work can put right names that work**, in the words of a claim: a version ("phobos-modkit 1.372.0") or a claimed file. It hands them to the run around it through a small file, since a gate holds back what its steps print. With no run around it, nothing happens |
| SC61 | **Only what a check states is used**, never a guess from its words. `claims needs WHAT --why WORDS` does it for a script in any language |
| SC62 | When the run fails, it says for each: who claims it or brings it, and whether that session runs; or that nobody does, so the fault is this session's to mend |
| SC63 | **Its kept place then waits for that work by itself.** The same command run again goes only once it landed. `--go-anyway` leaves such a wait out, for a fault mended another way |
| SC64 | **A circle is said, with every name in it**, and that wait is not set: "A needs X from B, which waits for A". The words ask one of the two to land in two parts, the needed one first |
| SC65 | **With such a wait it lets go of the PC at once**, whatever the setting "When an agent's check fails" says: keeping it would keep out the one it waits for |
| SC66 | The first check to use it is the kit's `design-progress check`: a slice marked built in a version whose changelog does not say so yet |

**Risk: low** [A]. A wrong wait costs a session one more command. Nothing is run, freed or taken by it.

## The slices

| Slice | What | Where | After |
| --- | --- | --- | --- |
| **sc-s1** | **Built, kit 1.363.0.** The guard on stopping a gate decides by itself; a stopped gate's build lock clears at once | Kit | |
| **sc-s2** | **Built, kit 1.364.0.** A claim knows its session (SC12-SC19) | Kit | |
| **sc-s3** | **Built, kit 1.365.0, Companion 0.235.0.** The line and the run (SC20-SC38), in three pieces: the order, the run, the guard with the rules and pins | Kit, then pins | sc-s2 |
| **sc-s4** | **Built, kit 1.366.0.** The state of a checkout (SC39-SC42) | Kit | sc-s2 |
| **sc-s5** | **Built, kit 1.370.0, Companion 0.236.0.** While the owner is away (SC43-SC49) | Kit, Companion | |
| **sc-s6** | **Built, kit 1.369.0.** Landing (SC5) | Kit, then phobos-rimworld's `config/landing.json` | sc-s3, sc-s4 |
| **sc-s7** | **Built, kit 1.371.0, Companion 0.236.0.** The Sessions page and Home's line (SC50-SC59) | Kit's report, then Companion | sc-s3, sc-s4 |
| **sc-s8** | **Built, kit 1.371.0, Companion 0.236.0.** Put next | Companion, kit | sc-s7 |
| sc-s9 | *Sketch.* Rows for other agent programs, when somebody uses one here | Kit | sc-s2 |
| **sc-s10** | **Built, kit 1.372.0.** A failed check names what it needs, and its session waits for that (SC60-SC66) | Kit | sc-s3 |

**Build sc-s2 and sc-s3 first**: they are small, and take away the loops and most of the messages. **sc-s5 needs none of the others** and can
run beside sc-s2, once their two claims on the kit's version numbers are settled. sc-s4 can run beside sc-s3; sc-s6 and sc-s7 beside each other.

### Files and tests

| Slice | New files | Changed | Tests to write |
| --- | --- | --- | --- |
| sc-s2 | `agent_programs.py`, `agent-programs.json` | `claims.py`, `docs/claims.md`, the owner's start-up hook | `test_claims_sessions.py`: alive, gone, a reused number, `/clear`, no number, an older kit's rewrite keeps the fields, one name in two sessions |
| sc-s3 | `claims_line.py` (only the order; it touches no file), `claims_run.py`, `claude-hooks/no-home-made-line.js` | `claims.py`, `kit_settings.py`, `rules/every-session.md`, `rules/traps.md`, `docs/claims.md`, both `AGENTS.md` | `test_claims_line.py`: SC28-SC38, **and the mock-up's `rules.js` over the same random lines, answer for answer**. `test_claims_run.py`: each way of ending, a killed runner, a killed command, a run inside a run, a forced takeover, both files damaged, the three settings |
| sc-s4 | `checkout_state.py`, `claude-hooks/note-edit.js` | `claims.py` | `test_checkout_state.py`: each kind of file, a base behind, a note of a file since committed, no notes at all |
| sc-s5 | `away.py`, `claude-hooks/while-away.js` | `kit_settings.py`; Companion's Home and `SettingsPage.svelte` | `test_away.py`: both ways on and off, a system with no idle time, a card and a permission turned back, **never a yes**; `away.spec.ts` |
| sc-s6 | `landing.py`, `docs/landing.md` | phobos-rimworld's `config/landing.json` | `test_landing.py` on throwaway repositories: the five lessons, `main` moving once, twice and three times, a stop at every step and `resume` |
| sc-s7 | `src/lib/sessions/` (page, `Dragon.svelte`, `Eye.svelte`, `presentation.ts`), `guide/page-sessions.md` | `claims_board.rs`, `changed.rs`, `src/lib/claims/`, `pageGroups.ts`, `place.ts`, `keep.ts`, `actions.ts`, `config/plugins.json`, `docs/privacy.md`, `AGENTS.md` | `sessions.spec.ts`: 200 % text, a narrow window, keys only, stark theme, less motion, a damaged board, no records; `presentation.test.ts`: the drawing's lengths equal the records' minutes |
| sc-s8 | | The kit's `claims next`, effect `owner-press` | A mark never passes a stated wait; one mark at a time |

**A new kind of setting** is needed for sc-s3 and sc-s5: a choice shown as buttons (the kit's settings hold only a folder or a file today [C]).
Whichever is built first makes it.

### What building changed

All [A], for the owner to revise.

- **A newer version also meets a wait** in the order rules, as SC34 says of `main`. The mock-up's `rules.js` had only the exact one.
- **After a damaged line file, new numbers go on from the clock**, so a newcomer never comes before those who waited.
- **`claims take` or `release` inside a run of the same name passes straight through**, as a run inside a run does. So the old
  hand-written landing scripts still work in the line.
- **A wait on a version is read from the repositories on the games list**, fetched at most every two minutes.
- **The guard also reads a script file a command runs**, and stops a loop that only watches the board for the slot. Over the 60,314 commands of
  the last 14 days it stopped 300.
- **An edit note is left out once the file was committed after it**, and the report says when a file changed again since its note.
- **SC45 was tried in VS Code** (Claude Code 2.1.358): the answer of a hook on a permission request reaches the session at once, beside the
  extension's own dialog. A question and a plan are met by the hook before the tool runs.
- **Landing**: a shared checkout's other unfinished files are joined line by line with what `main` changed, and none is touched when one place
  was changed by both. The higher of two stated versions stands. A session gives its part of a shared file with `--rows`, `--own` or `--whole`.
- **What was turned back shows on Home for a day**, as a row of Needs you. The kit keeps it a week, without its words.
- **"Perhaps 4 minutes"** is the middle of today's passed runs, for a session whose own check has not passed often enough to say.
- **Put next has no button on the first in line**, or on one that cannot go. The mark stays with a place kept after a failed run.
- **A claim taken no longer makes every open page read again**: the three files have a part of their own in the look for changes.
- **Landings that stopped** are listed under Who goes next, with why.
- **sc-s10 met its own case while it was built**: an unfinished Companion changelog named slices whose list was not marked yet, and stopped
  phobos-rimworld's gate for four sessions. `design-progress check` now reads a neighbour's changelog as committed, and only notes such a slice.
- **The hook has to be in Claude Code's own settings.** Home and `away show` say so while it is not, since a press would do nothing.
- **phobos-ostranauts keeps its old pin**: it is over 200 versions behind, and moving it is work of its own. A session there uses the owner's
  kit checkout.

## Rules that change, and when

| Rule | Change | With |
| --- | --- | --- |
| `every-session.md`: "take the claim 'PC heavy run' first, queue ..., and release it after" | "Run it through `claims run`" | sc-s3 |
| `traps.md`: the lines on chaining and stopping gates | Shortened; the run does it | sc-s3 |
| `every-session.md`: questions by card | "While the owner is away, a card is turned back: use the Decisions page" | sc-s5 |
| phobos-modkit `AGENTS.md`: its tools never push | `land` pushes, for a session, with the gate passed | sc-s6 |
| Companion `AGENTS.md`, "What the program may do" | It may write the "put next" mark and the away state | sc-s5, sc-s8 |

## Held against the other designs

- **Handoffs** (`ho`): their prompts say how to claim; the words change with sc-s3. A handoff's "can run beside" reads the board, which only gains fields.
- **The Companion's own speed** (`sp`): a kept page sleeps while hidden, so the dragon stops moving. One look for changes gains the line's file.
- **Game runs** (`gr`) and the **night picture queue** hold the PC for hours, under their own rules, and join this line only for "PC heavy run".
- **The Companion's own Build and Install** stay outside the line, as today: the owner's press never waits behind a session.
- **`power-cut`, the Designs plan and installs** read the board, and need no change for sc-s2. `power-cut` gains the places kept.

## Thought through ahead

- **A stranger with one session**: nothing to see. The page is among the agent features, hidden unless used. The line works with one.
- **Linux and macOS**: process checks and locks work there now. macOS has no way to end a command with its parent, so SC23 covers it.
- **Claude Code changes a variable**: claims fall to "cannot tell" and go on working. Its session files changing costs names only.
- **A hundred sessions**: the line is read whole every 2 seconds by each waiting run, a file of a few kilobytes. Past about 50 waiting, they
  look less often.
- **Privacy**: names, IDs, process numbers, paths and times, on this PC only. No words from a session. `docs/privacy.md` says so with sc-s7.
- **Every game**: a slot, a claim, a checkout and a version are the same everywhere; nothing here names a game.

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Start many sessions at once, see at a glance who works, who waits and why, put one first, and go to sleep |
| What does it stop them doing? | Being the messenger between sessions; paying for checks that could never be pushed; waking to work that stopped at a question |
| How does it change the way they work? | They look at one picture, where they read many windows. Questions wait on one page, where they waited in each |
| What outside it notices? | Every session: its loop, its messages and its questions change. Home, Designs' plan, Decisions and the power-cut report |

## What stays with a session or the owner

- **Words two sessions both changed**: a program can say so; joining them is judgement.
- **A reason nobody stated.** `--after` and `--note` give it a place.
- **Taking over a claim** whose session is not running.
- **Work that depends on a turned-back question**: it waits for the morning, on the Decisions page.
