# D'thorga Art and Sound: pictures and sounds, asked for and put in from the Companion (design, 4 Dec 2026)

**Status (4 Dec 2026):** a design. Nothing of it is built. It is the first plugin of the owner's own, and stands on jobs
([plugin-abilities.md](plugin-abilities.md)) and on [an AI service asked through the Companion](plugin-abilities.md#an-ai-service-asked-through-the-companion-built-01420)
(0.142.0). "Let's design the art and sound plugin next" (the owner, 4 Dec 2026).

## In four lines

- **You ask for a picture or a sound**: one a session already wrote the request for, or your own in plain words.
- **You see the whole request and the most it can cost**, say yes, and the tries come to the **Picks** page, cut out as they would be in the game.
- **You pick one, and a press puts it in the mod**, with its record. You can put it back.
- **The plugin knows no game.** Each repository has one small file that says how its art is made.

## Read this first (gotchas)

- **It spends money only after a yes, one job at a time, and never by itself.** The price is the Companion's own sum, shown in the yes.
- **Only pictures from folders the repository names are ever sent to a service.** The game's own pictures and other authors' must never be in one.
- **It commits nothing.** Files it adds are changes in your repository, as if you had put them there. A session commits them, and takes the
  originals to the art branches as now.
- **The repository's own programs do the cutting, the checks and the record.** The plugin never has a second way of exporting.
- **Nothing made today stops working.** Sessions can go on running requests as they do.

## Owner's answers (4 Dec 2026, by question card)

| Question | Options put | Answer |
| --- | --- | --- |
| What should it let you do? | **Both: theirs and your own** (the lean). **Only run what sessions wrote**. **Only ask for your own** | **Both** |
| Who makes them, in the first version? | **Paid first, your card next** (the lean). **Both from the start**. **Your own card first** | **Paid first, your card next** |
| What happens after a pick? | **A press puts it in the mod** (the lean). **It waits for a session, as now** | **A press puts it in the mod** |
| Where does it live, and for whom? | **In the open, for any game** (the lean). **Private, only yours**. **Private first, open later** | **In the open, for any game** |

## The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have a picture or sound made, choose it and see it in the game, with no agent session and no terminal |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | An idea in the evening can be in the game the same evening. Sessions write requests and no longer have to be there to run them |
| What outside itself notices? | The Picks page, Home (a pick that is ready to go in), the repository's own changes, and the month's sum in Settings |

**Risk: high**, the agent's proposal: it spends money and puts files in repositories. So it starts off, as every plugin does, and each job
waits for its own yes.

## From an idea to the game

```mermaid
flowchart TD
    theirs["A request a session wrote, waiting"] --> read["You read it, and change it if you like"]
    own["Your own words, and a style you choose"] --> full["The plugin puts them into the repository's own wording"] --> read
    read --> plan["Plan: every word, the pictures sent, the most it costs"]
    plan -->|"No"| kept["Kept as a draft; nothing spent"]
    plan -->|"Yes"| made["The Companion asks the service; the originals are kept"]
    made --> cut["The repository's own program cuts each try out, as it would ship"]
    cut --> picks["The Picks page"]
    picks -->|"None of these"| again["Back to the request, with what was wrong"]
    picks -->|"You pick one"| put["Put it in: the plan names the one file, and says if it replaces one"]
    put -->|"Yes"| game["In the mod, with its record"]
```

## Its page

One page, **Art and sound**, under **Plugins** in the page list. Four parts, top to bottom, all by keyboard.

| Part | What is there |
| --- | --- |
| **Ready to go in** | Each answered pick: its picture, the file it would become, and **Put it in…**. Shown only when there are any, and Home says so too |
| **Waiting to be made** | Requests sessions wrote that nobody has run: what it is, what it is for, the style, how many tries. **Plan it…**, or **Change it first** |
| **Ask for your own** | What it is, in your words; which style, as large buttons; its name; which mod it goes in. Then the whole request as it would be sent, in a box you can edit. **Plan it…** |
| **What was made** | The newest, with what each cost, and **Ask again** with a place to say what was wrong |

**Your own words become a full request without any AI**: the style's opening (how the camera looks), then what you wrote, then the style's
ending (the look, and what must not be in it). It is the wording your sessions learnt over hundreds of pictures, kept once in the repository.

## What a repository keeps: `config/art.json`

| Field | What it is |
| --- | --- |
| `send` | Folders whose pictures may be sent to a service. **Nothing else ever is** |
| `waiting` | Request files a session wrote for you to run. One is no longer shown once its tries are there |
| `styles` | Each a `title` (A thing in the game world; A button; A vehicle seen from above), what makes it (`with`), its size and quality, how many tries, the words before and after yours, the pictures to go by with what each is for, and where such a picture goes |
| `sounds` | The same for sounds: their longest length, whether they go round and round, and the sound of the game's they sit beside |
| `commands` | Two programs of the repository's own: **show** (from an original to a try as it would ship) and **put in** (from a picked try to the files it becomes, with the record) |

A command gets a JSON question on standard input and an empty folder, and leaves its files there. **It never writes into the repository
itself**: the Companion puts the planned files in place, keeps what they replace, and can put them back.

For phobos-rimworld both commands are thin: `show` is what `review_cards.py` does (the background AI's look on the processor, `export_sprite.py`, the
edge check), and `put in` is what `ship_picks.py` does, each taught to write where it is told.

## Your art rules, and where each is kept

| Rule (phobos-rimworld, `assets/AGENTS.md`) | How |
| --- | --- |
| Only our own art is ever uploaded | `send`, and every picture sent is shown in the plan |
| A dry run and a cap before any paid run | The plan is the dry run. The yes names the cap |
| Every picture made is kept as it was made, with its record | The originals and a record beside each (words, service, model, size, cost, day, hashes) are files of the plan, in the request's own `generated` folder. A session takes them to the art branches |
| One picture before a family | Each request is a job of its own. Several at once only when you tick them |
| One correction for a fault, then another way | **Ask again** counts them, and after one says so |
| The AI looks at the background of every picture; loose specks are found | The `show` command, as now |
| What is in the game world is paid, icons and sounds are made on your card | Each style names what makes it. Until slice 4 the second kind says it waits for that |
| An approved pick stays | A file that would be replaced is named first in the plan, and is put back with a press |
| Judged as the game shows it | The try on Picks is the very file that would ship, on the game's own grounds |

## Slices

Each is a version of its own that works by itself, and waits for the owner's go.

| Slice | Holds |
| --- | --- |
| **1. Pictures** | The page, the waiting requests, your own words, the plan, and the tries on Picks. `config/art.json` and the **show** command in phobos-rimworld |
| **2. Put it in** | **Ready to go in**, its note on Home, the **put in** command and the record. Then the whole way works for pictures |
| **3. Sounds** | The same for sounds, with what your listening page gives: each copy at one loudness, the **lowered copy** with the high notes moved down, the picture of the sound, and the flags for what an ear may miss |
| **4. Your own card** | Requests for your graphics card, run by `art-run.py` with its stop time and its watch for the game, for icons and sounds. Off until a time is chosen |
| **5. Help with the words** | **Word it for me**: a model you chose turns your line into the request, by the rules sessions learnt (plain shapes, not the machine's name). Free with a model on your own computer |

**Not in any slice:** vehicles' other sides, their paint, and parts laid on them. Those need a session's eye at each step.

## What the Companion needs for it

| What | Slice |
| --- | --- |
| A note on Home that opens the plugin's own page. Today it opens nothing | 2 |
| A way for a plugin's page to open **Picks** | 1 |
| Sounds' extra copies (lowered, its picture) beside a try on Picks | 3 |

Each is game-free and for any plugin.

## Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **The name: D'thorga Art and Sound** | The brand's rule: D'thorga and a plain word for what it does |
| **It lives in phobos-companion, in a folder of its own**, beside the examples | Agents can't create a repository. It can move to one of its own later |
| **The styles, wording and reference pictures stay in each repository** | They are that game's, and already there |
| **The plan names the repository's two programs**, and the plugin runs no other, and only after a yes | They are your repository's own, as when a session runs them |
| **Your drafts are kept in the plugin's own folder**, never in a repository | A half-written idea is no change to a mod |
| **Two tries for a picture unless the style says otherwise** | What phobos-rimworld's rule for paid pictures says |
| **It asks to: know your repositories, change them, keep a folder, ask AI services, and run Python** | Nothing else. It never goes online itself |

## Open, for the owner

Both are on the Decisions page (`config/decisions.json`).

- **Which OpenAI model draws from now on?** (`art-openai-model`) GPT Image 2 ends on 10 February 2027, and 395 of phobos-rimworld's requests were
  for OpenAI. The lean: have one request drawn by the two newer models and by GPT Image 2, side by side on Picks, and pick by eye. It spends a
  little, with the most shown in the plan before the yes.
- **Who makes the sounds?** (`art-sounds-maker`) The lean: your own card, so slice 4 comes before slice 3, and ElevenLabs is left out. See below.

### ElevenLabs' terms, as read on 4 Dec 2026

Its [sound effects terms](https://elevenlabs.io/sound-effects-terms) and [terms of service](https://elevenlabs.io/terms-of-use), both last updated
9 October 2026. A reading, not legal advice; its help page on publishing could not be opened.

| Question | What they say |
| --- | --- |
| Sounds in a game's mod | Allowed when **combined with other material** |
| The same sounds as files anybody can take by themselves | **Not allowed**: not "as isolated audio files or samples", nor in a sound library |
| On the free plan | Non-commercial use only. "Commercial" is not explained |
| Naming them | Nothing found that asks for it |

**So a public repository is the trouble**: it offers each sound as a file of its own, and the art branches offer the originals too. Sounds made on
your own card have no such limit ([phobos-rimworld's record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/sound-generation.md)).

**What a next game needs:** a `config/art.json` and the two commands. Ostranauts has its own export programs already; Kenshi has none yet.
