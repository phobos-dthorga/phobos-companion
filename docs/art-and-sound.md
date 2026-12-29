# D'thorga Art and Sound: pictures and sounds, asked for and put in from the Companion

**Status (17 Dec 2026):** slices 1 to 3 are built (Companion 0.143.0, the tool kit 1.176.0, the plugin's own 1.0.0, and phobos-rimworld's art
program), and **the queue and tries set when planned** (the plugin's 1.1.0, the owner's request of 17 Dec 2026). No paid request was sent in
making it. Slices 4 and 5 wait for the owner's go. The plugin is
[`own-plugins/art-and-sound`](../own-plugins/art-and-sound). "Let's go ahead with Steps #1 through #3" (the owner, 4 Dec 2026).

## In four lines

- **You ask for a picture or a sound**: one a session already wrote the request for, or your own in plain words.
- **You see the whole request and the most it can cost**, say yes, and the tries come to the **Picks** page, cut out as they would be in the game.
- **You pick one, and a press puts it in the mod**, with its record. You can put it back.
- **The plugin knows no game.** Each repository has one small file that says how its art is made.

## Read this first (gotchas)

- **It spends money only after a yes, and never by itself.** A queue is one job under one yes, its requests asked one after the other. The price is the Companion's own sum, shown in the yes.
- **Only pictures from folders the repository names are ever sent to a service.** The game's own pictures and other authors' must never be in one.
- **It commits nothing.** Files it adds are changes in your repository, as if you had put them there. A session commits them, and takes the
  originals to the art branches as now.
- **The repository's own program does the cutting, the checks and the record.** The plugin never has a second way of exporting. **You let each
  repository's program run once**, on the page, before it ever does.
- **Something new shows nowhere in the game until a session uses it.** A picture or sound in place of one that is there shows after your next
  build and install.
- **Nothing made today stops working.** Sessions can go on running requests as they do.

## Owner's answers (4 Dec 2026, by question card)

| Question | Options put | Answer |
| --- | --- | --- |
| What should it let you do? | **Both: theirs and your own** (the lean). **Only run what sessions wrote**. **Only ask for your own** | **Both** |
| Who makes them, in the first version? | **Paid first, your card next** (the lean). **Both from the start**. **Your own card first** | **Paid first, your card next** |
| What happens after a pick? | **A press puts it in the mod** (the lean). **It waits for a session, as now** | **A press puts it in the mod** |
| Where does it live, and for whom? | **In the open, for any game** (the lean). **Private, only yours**. **Private first, open later** | **In the open, for any game** |
| Which OpenAI model draws from now on? (asked on the Decisions page, answered in the session) | **One request drawn by all three, and picked by eye** (the lean). **GPT Image 2 until it ends**. **fal's Nano Banana Pro for all** | "Whichever one you suggest we should migrate towards, after deducing that it's a good fit, of course": **GPT Image 2.6 Sunburst** ([why](#why-gpt-image-26-sunburst)) |
| Who makes the sounds? (the same) | **Your own card** (the lean). **ElevenLabs, kept out of public repositories**. **Both** | "My own system, it's cheap and easy enough to do": **their own computer, on the processor** |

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
| **Ready to go in** | Each answered pick: its picture, the file it would become, and **Put it in…**, or why a session must do it. Shown only when there are any, and Home says so too |
| **Waiting to be made** | Requests sessions wrote that nobody has run: what it is, what it is for, the style, and **how many to choose from, which you set there** (1 to 8). **Plan it…**, **Add to the queue**, or **Change it first** |
| **The queue** | Requests to be made one after the other (17 Dec 2026, the owner: "You should be able to queue up multiple requests, which run one after the other"): each with its own number of tries to change, **Sooner**, **Later** and **Take it out**. **Plan all…** plans them as one job, so you read one plan and say yes once. Kept in the plugin's own folder until each is made, 12 at most. While a job of the plugin is at work it waits, so jobs never run side by side |
| **Ask for your own** | Its name; which style, as large buttons; what it is, in your words; in place of one that is there, or new for a mod. Then the whole request as it would be sent, in a box you can edit. **Plan it…**, **Add to the queue**, or **Keep it for later** |
| **What was made** | The newest, and **Ask again** with a place to say what was wrong. What each cost is in Settings, under What plugins did |

