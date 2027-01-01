# The night's story: design record (30 Dec 2026)

**Status (30 Dec 2026): built.** The report is phobos-modkit 1.373.0 (its `docs/story.md`), and the page is Companion 0.237.0. **Its last words**
(slice cc-s8) came with kit 1.375.0 and Companion 0.238.0, by the owner's card. The owner's go of
the same day, by card: "As far as the time allows", with "a fairly high degree of trust in you to let you 'run loose'". The slice is cc-s1 in
phobos-rimworld's `config/designs/cc.json`, so the **Designs** page shows it. **The owner has not seen the page yet.**

It is the first page of the coordination centre (`docs/coordination-centre.md`), beside [Sessions](session-coordination.md).

Marks: **[O]** the owner's words or choice, **[C]** read in the code or a program's own files, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **It only reads.** Nothing on the page answers, starts, stops or sends anything.
- **No AI puts it together.** The same records always give the same story. Commits' words and sessions' titles were often written by one.
- **None of a conversation's words are read out or kept**: only times, a session's title, the files it edited, the short names of its commits,
  and which kind of fault stopped an answer. **The one exception is Its last words**, on a press (CC22).
- **"Reached main" is the only thing called done.** A commit anywhere else says where it is.
- **It must work for a stranger**: git and one agent program are enough. No repository of ours, no games list, no line, no game.
- **An agent program's own records are not a promise** [C]. They are read leniently, and a line that cannot be read is passed over.
- **The line keeps its runs for eight days, and each time away for a week**, only since kit 1.373.0. An earlier night has fewer checks in it.

## What it is for

The owner sleeps while sessions work. In the morning the answer to "what happened?" lay in twenty session windows, three repositories' logs, the
line's last fifty runs (three and a half hours of a busy evening) and Decisions. One real evening of 12 hours, told by the report on the day it was
built: 41 sessions, 87 commits on main, 8 elsewhere, and 14 failed checks, all put right. Nobody reads that by hand.

## Choices

| # | The choice | Whose |
| --- | --- | --- |
| CC1 | **The first thing said is what is left for the person**, after the sentences that sum the night up | A |
| CC2 | **The stretch of time is the last time away** (two hours or more, or begun by a press), if it ended in the last day or still goes on. Else the last 12 hours, and the page says why | A |
| CC3 | Coming back for less than half an hour does not end a night | A |
| CC4 | **Where nobody looked for over 15 minutes before the first key, the end is "some time after"**: never a time nobody knows | A |
| CC5 | **Whose a commit is** comes from its landing, else the session's own record, else a run that passed as the commit was made. Otherwise it says "No session named" | A |
| CC6 | A failed check **was put right** when a later check of the same session in the same repository passed | A |
| CC7 | What is left, in this order: sessions waiting for an answer, what was turned back, landings that stopped, sessions interrupted for good, checks that failed last | A |
| CC8 | **Checks that passed are left out of the list until asked for**; the sky still shows each one | A |
| CC9 | Commits another person made are counted, never told: the page is about the agents' night | A |
| CC22 | **Its last words**: "Each session gets a button, Its last words. The message is read then, shown, and not kept or sent anywhere. It is not in pictures or copied addresses." (card `cc-last-words`) | O |
| CC23 | It is let go when the person presses again, reads another night or leaves the page. Where the page is read again meanwhile, it stays, says so, and offers to be read again. It is never offered to an AI service, nor given with a note | A |
| CC24 | A short last message brings the ones before it, since "Done." says nothing. One that was followed by more work says so | A |
| CC25 | **A plan turned back is told apart from a question**: its session was told to keep it in a file, so Decisions does not have it | A |
| CC26 | **The page stands in the page list's first part, Agents, with Sessions** (a side of its own since 0.253.0), now that there are two (card `cc-rail-leads`: "When a second page exists") | O |

## The sky, a living drawing

**Each session is a constellation, and time runs from left to right**, from leaving to coming back [A, on the owner's direction that each page of
the centre could have its own drawing].

| Part of the picture | What it shows |
| --- | --- |
| A lane with a name | One session, in the order they began |
| A solid line, a dotted line | It worked; it was quiet |
| A full star | Work that reached main. More files, a larger star |
| An outlined star | A commit that is not on main |
| A ring broken in two; a whole ring | A check that failed; one put right later |
| A crescent | A question, plan or permission turned back |
| A falling star | A session interrupted, or finished work stopped on its way |
| A hill on the horizon | One heavy check, as wide as it ran, and higher the longer it took. Dashed: it failed |
| First light at the right edge | The person came back |

| # | The rule |
| --- | --- |
| CC10 | **The picture is the data.** Only the faint stars and the two far ranges behind it are scenery |
| CC11 | At most 14 lanes, those with the most to tell; the rest are counted under the picture and are in the list |
| CC12 | Marks of one kind closer than eleven points are one star, whose words name each. A star's small shift up or down is worked out from its time, so the sky never changes between two looks |
| CC13 | Colours are the theme's roles. **A stark theme gets the same lanes with nothing behind them, and blocks for hills.** Motion stops when the system asks for less |

It is worked out in `src/lib/story/sky.ts` with no screen, so it is tested; `Sky.svelte` only draws.

## The seven screen lines (`rules/designs.md`)

1. **Each part has a name**: Left for you, In order, Each session, and the drawing's own title for a screen reader.
2. **A key under the picture**, in shapes and words. Every mark has a shape of its own.
3. **Figures say their time and unit.** A day is said wherever it is not the day of the story's end.
4. **The first sentences say the whole**: when, what reached main, what failed and whether it was put right, what was turned back, who waits.
5. **One name for one thing**: "reached main", "turned back" and "put right" are the same words in the sentence, the key, the list and the Guide.
6. **Keys**: the key left of 1 opens the page, J and K step. Every letter was taken.
7. **An empty page** says nothing happened, to choose a longer stretch, and when a session would show here.

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | See a whole night in one look, and know what needs them first |
| What does it stop them doing? | Opening each session to ask how it went |
| How does it change the way they work? | They can leave more sessions running, since the morning costs a minute |
| What outside it notices? | Home has a button to it; the Guide's page on going to sleep leads to it. Sessions themselves notice nothing |

**Risk: low.** It writes nothing. The one thing at stake is privacy, answered by what is never read out (above).

## For a stranger

| They have no | Then |
| --- | --- |
| Games list, or no repository of ours | The repositories their sessions worked in are found by each session's own folder |
| Line, landings or "I'm off to sleep" | Commits and sessions still tell the night, over the last 12 hours |
| Claude Code | Commits tell what they can, with "No session named". Codex is a reader to add (cc-s7, [codex-research.md](codex-research.md)) |
| Sessions at all | The page says so, and what would fill it |

## Held against the other designs

- **Sessions** answers "now"; this answers "since you left". Neither repeats the other: no line and no claims here, no history there.
- **Home's Needs you** still says for a day what was turned back. The page lists it among what is left, with the same button to Decisions.
- **Changes and Timeline** tell versions of mods. This tells sessions and commits, and opens the same code viewer.
- **[The coordinator](coordinator.md)** (cc-s4) may add a mark of its own later: a clash seen before it happened.

## Left open

- **"You were away from … to …" on Home**, beside the button. It needs the night in the kit's `sessions show`.
- **Nights older than a week** are not kept. Nobody has asked for them.
