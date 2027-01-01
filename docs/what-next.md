# What next: work suggested, prepared and kept in sight: design record (31 Dec 2026)

**Status (1 Jan 2027): all of it is built but one slice**, to kit 1.393.0 and Companion 0.252.0 ([as built](#as-built-1-jan-2027)), with
[the owner's answers](#the-owners-answers-1-jan-2027). **cc-s31 was tried and did not pass, so it is not built.** The owner asked for it on 31 Dec 2026: the Companion "having and managing AI
sessions, their relation to each other", and "what can be delegated to AI and what can be left to deterministic functionality ... This is the core of
our product, I feel." Slices cc-s25 to cc-s31 in phobos-rimworld's `config/designs/cc.json`.

Marks: **[O]** the owner's words or choice, **[C]** read in code, **[M]** measured on the owner's PC, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **Nothing here starts a session.** The person presses Enter, as in [starting-and-speaking.md](starting-and-speaking.md).
- **No second queue and no second rule.** An offer becomes a handoff in the queue there is; what may run together is Run together's own reckoning.
- **AI is asked only on a press** [O], and plain code checks its answer before it is shown as fit.
- **"Ready" in a design list may be wrong.** On 31 Dec the plan called a slice ready that waits on a letter only the owner can send [M].
  Of the 24 it called ready that evening, 17 were (CC100, CC101) [M].
- **The reading behind it is slow**: listing one large repository's designs took over two minutes while a check ran [M]. The page opens with the last answer
  and its age, and reads again behind it.

## What it is for

"What next?" was sent to a session twice in one day, hours apart. It is a question for the Companion. So is each of these, all from December 2026:

| What went wrong | Who noticed |
| --- | --- |
| Six sessions offered at once were sorted and merged by hand | The owner |
| Of 236 sessions in seven days, 149 had their memory shortened at least once, 49 three times or more, and 16 six times or more; one had 18 [M] | Nobody |
| A landing failed three times for a file its session had not named | The third failure |
| A drive fell to 7 GB free | Nobody |
| A session waited 59.6 hours for an answer | A count, made later |

## Who decides what

**The test: would two careful people, given the same facts, always agree? Then it is code.** If it takes reading, an AI may offer. If it cannot be undone, costs
money or reaches others, it is the person's.

| Plain code | An AI, on a press | Only the person |
| --- | --- | --- |
| What is ready, what it waits on, what clashes, who holds what, how full a drive is, how often a session's memory was shortened, that a step failed twice | Which small pieces read the same material and make one session; the first words; an idea nobody listed | A go; money; anything public; deleting; a permission |

**Each line on the page says which it was**: "Worked out", "Suggested by Claude", "Yours".

## The page: What next, first on Sessions

| Part | What it holds |
| --- | --- |
| **Needs you** | Sessions waiting for an answer, questions left in last words, cards, and landings that stopped, the longest wait first |
| **Ready to start** | Groups, in two parts: **Side by side now**, and **One after another**, each with what it comes after. A group has its name, its slices, why it is ready, a box for your words, **Prepare** and **It is not ready** |
| **Looks ready, but nobody can tell** | A slice that names no files, so no clash can be seen. **It changes these files** and **It waits for this** settle it |
| **Held back** | Each with its reason in one line. Folded |
| **Unlisted ideas** | Apart from the rest, each marked as an AI's own |

| # | The choice | Whose |
| --- | --- | --- |
| CC70 | **The order is a rule**: what the person put first; then the design plan's waves, in the lists' order; then handoffs in the person's own words, oldest first | A |
| CC71 | **Code merges only what it can prove belongs together**: slices of one project that change the same files, and so would have to wait for each other. How large a slice is, no list says | A |
| CC72 | **A box for the person's own words stands beside every offer and every choice.** They come first in the handoff, under "From the person", never shortened | O |
| CC73 | **Prepare** saves one handoff in the queue, for one slice or several. Each slice keeps its own commit, and the words say so | A |
| CC74 | **Sort these for me** asks the AI program the person already logs in to ([ai.md](ai.md), A4), and shows first what is sent: names, waits, files and records of what is ready. No code, no conversation | O, A |
| CC75 | **Its answer is checked by code**: every slice exists and has its go; none is lost, or in two groups; no two groups that clash stand side by side. **A failed check is said, line by line**, with the plain sorting beside it | O |
| CC76 | Whoever opens a slice that was prepared already is told by whom, and when | A |
| CC100 | **Ready is judged on what is left to build.** A slice whose every unbuilt piece waits is held back, with that piece's reason. The plan reads only the slice's own waits today [C], so four with nothing left but waiting pieces were called ready [M] | A |
| CC101 | **Files are read from the unbuilt pieces too**, not from the slice alone. Three slices named none at all, and go under "nobody can tell" [M] | A |
| CC111 | **Both are done in the kit's design plan itself, as the first part of cc-s25**, so that every reader of the plan gains them, not this page alone (the owner's yes, 1 Jan 2027). Where it is done, not yet a go to build it | O |
| CC112 | **Until cc-s28 was built, the page offered only what worked** (0.250.0 and 0.251.0) | A |
| CC102 | **It is not ready** stands on every offer, with the person's reason in the box beside it. It moves to Held back with those words. One slice looked ready in every record, and the owner had said in a chat that it lands only on their word [M]: no code can know that | A |
| CC103 | **A merged group says which file joined it, and has Keep apart.** Two slices of one design were joined only by a shared list of patches [M], which is a thin reason to make them one session | A |
| CC104 | **A group that clashes with a session at work goes under One after another**, with that session's name. The first four groups are shown, and the rest are one press away | A |
| CC105 | **The AI's answer is checked again when it is used**, since a session may have started in between. A failed check greys **Use its sorting** and offers **Ask it again, with these lines** | A |
| CC106 | **A box stands on one line with its button.** One above each offer made the page twice as long | A |

## Unlisted ideas

The owner, on a Companion that offers only the sensible next thing: "the option for extra input and notes, and perhaps the suggestions of yourself as well."

| # | The choice | Whose |
| --- | --- | --- |
| CC77 | **A session may leave one as it ends**: a sentence, and why. It costs no call of its own | O |
| CC78 | **A button asks for one: Ask for an unlisted idea** | O, that there is one; A, its name |
| CC79 | **It has no go, and is never started by itself.** The person makes a handoff of it, keeps it as a note, or waves it away | O |
| CC80 | The newest five are kept. One waved away is remembered by its words, so it is not offered again | A |

## How sessions are related

**Most of it is worked out, not kept.** Only the first three need a record.

| Relation | Where it comes from |
| --- | --- |
| **Started from** a handoff | The handoff, as it is taken. It keeps a typed name today, and gains the session's own ID [C] |
| **Handed over to** another | The handoff says which session wrote it |
| **Started by** a session | The same, where a session wrote the handoff |
| **Continues** itself, after a restart | Its ID stays the same |
| **Waits on** | The line, and `--after` |
| **Clashes with** | [The coordinator](coordinator.md) |
| **Lands with** | Two landings that name each other's versions |
| **Same design** | The slices' project |

| # | The rule | Whose |
| --- | --- | --- |
| CC81 | **Who may tell whom what**: any session may leave any other a message, and it approves nothing. That one started another gives it no say over it | A |
| CC82 | **What ends with its parent**: only the helpers that run inside a session. A session started from a handoff goes on, and so do its claims | A |
| CC83 | **Sessions shows it as a family tree**, on a press: one branch for each design, a leaf for each session, joined by what was handed over. A leaf is open while its session runs, folded once it has ended, and gold while it waits for the person. One started from another design says so in words, since a line across the tree could not be read | A |

## Notices: said once, by code

Each has its own setting, starts on, and says one line on Sessions and Home. **None stops anything.**

| # | It says | When, to begin with |
| --- | --- | --- |
| CC84 | **"This session has grown long. Hand over?"** A press leaves it a message that asks for a handoff of what is left | Its memory was shortened six times: about two sessions a day here [M] |
| CC85 | **"It waits for you"**, with how long | 20 minutes, while the person is at the PC. Away has its own rule |
| CC86 | **"This landing has stopped twice for the same reason"**, and the reason | The second time |
| CC87 | **"You changed this file too, and did not name it."** `land` says it to the session, before the wait. It knows the file from the note made at each edit, and says nothing today [C]. A change made by a script leaves no note | Every time |
| CC88 | **"D: is low"**, with a way to Drive space | The drive report's own word, "low" |
| CC89 | **"Prepared yesterday, never started"** | A day, as CC45 |
| CC90 | A notice is said once, and goes when its cause has gone or on **Not now**. Three of one kind become one line | |
| CC107 | **What stands under Needs you is not a notice on the same page as well.** A waiting session and a stopped landing are said there, and as notices on Home | A |

**Wandering is never a notice.** Whether a session has lost its way takes reading, and a wrong guess would trouble good work. The person can ask for its last words.

## Two things found missing (1 Jan 2027)

The owner's yes to both, by card. Each was seen that morning in the real records.

**A question left in a session's last words.** 17 of 269 sessions of seven days ended on a plain question nobody answered there [M], such as "Shall I start on
Scale-up (hm-s9)?". The page called them "finished its turn".

| # | The choice | Whose |
| --- | --- | --- |
| CC91 | **It goes under Needs you, with that one sentence**, and **Not now** | O |
| CC92 | **Plain code finds it**: an answer's last line ends in a question mark, and the person neither wrote there since nor answered a card | A |
| CC93 | **It stands though the session spoke again**, as when a landing ended later. Counted so, there were 24 on 1 Jan [M] | A |
| CC94 | **The sentence is read when the page opens and kept nowhere.** No AI program is offered it | A |
| CC95 | One settled elsewhere still shows, for at most seven days. **Not now** is the way out, since a guess would hide true ones | A |

**Asked before: tried, and not built.** The owner asked for this whole design twice, a day apart, and nothing said that it was done. What came of CC98:

- **Tried on 740 first messages of past sessions on 1 Jan 2027, read-only** [M]. Of the matches it would have said, 1 in 14 was right against earlier messages, and none of
  25 against a record's best section. 19 in 20 was asked for. One reader judged them.
- **Why**: routine messages and short ones share their few words with much; a long record holds nearly every word.
- **Word for word** (six runs of five words, against the owner's own words quoted in records) spoke once in 341 messages, and rightly. That is too seldom to trust or to build.

**What it would have been** (CC96 to CC99, CC108): a line to the session and the person, blocking nothing, counted from the share of rarer words found in the other, with short
messages left alone. Another way in would need its own trial.

## How far it goes: a setting with levels

"This should actually be a setting" [O], and each level shows its danger and its uncertainty in a picture, "so the end-user properly understands what they might
be stepping into" [O].

| Level | What it does | Danger | Uncertainty | The dragon |
| --- | --- | --- | --- | --- |
| 0, **Shows** | What is ready and what waits. No offers | none | none | Asleep |
| 1, **Suggests** (to begin with) | Groups, notices and unlisted ideas | none | none | One eye open |
| 2, **Prepares** | Every ready group lies in the queue, its words written. You press Enter | small: a careless Enter starts the wrong work | small | Awake, sitting |

- **Fire is danger, fog is uncertainty**, each with its word beside it. Under each level: uses your plan or not, changes files or not, and the worst that can happen, in a sentence.
- A stark theme gets bars with the same words. **The same word is always the same length**, in fire, fog and bar.

| Level | The worst, in a sentence, as drawn |
| --- | --- |
| 0 | "A line here is a few minutes old, and you act on it." |
| 1 | "A poor suggestion costs you the minute it takes to read." |
| 2 | "A careless Enter, and a session spends your evening on the wrong thing." |

| # | The rule at level 2 | Whose |
| --- | --- | --- |
| CC109 | **It prepares only what can start now**, and the rest as their turn comes. All at once would put two sessions on one file | A |
| CC110 | **It takes back its own handoff** when the slice is no longer ready and nobody opened it. One the person made, or opened, is never touched | A |

## The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Come to the PC, see what is next, and start it in one press and Enter |
| What does it stop them doing? | Asking a session what is next, sorting offers by hand, finding out late |
| How does it change the way they work? | Work is chosen from one place, and long sessions are handed over before they forget |
| What outside it notices? | The queue, the sessions, Home, the night's story |

**Risk: low** [A]. It starts nothing and changes no file of the person's. Its worst fault is a poor suggestion, or too many notices.

## The seven screen lines

| Line | How it is met |
| --- | --- |
| Each part has a name | The five above, and Family, Notices, How far it goes |
| No meaning by colour alone | "Worked out", "Suggested by", "Yours"; fire and fog have their words |
| Figures say time and unit | "Waits for you: 42 minutes" |
| A step shows its answer | Prepare: "In the queue. Open it in Visual Studio Code" |
| One thing, one name | **Handoff**, **group**, **unlisted idea** in the kit, the page and the Guide |
| Keys are shown | J and K, as now |
| An empty screen says what next | "Nothing with a go is left. Give one on Designs, or write a handoff here" |

## For a stranger

With no design list, Ready to start holds their own handoffs, and nothing is sorted. Family, notices and unlisted ideas work from the first session. With no AI program
logged in, **Sort these for me** is greyed, with the reason.

## Slices

| Slice | What | After |
| --- | --- | --- |
| **cc-s25** | What next, in plain code: the kit's report, the page's parts, and the levels with their picture | |
| **cc-s26** | Who came from whom: the session's ID in a handoff, and the family tree | |
| **cc-s27** | The notices, and `land`'s word about a file not named | |
| **cc-s28** | Prepare several as one, the person's words first, and Sort these for me with its checks | cc-s25 |
| **cc-s29** | Unlisted ideas | cc-s25 |
| **cc-s30** | Questions left in last words: the page's part (its reckoning is in kit 1.388.0) | cc-s25 |
| **cc-s31** | Asked before: tried on past sessions, and dropped | |

## The drawing (1 Jan 2027)

Asked for by the owner, by card, on 31 Dec 2026: a private page to play with, its source kept outside this repository. Its buttons ran the rules above over the real plan,
and its test of 3,000 made-up evenings went into the kit. What it found is in rows CC100 to CC111.

## As built (1 Jan 2027)

Kit 1.391.0's `next-work` sorts ([its page](https://github.com/phobos-dthorga/phobos-modkit/blob/main/docs/next-work.md)); the Companion draws. All the agent's choices:

| # | The choice |
| --- | --- |
| CC113 | **Two tabs on Sessions**, What next and At work. Waiting to start moved to What next |
| CC114 | **It opens with the last reading of the lists, sorted again with everything of now**, and reads the lists behind it when one changed or after half an hour, at most every two minutes |
| CC115 | **Suggests to begin with.** **At Shows, each slice stands alone**, with no box and no Prepare |
| CC116 | **A claim of a session that is not running holds nothing back**; the group only says so |
| CC117 | **Questions on Decisions are one line for a repository**, with the one that waited longest |
| CC118 | **Left out**: the drawn box for your words about how far it should go, which nothing would read |

Kit 1.392.0 and Companion 0.251.0 add cc-s26.2, cc-s27.2 and cc-s30, on the owner's answer **"All three"**:

| # | The choice |
| --- | --- |
| CC119 | **A branch also joins a session to the one that offered its words.** By handoffs alone the tree was empty on this PC. With it, 337 of 736 sessions of thirty days join [M]. The kit keeps no word of them, only a mark |
| CC120 | **The tree stands at the foot of At work**, for 1, 7 or 30 days (7 to begin with). Sessions that came from nowhere known are only counted |
| CC121 | **Questions are counted apart from what needs you**, in the first sentence too, since that one still waits is a guess. They are shown at level 0 as well; other notices are not |
| CC122 | **Open it in Visual Studio Code** opens the session that asked, in its own folder's window, and writes nothing there |
| CC123 | **Not now lasts two weeks.** A cause that still stands then is said again. Settings brings back everything at once |
| CC124 | **Notices with no other place are under Worth knowing**, on What next. A low drive is left to Home's own line, which says it already |
| CC125 | **Home says that a question stands, never its sentence** |
| CC126 | **Ask it for a handoff** leaves one fixed message, shown before the press |

Kit 1.393.0 and Companion 0.252.0 add cc-s28 and cc-s29:

| # | The choice |
| --- | --- |
| CC127 | **One box and one Prepare for a group**, for at most six slices. Each can still be taken by itself, behind **Only this one**, where **Keep apart** is too |
| CC128 | **An AI says what belongs together, and nothing else.** What can run side by side is reckoned from the files as before, so a wrong answer cannot put two sessions on one file. This is stricter than CC75, which would only have checked it |
| CC129 | **Its sorting stands until you go back to the plain one.** A slice that became ready since stands where the plain sorting puts it. Each group says whose word it is, and why |
| CC130 | **It is offered no reports**: it has all it needs, and its answer has a fixed form. Its words are behind **Its answer, word for word** |
| CC131 | **Prepares works while What next is open**, each time it sorts, and never in the background. It keeps the first four groups prepared, as the page shows four. Back at Suggests, what it prepared stays until you say it is not needed |
| CC132 | **Your own Prepare takes the place of one that prepared itself**, unless you opened it. It wants your words, since without them it would be the same again |
| CC133 | **A session hears that it may leave an idea** from its handoff's last line and from the shared rules. One at most, and none is a good answer |
| CC134 | **An idea becomes a handoff through your own form**, its words there to change. One half written is never written over |

## The owner's answers (1 Jan 2027)

By card, in a session:

- **cc-s28, "All of it"**: a merged group becomes one handoff with the person's own words first, level 2 can be chosen, and **Sort these for me** asks Claude on a press only.
- **cc-s29, "Both ways"**: a session may leave an idea as it ends, and a button asks for one.
- **cc-s31, "Try it, build if it passes"**: at most one false match in twenty, or show the figures and stop. It stopped.

## What should not be automated

- **A go**, or a guess at one from what was liked before.
- **Which session is wandering**, said as if it were known.
- **Filling an empty list so that it looks busy.** What is short is the person's time to look, not work.

## Left open

- Whether six is the right number for a long session. It comes from one week on one PC.
- Codex keeps its sessions otherwise. Counting its shortened memory waits for its reader (cc-s12).
