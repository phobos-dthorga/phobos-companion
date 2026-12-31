# Starting a session from the queue, and leaving one a message: design record (31 Dec 2026)

**Status (31 Dec 2026): built in 0.244.0, with tool kit 1.382.0.** The owner's goes of the same day, by card: "**Go**: open in VS Code, I press Enter"
(slice cc-s5) and "**Go**: a pointer, read at its next step" (slice cc-s6), in phobos-rimworld's `config/designs/cc.json`. By card too: which window, what
happens at the end of a turn and how long words are kept are each "**A configurable setting for the end-user**". What the makers allow is in
[starting-and-speaking-research.md](starting-and-speaking-research.md), whose ten gotchas are this design's limits.

Marks: **[O]** the owner's words or choice, **[C]** read in code or a maker's own pages, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **Nothing here starts a session.** A press opens a tab with words in its box. The person reads them and presses Enter [O].
- **The link into VS Code has no folder.** Its tab opens "in the focused VS Code window" [C], so its session works in that window's folder. The
  project's own window has to come to the front first.
- **A session that has finished its turn cannot be woken.** A hook runs only while a session works, starts, or is written to [C].
- **A message approves nothing**, whoever left it. Nobody signs one, and any program of the same person could write one [C].
- **"Shown" is our own hook's word**, and "read" is the reading command's. Nothing else counts as arrived [O].
- **No page or button is named after Claude Code** [C, Anthropic's naming rule]. A sentence may say that it runs there.

## Starting: a handoff opens in VS Code (cc-s5)

| # | The choice | Whose |
| --- | --- | --- |
| CC37 | **The queue has a panel on Sessions: Waiting to start.** Each handoff says its name, its project, when it was saved and by whom, and has one button, **Open in Visual Studio Code**. Its words are one press away, and Copy stands beside | A |
| CC38 | **Any project can have one.** Designs saves a slice's handoff, as now. **Write a handoff**, on the same panel, takes a name, one of the person's projects and words, so no design list and no repository of ours is needed | A |
| CC39 | **Where the tab opens is a setting**, *Which window a handoff opens in*. It starts at the project's own window, opened or brought to the front first, since a session reads the rules of the folder it stands in. Else the window in front already, or two buttons, to choose each time | O |
| CC40 | **Opened is not taken.** The row then says "Opened 2 minutes ago, not taken yet". The session takes it by the first line of its words, as the editor add-on's do, and the row goes. A tab closed unsent leaves the handoff where it was | A |
| CC41 | **What may run side by side comes from Run together's own reckoning**, never a second rule: "Not beside gb-s9: both change Tiles.cs". A handoff in the person's own words names no files, so the row says that nobody can tell | O |
| CC42 | **One press opens one.** Several are several presses, each read before it is sent | A |
| CC43 | Words too long for the link open as two lines that name the command which takes the handoff. It prints the whole of it to the session | A |
| CC44 | **Where VS Code, or Claude Code in it, is missing, the button stays, greyed, with what to install**, and Copy does the same work: paste the words to a session started in that folder | A |
| CC45 | An opened handoff that nobody took within a day is said to be so. Nothing takes it away but the person's press, **Not needed**, which marks it and deletes nothing | A |

**Left out, by the owner's word**: a start with no window; a start at a set time; a start by anything but a press.

## Speaking: a message left for a session (cc-s6)

| # | The choice | Whose |
| --- | --- | --- |
| CC46 | **The words are kept in a file of their own**, in this program's folder, written whole and pressed to the disk before anything says "kept" | O, A |
| CC47 | **The hook says one line**, as a fact: "A message from the person at this PC is kept for this session. This prints it: …". From a session: that session's name, cut to 60 letters. Never a word of the message | O |
| CC48 | **The reading command prints the words**, with who left them, when, and that they approve nothing. It gives them only to the session they are for | A |
| CC49 | **Three states, each with its time**: kept, shown (the hook gave the line), read (the session printed it). A message shown and never read says so | O, A |
| CC50 | **When it is heard**: after the tools a session is using, when the person writes to it, or as it is opened again. The page says which, before the message is left | A |
| CC51 | **What happens at the end of a turn is a setting**, *A message at the end of a session's turn*. It starts at: the person's own message keeps the session working, once, to read it, and another session's waits. Else every message waits, or any keeps it working | O |
| CC52 | **It approves nothing.** A permission, a question and a plan still wait for the person's own answer. The line and the printed words both say so | O |
| CC53 | **Sessions leave each other messages** with the kit's `messages send`. At most five an hour from one to another, then it is refused, with "ask the person". Two sessions can otherwise answer each other without end [C] | O, A |
| CC54 | **Only to a session that can hear**: one of an agent program with our hook set up. Any other keeps its button, greyed, with the reason. Codex joins with cc-s7 | A |
| CC55 | **A helper a session started is told nothing** [C, its calls run the same hooks]. An agent program the hook does not know is told nothing either (cc-s21) | A |
| CC56 | **Take it back** works until it was read, since the line that was shown held none of its words. They are then deleted | A |
| CC57 | **How long the words are kept is a setting**, *How long a message's words are kept*. It starts at a week after they were read. Else a month, or always. One nobody read stays | O |
| CC58 | **The night's story tells them without their words**: "Fix the gate left a message for Paint the crane, 2:14 am, read 2:15". One never read by morning is among what is left for the person | A |
| CC59 | At most 4,000 letters. Something longer is a file, and the message names it | A |

**The page.** Each session on Sessions has **Leave a message**, a box that opens under it, with the sentence from CC50. Below the sessions, **Messages**
lists the last week's: from, to, when, its state, and the words folded away.

## How the hook stays light

It runs after every step a session takes, so it must cost next to nothing. A message not yet shown lies in a folder of its own, under its session's
name. The hook looks there first and ends at once when there is nothing: about 0.1 seconds here, measured with the same Python. It looks once for all
the tools a session used together (`PostToolBatch` [C]), never once for each. Every fault ends quietly, and never with the number that stops a session.

## Crashes and power cuts

| What happens | What is left |
| --- | --- |
| The power goes while a message is written | The whole file, or none, and the page never said "kept" |
| The session closes before its hook ran | The message waits, and is shown if that session is opened again |
| The hook gave the line and died before it noted so | The line is given a second time. Never lost, at worst twice |
| The session's memory is made shorter before it read one | As it goes on, the hook tells it again of what it was shown and never read |
| VS Code does not come up | The handoff still waits. The row says that it was opened, and can be pressed again |

## The seven screen lines (`rules/designs.md`)

| Line | How it is met |
| --- | --- |
| Each part has a name | Waiting to start, Write a handoff, Every session, Messages |
| No meaning by colour alone | Each state is a word beside its mark, a scroll: sealed when kept, its seal broken when shown, unrolled when read |
| Figures say time and unit | "Read 2:15 am, 7 hours ago" |
| A step shows its answer | Under the button: where it opened, and what to press there; or "Kept. It hears of it at its next step" |
| One thing, one name | **Handoff**, **message**, **kept**, **shown** and **read** in the kit, the page, the story and the Guide. "Note" stays the word for a page's own |
| Keys are shown | J and K step through the sessions, as now. No new key: every control is a button |
| An empty screen says what next | "Nothing waits to start. Write a handoff here, or save one on Designs" |

## The four questions (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Line work up, start each with one press and Enter, and tell a session something without stopping it |
| What does it stop them doing? | Copying prompts, finding the right window, and carrying words between sessions |
| How does it change the way they work? | Work is written down when thought of, and started when there is room |
| What outside it notices? | The sessions; the night's story; a session's start, which tells of the queue already |

**Risk: low for starting**, since nothing runs without Enter. **Moderate for messages** [A]: words from one session can lead another astray. Against it: they
approve nothing, name their sender, and stand on the page for the person to read. **They start on**, for sessions whose settings hold the hook.

## For a stranger

| They have no | Then |
| --- | --- |
| Repository of ours, or design list | They write handoffs in their own words, for any folder on their list or where a session worked |
| VS Code | The button says what is missing, and Copy works with any agent program |
| Hook in their settings | Leave a message is greyed, and points to **Let your sessions work together**, which gains a fifth part |
| Tool kit on their path | Every command a session is told is whole, with this PC's own paths |

## Held against the other designs

- **[session-coordination.md](session-coordination.md), SC58**, "The Companion never sends a session a message": changed by the owner's go. It still answers
  none and stops none.
- **[coordinator.md](coordinator.md)**: "agree by a message" can now mean this one. A clash is still said by its own hook.
- **[night-story.md](night-story.md)**: its rule that no conversation's word is shown stands; a message's words are not in the story.
- **Decisions** stays where a question goes. A message is not one, and the person answers none here.
- **The editor add-on's Handoffs view** reads the same queue. It meets the person's own handoffs with its next runtime.
- **cc-s7, cc-s12, cc-s21**: the hook asks the kit's one check which program runs it (`agent_programs.asking`).
- **Companion Squared**, the phone app (`companion-squared.md`): a message left from the phone is its sketch `sq-s12`, with no go. It would use this same record,
  sent by the person, with a field more for where from: a session is told now that it was left "at this PC".
- **What anyone may add** (plugins): no plugin can write a handoff or a message.

## Thought through ahead

- **Claude Code sends its own messages between sessions.** Ours adds what that lacks: the words outlive a restart, the state is
  known, and any program with a hook can join. Should it gain a documented way in, only the last step here changes.
- **The link changes.** It is a row of data (`config/editors.json`), and Copy never depends on it.
- **Linux and macOS**: the link, the files and the hook work there. Bringing a window to the front depends on the desktop, and is not tried.
- **Every game**: nothing here names one.

## What only the owner can try

Agents and tests never press what opens a tab on the owner's computer. So the test list asks (rows 88 and 89) whether the project's window comes to
the front first.
