# D'thorga Companion Squared: checking on home from a phone, design record (31 Dec 2026)

**Status (31 Dec 2026): researched and designed, nothing built. One slice has a go**, a note by e-mail. Its slices are list `sq` in phobos-rimworld's
`config/designs/sq.json`, so the **Designs** page shows them. What other tools do and what each maker allows is in
[companion-squared-research.md](companion-squared-research.md). A page to press, made for a phone, is
[the mock-up](https://claude.ai/artifact/CsfPAwKfX689XK93Zersp3) (the owner's alone; everything in it is made up).

Marks: **[O]** the owner's words or choice, **[C]** read in code or a maker's own pages, **[A]** the agent's choice, for the owner to revise.

## Read this first (gotchas)

- **It is a door into the PC, so it starts off.** Nothing listens until the person pairs a phone.
- **A phone never gives a "go"** [O]. It shows a question that starts work, and only the PC can answer it: SQ22.
- **A silent PC is never called asleep.** The phone says when it last heard, and that it cannot know why.
- **Closing the window ends the Companion today** [C], so a phone would find nobody home. Staying by the clock (SQ28) comes first.
- **An update installs only when the program closes** [C, `src-tauri/src/updates.rs`]. A Companion that never closes never updates: SQ29.
- **It does not replace Claude Code's own Remote Control**, which talks to one session. This shows the whole house.

## The owner's words

> I want to include remote interoperability into Companion so those who are away from their primary workstation can still operate, or at
> the very least, checkup on what is happening back home or in the office. I imagine we'd have to create a Companion *companion* app
> (heh :P) for Android and Apple, but that would be so, so much fun as I've always wanted to do such anyway.

And, a little later: "Oooooh, we could call it Companion Squared!"

## The owner's answers (31 Dec 2026, by card)

| Question | Answer |
| --- | --- |
| What can it be tried on? | An Android phone or tablet, and an iPhone or iPad. No Mac |
| What may it do first? | **Look, and answer Decisions** |
| Which screens first? | All four: **Does anything need me?**, **Sessions, now**, **The night's story**, **The PC itself** |
| What is built first? | **The Android app** (the agent leaned to a web page first) |
| Which ways home? | **All four**: an encrypted link by a relay, a sealed note in storage the person owns, their own Tailscale, the same Wi-Fi |
| What may a locked phone show? | **A setting, starting at how many** |
| What does closing the window do? | **A setting, starting at stay by the clock** |

**The six cards, answered the same day:**

| Question | Answer |
| --- | --- |
| How does a note reach a closed phone? | **By e-mail**, from an account of the person's own: the owner's idea, with a go to build it now, since it needs no phone app: [notes-by-mail.md](notes-by-mail.md) |
| Whose relay? | **The free ones, after asking** their makers, before anybody else is given the app |
| The iPhone? | **Wait for March 2027** |
| Registering with Google? | **Not yet** |
| Which questions may a phone show but not answer? | **All that start work too**: "A go is given only at the PC. The phone answers matters of taste and choice" |
| A session's question while you are away? | "**Up to what the end-user chooses in their settings**" |

## What it is for

| The question | The answer [A] |
| --- | --- |
| What does it let a person do? | See from anywhere whether anything needs them, and answer a matter of taste, so that part goes on. A go waits for the PC |
| What does it stop them doing? | Nothing. It is never needed: every page works without it |
| How does it change what they do? | "Which picture?" asked at noon is answered at noon, not that evening. "Nothing needs you" lets them put the phone away |
| What outside notices? | Sessions, through Decisions as today. Each answer says which phone gave it |

## The choices

### The name and the shape

| # | The choice | Whose |
| --- | --- | --- |
| SQ1 | **D'thorga Companion Squared**, and **Companion²** where room is short. The brand rule asks for a plain word; the owner's own name stands. No app of that name was found; look once more before a store page | O, A |
| SQ2 | **A second small program**, in this repository, sharing the rules in `companion-core`, the themes and the words. The Android app is a Tauri app, as the Companion is | A |
| SQ3 | **Free**, all of it. It need not cost us a server, so there is nothing to charge for | A |
| SQ4 | **For a stranger too**: no repository of ours and no game. **Look around with no PC** opens a made-up house, which a store's reviewer needs as well | A |

### What the phone is given

| # | The choice | Whose |
| --- | --- | --- |
| SQ5 | **One summary, made by the tool kit**, from reports its manifest marks `reads`: what needs the person, sessions, the line, the night, the PC. The phone can ask for that and for nothing else | A |
| SQ6 | **It has a fixed size at most, a version and a time.** Too much is cut in words ("and 14 more"), never silently | A |
| SQ7 | **No paths, no file contents, no conversation**, not even Its last words. Names of sessions and projects, and the words of a question, do go: the switch says so first | A |
| SQ8 | A phone older or newer than the PC shows what both know, and says which of the two to update | A |

### Pairing

| # | The choice | Whose |
| --- | --- | --- |
| SQ9 | **Its own row in Going online, starting off** | A |
| SQ10 | The PC shows a square code, good once and for two minutes. The phone reads it, **both show the same four words**, and the person says yes at the PC. The code can be typed instead | A |
| SQ11 | **Each phone has a key of its own**, made on the phone and kept in its key store. There is no password that opens the door if copied | A |
| SQ12 | The PC lists each phone: its name, when it was paired and last seen, and **Remove**, which works at once and needs no phone. Turning the row off shuts every phone out and keeps the list | A |
| SQ13 | **A phone paired but never used for 60 days is let go**, in words on Home | A |
| SQ14 | The PC opens no port to the internet and serves no web page, so no page in a browser can speak to it | A |

### Answering a question

| # | The choice | Whose |
| --- | --- | --- |
| SQ15 | **Only while the phone is unlocked**, by its own lock. A setting asks for a finger or face at each answer | A |
| SQ16 | **Two taps**: one chooses, one sends, at another place on the screen | A |
| SQ17 | **An answer carries a print of the question.** The PC refuses it, with the reason, if the question changed, is gone, or a session acted on it already | A |
| SQ18 | **The later answer stands**, wherever it was given | A |
| SQ19 | With no way home it **waits on the phone** and says "Not at your PC yet". After a day of waiting it asks once more before it goes | A |
| SQ20 | It can be changed until a session acts | A |
| SQ21 | The PC keeps **which phone** gave an answer, and Decisions shows it. The kit's record gains one optional field | A |
| SQ22 | **A question that starts work, or cannot be undone, is answered only at the PC** [O]. The phone shows it whole, with "Only at your PC" where the buttons would be. The session that writes a question says which kind it is; **one that does not say counts as starting work**, so a forgotten mark can never let a go through. The PC refuses such an answer too, whatever the phone sends | O, A |
| SQ23 | **An answer from the phone does not end being away.** The person still is | A |
| SQ36 | **What happens to a session's question while you are away is a setting** [O], *While I'm away, with a phone*: **Turned back to Decisions** (the start, as today), or **Held for** 5, 15, 30 or 60 minutes, then turned back. Only a matter of taste is held: a go could not be answered from the phone, so it is turned back at once | O, A |

### When the PC is not there

| # | The choice | Whose |
| --- | --- | --- |
| SQ24 | "Last heard from at 2:02 pm, 23 minutes ago. It may be asleep, off, without power or offline." It says asleep or shut down **only if the PC said so first** | A |
| SQ25 | What is shown stays, under a line saying how old it is | A |
| SQ26 | **The sealed note** [O]: the same summary, locked on the PC so only paired phones can open it, left in a folder the person owns. It is read only: no answer travels by it, so nothing in that storage can order the PC about | A |
| SQ27 | The app tries the ways home in turn: same Wi-Fi, Tailscale, the relay, the sealed note. The person switches each on or off. The screen names the one in use | A |

### Staying by the clock

| # | The choice | Whose |
| --- | --- | --- |
| SQ28 | **Closing the window** is a setting that starts at staying by the clock [O]. The window and its memory go; the host stays. The first close says so and offers the other. A phone is no condition: it is useful alone | O, A |
| SQ29 | **A waiting update installs from the clock** when no window is open, nothing is running and no phone is mid-answer, then starts again by the clock | A |
| SQ30 | **Starting with Windows is another setting, starting off.** Without it, a PC back from a power cut stays silent, and the pairing screen says so | A |

### Notes to the phone

| # | The choice | Whose |
| --- | --- | --- |
| SQ31 | **A locked phone shows how many**, unless the person chooses names too, or only that something waits [O]. No button there answers | O, A |
| SQ32 | One note that is replaced, never a pile. Quiet hours are kept on the PC. Nothing needs you: no note, and the old one goes | A |
| SQ33 | **E-mail reaches a closed phone** [O]. The app also looks for itself, every 15 minutes at best. Whatever carries a note sees how many, never the words | O, A |

### The hand and the eye

| # | The choice | Whose |
| --- | --- | --- |
| SQ34 | **Buttons at least 56 px tall and 16 px apart.** Nothing needs a slide, a long hold or two fingers. Large text wraps and is never cut | A |
| SQ35 | **Our dragon says how the PC is**: awake, breathing fire at work, asleep, lost in mist when nobody knows. The night's sky is turned upright, from evening to morning | A |

## The seven screen lines (`rules/designs.md`)

| Line | How it is met |
| --- | --- |
| Named parts | Every screen and box has a heading |
| No colour alone | Each state has its picture and its words. Lanterns carry numbers |
| Figures whole, with time and unit | "41 of 64 GB"; every screen says how old it is |
| A step shows its answer | Choosing changes Send's own words; after it, one box says where the answer is and what happens next |
| One name for each thing | The PC's own page names, except where a word means nothing outside: "work that stopped", not "landing" |
| Keys shown | It is a touch screen. A keyboard joined to it can reach everything |
| An empty screen says what next | "Nothing needs you. You can put the phone away" |

## The risk

**High** [A]: a door from outside into a PC. So it starts off, by the shared rule. The person can lose their privacy (names and questions read by
whoever holds the phone), or have a matter of taste answered for them. They would see it: each answer is on Decisions with the phone's name. It can never delete, install, publish, approve a permission or run a command, since the PC
knows no such order from a phone.

## Thought through ahead

- **A lost phone**: Remove at the PC. Until then a thief needs the phone's own lock. What it last saw goes at its next word from the PC.
- **A power cut**: the phone says "no word", and why it might be. It never says "asleep".
- **Two phones, or two PCs**: a phone may be paired with several PCs, one shown at a time. Several people on one PC is not designed.
- **A clock set wrong on the phone**: the PC judges an answer's age by when it last gave the phone its time.
- **The relay's makers close, or ask for money**: the other three ways home still work.
- **macOS and Linux PCs**: the summary and the door are the same; the clock area differs, and some Linux desktops have none.

## What the building would change elsewhere

**None of these is changed now.** With slice sq-s4 or sq-s6, in the same commit:

- [privacy.md](privacy.md): "The Companion collects nothing about you and sends nothing about you by itself." A paired phone is sent the summary, so
  this gains its third exception, and the table a row.
- `AGENTS.md`: "Nothing is ever sent about the person by itself", with its list of exceptions; and "What the program may do", a line for the
  phone's two orders, *give me the summary* and *here is an answer*.
- `companion_core::online::KINDS`, the window's words and the Guide's Going online entry, together, as that file asks.
- phobos-modkit's `decisions`: the optional name of the phone on an answer, and on a card what kind of question it is (SQ22).
- phobos-modkit's `away judge`: holding a question for a while (SQ36). Claude Code gives a hook a time limit, so the trial of that comes first.

## Slices

| Slice | What | After |
| --- | --- | --- |
| **sq-s1** | **A trial, thrown away after**: a bare Android app reaches this PC by relay, Tailscale and Wi-Fi, on mobile data. Does a note from the PC wake a sleeping phone? | |
| **sq-s2** | The kit's phone summary (SQ5 to SQ8) | |
| **sq-s3** | Staying by the clock, with updates (SQ28 to SQ30) | |
| **sq-s4** | The door and pairing (SQ9 to SQ14, SQ27) | s1, s2, s3 |
| **sq-s5** | The Android app: four screens, look only (SQ1 to SQ4, SQ24, SQ25, SQ34, SQ35) | s4 |
| **sq-s6** | Answering Decisions (SQ15 to SQ23) | s5 |
| **sq-s7** | Notes to the phone: **s7.1 by e-mail** ([its record](notes-by-mail.md)), needing nothing before it; s7.2 by the app itself (SQ31 to SQ33) | s7.2: s5 |
| **sq-s8** | The sealed note (SQ26) | s5 |
| **sq-s9** | Handing it out: a signed file on GitHub, Google's registration, the Guide. First, the relay's makers are asked | s6 |

**Sketches**: sq-s10 the iPhone, looked at again after March 2027; sq-s11 a dragon for the home screen; sq-s12 a few presses and a message to a session; sq-s13 **Open in Claude**,
and "send to my phone" as a second choice while away.
**For sq-s12**, from the session that built messages: keep the sender as "the person" and add a field for where it came from, and change the
words a session is told, which say it was left "at this PC" ([starting-and-speaking-research.md](starting-and-speaking-research.md) is its research).

**Waiting for the owner**: each slice's go, and, before sq-s1, a yes to installing Rust's Android parts and Android platform 36 on the PC. **The
key that signs the Android app is made and held by the owner alone**, as with the updates' key.