**Your own words become a full request without any AI**: the style's opening (how the camera looks), then what you wrote, then the style's
ending (the look, and what must not be in it). It is the wording your sessions learnt over hundreds of pictures, kept once in the repository.

## What a repository keeps: `config/art.json`

The smallest whole one, for pictures, is [`examples/repository-with-art`](../examples/repository-with-art). phobos-rimworld's is the full one.

| Field | What it is |
| --- | --- |
| `schemaVersion` | 1 |
| `program` | One Python program of the repository's own, by its path in it. **It runs only once you let it**, and another program in its place asks again |
| `send` | Folders whose pictures may be sent to a service. **Nothing else ever is**: the plugin holds to it whatever the program says |
| `sets` | The mods a new one may be for, each an `id` and a `title`; the rest of each is the program's own |
| `styles` | What can be asked for, below |
| `waiting` | Requests a session left for you. The program reads them, so their form is the repository's own |

A style has an `id`, a `title`, a `help` line and a `kind` (`picture` or `sound`). **A picture's**: `with` (who draws it, as [plugin-authors.md](plugin-authors.md#asking-ai-services)
names them), `quality`, `width` and `height` as it is asked for, `pixels` as it would be in the game, `tries`, and `go_by`, each a `path` and its `role`. **A
sound's**: `seconds`, `tries` and `loop`. Both: `before` and `after`, the words round yours (`{seconds}` becomes the length). **One with `waits`** can't be asked for yet, and
says those words.

### The program's six verbs

It is started as `python <program> <verb>` in the repository, with a question as JSON on standard input, and answers in JSON on standard output.
`{"problem": "…"}` refuses, in words for the person. It may say how far it is, as [a plugin does](plugin-authors.md). **It never writes into the
repository**: what belongs there goes under `out`, at its own path, and the Companion puts it in place and can put it back.

| Verb | Asked with | Answers |
| --- | --- | --- |
| `look` | nothing | `waiting`, the requests left; `places`, what a new one could take the place of (`kind`, `id`, `path`, `title`, a picture's `width` and `height`); `makers`, who can draw (`id`, `title`) |
| `plan` | `ask`: what the page was told, with `key` for one left waiting or `again` for one asked before. **Its `tries` is the person's, for one left waiting too**: make that many (the program's own limit, at most 8), with numbers never used before. A queue asks `plan` once for each, in order, before anything is written | `does`, `minutes`, `files` (every file it would add), `tries` (their numbers), `pick` (`id`, `title`), `ask` (what is sent: `with`, `quality`, `prompt`, `width`, `height`, `go_by`) and `own`, given back to it later. **It changes nothing** |
| `made` | `plan` (that `own`), `answers` (each `try` with a `path` or a `problem`), `out`, `show` | In a queue, each is asked in turn with the same `out`: **a file an earlier one wrote there is the one to change**, as two requests of one file both change it. The originals and records under `out`; each try as it would ship under `show`. Answers `said`, `tries` (`id`, `label`, `note`, `file` and `also`, each in `show`), `inUse`, `slot`, `context` |
| `sounds` | `plan`, `out`, `show` | The same for sounds, which it makes itself |
| `ready` | `picks`: those you answered (`id`, `kind`, `title`, `try`, `path`, `slot`, `from`) | For each, `can`, `why_not`, `files` (exactly those it becomes) and `goes` (the one that counts) |
| `put` | those `picks`, `out` | Those files under `out`, and `said` |

**What phobos-rimworld's does** (`scripts/art/bench.py`), each with the tools a session uses:

- **A picture**: the background AI's look, on the processor; the cut-out at its game size; the count of loose specks; the original as it was
  drawn beside it. Put in, it must come out as the very picture you picked, pixel by pixel, or it is refused.
