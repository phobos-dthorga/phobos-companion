# Texts: is what your players read true, worth saying and plain?

**Status (1 Jan 2027):** **built** in the Companion 0.146.0, on phobos-modkit 1.178.0 to 1.179.2 (`words`); Home and the page list
count what waits since 0.253.0. The rest of [What comes next](#what-comes-next) waits for the owner's word.

**The owner's request** (5 Dec 2026): "Perhaps we can add a new feature to Companion as well (maybe as a plugin?) where translatable strings
are verified for their accuracy, notability, etc."

## Read this first (gotchas)

- **A program cannot say that a text is true.** It finds each text, puts the code or data that decides it beside it, and points at what
  looks wrong. A person, or an agent session, reads and answers.
- **An answer is for the words and the code that were read.** When either changes, the text is asked about again by itself.
- **Nothing in a repository changes on a press.** An answer is kept in the Companion's own folder, as picks and decisions are. A session puts
  the text right, in a commit of its own.
- **Only the language the mods are written in is read.** Translations are not compared with it yet.
- **There are far too many to read them all.** The page is for the worst first, a few at a time, never for reaching the end.

## What the command does today

phobos-modkit's `docs/words.md` has it whole. In short:

| Report | What it gives |
| --- | --- |
| `words summary` | How many texts there are, how they stand, and what was seen in them |
| `words list` | The texts most worth looking at: the doubted first, then the changed, then those in which the most was seen |
| `words show` | One text, what was seen in it, the code or data that shows whether it is true, and what was said of it |
| `words judge` | Keeps one answer to the three questions, with a note |

**The three questions:** is it **true** (the owner's "accuracy"), is it **worth** saying there ("notability"), and is it **plain** to somebody
who knows none of our words? Each is answered yes, no or unsure.

**First runs on two games' repositories, 5 Dec 2026:**

| | phobos-rimworld | phobos-ostranauts |
| --- | --- | --- |
| Texts | 13,162 | 4,965 |
| Nothing asks for it any more | 8, all taken out since | 1, not looked into |
| Quotes a button or setting that is not there | 4, all put right since | not looked into |
| States a figure that nothing shown beside it has | 264 | not looked into |
| Judged so far | 2 | 0 |

- **It already paid for itself once**: eight texts that nothing used, a Medical setting that named the game's choices wrongly, and eleven texts
  that held our own working notes are put right in phobos-rimworld (Framework 0.456.3, Radio 0.206.1, Medical 0.46.1, Patches 0.57.1).

## The page

**Texts** (**Shift + T**), under Code, for the game chosen. One text is open at a time, as on Picks.

| Part | What it has |
| --- | --- |
| At the top | Which texts: to look at, doubted or changed since (0.253.0), wrong and waiting to be put right, read, or every one, each with how many. Then what was seen in them, a folder, and words to search for |
| On the left | The texts, the ones most worth looking at first, 50 at a time and 500 at most. Each with its beginning, what was seen in it and how it stands |
| On the right | The text as a player reads it, what was seen in it, the three questions with a note, the code or data that decides it, and what was said of it before |

- **One press says that nothing is wrong** (**Y**), and the next text opens. **J** and **K** step. What is chosen and typed for a text waits
  until it is kept, so that looking at another loses nothing.
- **A no is work for a session, and the page says so.** Such texts stand under "Wrong, to be put right", and `words list --state wrong` is
  where a session starts. Once the text changes, it is asked about again, so the owner sees the new words.
- **An answer names the words that were read.** If the text has changed since the page read it, the kit refuses the answer and says why.
- **Ask a session, or the AI**, sends one text with its proof. The answer is advice: it never becomes a judgement by itself.
- **No "all of these are fine" button.** A yes always means that somebody read that text.

| How | Where |
| --- | --- |
| The host | `texts_page.rs`: `texts_list` (the kit's `words list`, only while the manifest calls it `reads`) and `judge_text` (`words judge --by owner`, only on a press, while it calls it `writes`) |
| The window | `src/lib/texts/`. The answer just kept is shown without reading every text again |
| What it writes | One line in `words/<repository>.jsonl` in the Companion's own folder, which the records backup copies whole |

**Speed, measured on the owner's PC:** about 2 seconds for phobos-rimworld on 5 Dec 2026, when it had 13,162 texts, and about 5 on
1 Jan 2027, when it had 27,841. So the page shows its last answer at once, and its first reading is made ahead.

## How many want a look (0.253.0)

**Home says it under Needs you, and the page list has the number beside Texts.** Home's button opens the page on those texts.

- **Counted**: the texts somebody doubted, and those answered once whose words or code changed since. On 1 Jan 2027 that was 6 and 216
  of phobos-rimworld's 27,841.
- **Never counted**: the texts nobody has read (26,587), which would bury the rest, and those called wrong, which are a session's work.
- **Nothing shows at none**, or where a game's texts cannot be read.
- **It costs Home nothing.** The number comes from the page's own opening question: first its last answer, then a reading made ahead,
  one repository at a time, behind everything a page asks. Keeping an answer on the page brings the number down at once.

| How | Where |
| --- | --- |
| The count | `shell/waiting.svelte.ts` (`scanTexts`, `heardTexts`); `texts/again.svelte.ts` holds it for each game |
| Home's line | `texts/TextsNote.svelte`, to `show=again` of the page ([cross-links.md](cross-links.md)) |

## What a new behaviour must answer

| Question | Answer |
| --- | --- |
| What does it let the person do? | Read what their players read, beside what the mod does, and say what is wrong in a press or two |
| What does it stop? | A text that describes how something worked three versions ago, with nobody the wiser |
| How does it change the way they work? | Texts are looked at when they change, not when a player complains |
| What outside it notices? | The session that puts the text right, and Home and the page list, which count what wants another look |

**Risk: low.** It reads, and writes one line at a time into the Companion's own folder. No setting is needed to switch it off.

## A page of its own, or a plugin?

The owner asked "maybe as a plugin?". What [plugins.md](plugins.md) and [plugin-abilities.md](plugin-abilities.md) allow today decides much of it:

| | Built into the Companion | As a plugin |
| --- | --- | --- |
| Keeping an answer | One press, as on Picks and Decisions | A plugin's reports may only read. Each answer would be a **job**, whose plan is shown and needs a yes: two more presses for every text |
| Sessions read the answers | Yes, `words list` already does | Only if the plugin hands them to the command, through that same job |
| In the records backup | Already: the answers stand in the Companion's own folder, which is copied whole | What a plugin keeps is not |
| Showing the code | On the page itself, with its file and line. The code viewer cannot open a file at a line yet, for either | The same |
| Somebody who does not want it | Has one more page in the menu | Does not install it |
| Can be had today | With the next version | Behind the full warning, until the owner has made the plugin key |

**Built in** was the agent's lean, and the owner's choice. The checking is in the kit already, for any game, and nothing of it is the owner's own. A plugin suits what only
some people want, or what one person made for themselves; this is the same kind of page as Picks.

## The owner's answers (5 Dec 2026, by card)

| # | Question | Offered | The owner chose |
| --- | --- | --- | --- |
| W1 | Where should checking the players' texts live? | **A page in Companion** (the lean); a plugin; no page, sessions use the command | A page in Companion |
| W2 | Who reads the texts first? | **Sessions, as they touch them** (the lean); sessions, the worst in one go; the owner first | Sessions, as they touch them. Now a shared rule: phobos-modkit `rules/words.md`, with `words list --shown-by PATH` to find the texts a changed file decides |

## What comes next

Each slice is its own version and waits for the owner's word.

| Slice | What | Needs |
| --- | --- | --- |
| 1 | The page: the list, one text with its proof, the answer | **Built**, 0.146.0 |
| 2 | The rest of the Companion knows: Home counts what waits (**built**, 0.253.0), and the code viewer says that a changed line decides a judged text (to come) | The kit's `list --shown-by`, which is there |
| 3 | **The same words said many times, judged once.** Several vehicles share one sentence today, and each is asked about by itself | A choice: the same words can be true of one thing and wrong of another |
| 4 | **Translations compared with the language they are from**: missing, left over, a placeholder lost, older than the text it is from | Work in the kit first. Our mods have no translations today, so this waits until one has |

## What a next game needs

One file in the kit, `games/<game>/words.json`, which says where that game's texts are and how they are read. RimWorld and Ostranauts have
theirs. A game that keeps its words another way (Project Zomboid's Lua tables) needs a new way of reading in the kit, with a test. **The page
says so in words when a game has no such file**, as the other pages do.

## Who chose what

- **The owner's**: that texts are checked for accuracy, notability "etc.", that it is a page in the Companion, and that sessions read texts as they
  touch them.
- **The agent's, to revise**: the third question (plain), yes, no and unsure, that the owner's answer outweighs every session's, that a session
  must name the line it read, everything under [The page](#the-page) and [How many want a look](#how-many-want-a-look-02530), the name Texts, **Shift + T**, **Y**, 50 texts at a time,
  folders by their first two, and the order of the slices.