- **A sound**: made by the small model on the processor, beside the game, in about half a minute each; every try at one loudness, with **a copy
  whose high notes are moved down**, its picture, and a note of any whine. Put in, it is levelled against the game's own sounds and refused for what the
  export always refused.
- **What a press can't put in says so**: a vehicle's sides, what needs paint, one whose original isn't on this PC.

## Why GPT Image 2.6 Sunburst

The agent's pick, 4 Dec 2026, which the owner asked for. **The owner's eye on the first picture decides.**

| | |
| --- | --- |
| **GPT Image 2 ends** | 10 February 2027 |
| **Same way of asking** | The same sizes, qualities and pictures to go by, so the wording learnt over 395 requests carries over |
| **Over Flare** | OpenAI names both as replacements, at the same prices, and Sunburst for "where editing precision matters most". Yours are nearly always drawn after pictures to go by. Flare is a press away |
| **Over Nano Banana Pro** | It stays a press away. Its look is not the one most of your art has |
| **What isn't known** | Its look beside your art, and what it really costs: nothing was drawn. OpenAI doesn't say how much each quality writes, so the plan's "most" is high |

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

| Slice | Holds | State |
| --- | --- | --- |
| **1. Pictures** | The page, the waiting requests, your own words, the plan, and the tries on Picks. `config/art.json` and the program in phobos-rimworld | Built, 0.143.0 |
| **2. Put it in** | **Ready to go in**, its note on Home, and the record. Then the whole way works for pictures | Built, 0.143.0 |
| **3. Sounds** | The same for sounds, with what your listening page gives: each copy at one loudness, the **lowered copy** with the high notes moved down, the picture of the sound, and the flags for what an ear may miss | Built, 0.143.0 |
| **4. Your own card** | Requests for your graphics card, run by `art-run.py` with its stop time and its watch for the game, for icons and longer sounds. Off until a time is chosen | Waits |
| **5. Help with the words** | **Word it for me**: a model you chose turns your line into the request, by the rules sessions learnt (plain shapes, not the machine's name). Free with a model on your own computer | Waits |

**Not in any slice:** vehicles' other sides, their paint, and parts laid on them. Those need a session's eye at each step.

## What the Companion gained for it (0.143.0)

Each is game-free and for any plugin.

| What | Where |
| --- | --- |
| A note on Home may open one of the plugin's own pages | `page` in a note |
| What a plugin's last job came to stands on its page, with **Choose on Picks** | Every plugin's page |
| A try may have other files beside it, to look at or hear: a lowered copy, a sound's picture, the original | `also` in a try, on Picks |
| A pick offered again waits for a new answer | The tool kit's `picks offer` |
| A file a plugin puts in a repository may be 15 folders deep | It was 7 |

## Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **The name: D'thorga Art and Sound** | The brand's rule: D'thorga and a plain word for what it does |
| **It lives in phobos-companion, in a folder of its own**, beside the examples | Agents can't create a repository. It can move to one of its own later |
| **The styles, wording and reference pictures stay in each repository** | They are that game's, and already there |
| **One program for each repository, with six verbs**, where the design had two commands. You let it run once, and the plugin runs no other | One place to look at, and to say yes to. It has to run before a plan too, to say what waits and what a pick becomes |
| **What something cost is in Settings**, not in the plugin's own list | Only the Companion knows it |
| **Your drafts are kept in the plugin's own folder**, never in a repository | A half-written idea is no change to a mod |
| **Two tries for a picture unless the style says otherwise** | What phobos-rimworld's rule for paid pictures says |
| **It asks to: know your repositories, change them, keep a folder, ask AI services, and run Python** | Nothing else. It never goes online itself |

## Open

Nothing waits for an answer.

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
your own card have no such limit ([phobos-rimworld's record](https://github.com/phobos-dthorga/phobos-rimworld/blob/main/docs/development/art-and-sound/sound-generation.md)).

**What a next game needs:** a `config/art.json` and a program with the six verbs; [the example](../examples/repository-with-art) is about 120 lines. Ostranauts has
its own export programs already, so its program is a thin one; Kenshi has none yet.
