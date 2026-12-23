# What plugins can do next: four more abilities (design, 4 Dec 2026)

**Status (4 Dec 2026):** all three slices are built, **not tested on screen**: slice 6, **jobs that wait for the person's yes** (0.139.0);
slice 7, **part of the Companion, and at work by itself** (0.140.0); and slice 8, **plugins without code** (0.141.0). After them,
**[an AI service asked through the Companion](#an-ai-service-asked-through-the-companion-built-01420)** (0.142.0), built too and not tested on
screen. What plugins are, how they are signed and how their pages are held is in [plugins.md](../plugins.md).

**The owner's request** (4 Dec 2026): "I want to expand on the plugin system, especially from past work in older repos where we have done
likewise."

## Read this first (gotchas)

- **A plan is the plugin's own word.** The Companion holds it to the files: it puts those in place itself, only those in the plan, and only
  when the whole job ended well. It can't hold a program running as the person to anything else, and **can't measure what a job costs**.
  No text may say more than that.
- **A yes is for one plan, once.** It is bound to the exact plugin file that made the plan, runs out after 30 minutes, and is refused when a
  file it would replace has changed since.
- **A job that fails or is stopped puts nothing in a repository.** Costly work should be kept in the plugin's own folder as it is made.
- **Closing a plugin's page ends its reports, never its job.** Closing the Companion ends jobs, and they are recorded as cut short.
- **The plan is shown by the Companion's window, never by the plugin's page**, and its yes can't be pressed for the first moment. Never let
  a page draw over it, press it, or learn more than yes or no.
- **The plan's form is read in two places**: `plugin_plan.rs` here and `check_plan` in the kit's `plugins/form.py`, held together by the
  kit's `fixtures/plugins/plans.json`. Change both.

- **Only `plugin_requests.rs` asks an AI service for a plugin**, only what the plan showed, and only after the yes. No key reaches a plugin or
  the window, and no text may call the price anything but the most the Companion can work out.
- **Prices are data with the day they were read** (`config/ai-makers.json`). Read the services' own pages again before changing that day.
- **What a plugin does by itself only reads**, and only once the person said how often. That choice is for what the plugin was when it was
  made: one that would need or run more stands still until the person chooses again.
- **The kit's `facts.py` and `form.py` read what slice 7 adds too**, held to the Companion by `facts.json` and `manifests.json` there.
- **A plugin's chart is worked out by the kit, never by the plugin**, and only from a report of the kit's that the Reports page offers for
  the same game. `plugin_data.rs` here and the kit's `plugins/parts.py` read its form, held together by `parts.json`.
- **A translation nobody signed leaves the words a person decides by in English** (`src/lib/i18n/protected.ts`). A new window that asks for
  a yes belongs in that list, and a test holds the windows it names to it.
- **Where a plugin says a game keeps its files is only ever read from.** The mod list pages write, so they go by the person's own list alone.

## What the older work had, and the Companion did not

Read on 4 Dec 2026 from the repositories' own documents; nothing was run.

| Ability | Where it was | What it was |
| --- | --- | --- |
| **Join the Companion's pages** | OnAir WyrmGrid (`protocol-v1.md`, `operational-planner.md`, ADR-0011, 0012, 0016) | A plugin gives facts; the host draws the map layers, charts and notifications |
| **Work by itself, with settings** | OnAir WyrmGrid (ADR-0021, 0022, 0026) | Starting by itself is off until chosen, and tied to the version approved. The host owns and draws its settings and how often it refreshes. One place lists every grant and decision |
| **Plugins without code** | Soviet Republic Observatory (`extensions/`, ADR-0005, 0006) | Packs of sums and charts from a short list of safe operations, and language packs |
| **Change things, with a yes** | Hoardmind (`modules.md`, ADR-0014) | One exact proposal that runs out, one approval for one run, and a record kept |

**Also noted, not planned:** a plugin page given a place among the Companion's own, and one settings file for each plugin (TesmioLoader).

## Owner's answers (4 Dec 2026, by question card)

| Question | Options put | Answer |
| --- | --- | --- |
| Which abilities? | **Join the Companion's pages**. **Work by itself, with settings**. **Plugins without code**. **Change things, with your yes** | **All four** |
| What first? | **What your art plugin needs** (the lean). **Plugins without code**. **Home, Atlas and charts** | **What your art plugin needs** |
| When does it ask you before changing something? | **Every time, shown whole** (the lean). **Every time for money, once for files**. **Once for each plugin** | **Every time, shown whole** |
| May a plugin work by itself? | **Off until you switch it on** (the lean). **On as soon as you allow the plugin**. **Never by itself** | **Off until you switch it on** |

| Slice | Holds | State |
| --- | --- | --- |
| **6** | Jobs that wait for a yes: files in repositories, picks, money | **Built, 0.139.0** |
| **7** | A plugin joins Home, the Atlas, charts and Picks; works by itself, with settings the Companion draws; and one place shows what each is allowed and what it did | **Built, 0.140.0** |
| **8** | Plugins without code: sums and charts, translations, and details of a game | **Built, 0.141.0** |

## Slice 6: jobs that wait for a yes (built, 0.139.0)

### The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have a plugin make something: pictures for a mod, a list kept in a repository, tries to choose between on Picks |
| What does it stop them doing? | Nothing. A plugin with no jobs is as before |
| How does it change the way they work? | Work that needed a terminal or an agent session becomes a press, a plan read through, and a yes |
| What outside itself notices? | The line under the top of the window on every page, the Picks page, the repository's own changes, and **What plugins did** in Settings |

**Risk: high**, the agent's proposal: a job may replace files and spend money. By the shared rule it starts off, and it does: a plugin
must be allowed to change things or spend money, by name and with its reason, and then **every single job waits for its own yes**. Files
replaced are kept and can be put back. Money spent can't be.

### From the press to the end

```mermaid
flowchart TD
    press["The person presses Plan, in Settings or in the plugin's page"] --> plan["The plugin's program runs: write plan"]
    plan --> read["The host reads the plan strictly"]
    read --> shown["The Companion shows all of it"]
    shown -->|"No, closed, or 30 minutes"| nothing["Nothing was done"]
    shown -->|"Yes, do this once"| same{"The same plugin file, and the files as they were?"}
    same -->|"No"| refused["Refused, with the reason"]
    same -->|"Yes"| work["The program runs: write do. It makes files in a folder of the job's own"]
    work -->|"Failed, stopped or out of time"| none["Nothing goes in a repository; it is recorded"]
    work -->|"Ended well"| put["The host puts the planned files in place, keeping those replaced, and offers the picks"]
    put --> record["What plugins did, where it can be put back"]
```

### What each part is

| Part | What it is |
| --- | --- |
| In `plugin.json` | A command's `jobs`, each with a `name` and a `title`, and `online` when it goes online. `asks.changes` and `asks.money`, each one line of why. A job may have neither, and then it can only fill the plugin's own folder |
| The program | Run as `<job> plan --json`, then `<job> do --json`, as any other tool is: own process, cleared environment, every file compared with the signed list first |
| The plan | What it would do in plain lines, the longest it may take, each file by repository and path, each pick, and the most it says it could cost. [plugin-authors.md](../plugin-authors.md) has the form |
| The dialog | `PlanDialog.svelte`, over whatever page is open. Files that would replace something come first |
| Putting in place | `plugin_jobs.rs`: plain files only, never through a link that leads out of the repository, each written beside and moved in. What it made and did not plan is left out and counted |
| Picks | Offered through the kit's `picks offer`, as a repository's own art tools do |
| The record | `plugins/jobs/jobs.json` in the program's folder, and the files replaced beside it |

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **A plan waits 30 minutes**, and one plan waits at a time | Long enough to read and think. A second plan would swap the words under the person's hand |
| **One job at a time for each plugin** | Two of one plugin's could want the same file |
| **A job is ended at the minutes its plan said**, up to a day | The yes was for that long |
| **Nothing goes in place unless the whole job ended well** | Half a set of pictures is harder to undo than none |
| **The newest 20 jobs can be put back; 200 are remembered** | Files replaced take room on the disk |
| **A file changed since the job is never put back over** | It is the person's own work by then |
| **Picks stay when a job is put back** | They may be answered already |
| **256 MB for one file** | Larger than any picture or sound a mod carries |
| **Yes can't be pressed for 1.2 seconds** | A press meant for the page under the dialog must never be a yes |
| **A plan said no to is not recorded** | Nothing was done |
| **The Companion hands a plugin no AI keys** | It never has handed one to anything but the service itself. Since 0.142.0 it [asks the service itself](#an-ai-service-asked-through-the-companion-built-01420) |
| **No new setting** | Each job already asks, and a plugin that asks for neither changes nor money has no such job |

**What a next game needs:** nothing. A job names repositories, whichever game they are for.

## Slice 7: part of the Companion, and at work by itself (built, 0.140.0)

The owner, 4 Dec 2026: "you are welcome to go ahead with slice 7 as well".

### The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have a plugin's findings where they already look: a line on Home, places and lines on the Atlas. Set it up with the Companion's own controls, and have it look again without a press |
| What does it stop them doing? | Nothing. Until a press, a plugin does exactly what it did before |
| How does it change the way they work? | What had to be asked for on Reports comes to Home by itself, once they said how often |
| What outside itself notices? | Home and its count of what needs you, the Atlas, the plugin's card, and **Your plugins at a glance** in Settings |

**Risk: medium**, the agent's proposal: other people's code may run with nobody pressing. By the shared rule, and the owner's card, it starts
off. What it can reach by itself is less than what a press reaches: never a job, so never a file in a repository, and never money.

### What each part is

| Part | What it is |
| --- | --- |
| Home | A report with `surface: "home"` gives up to three notes in `data.home`. They stand on **Needs you** with the plugin's name and when they were read, and an empty list takes them away |
| The Atlas | A report with `surface: "atlas"` gives places and lines in `data.atlas`. It is a button over the map: a press reads it, another takes it away |
| Charts and Picks | Nothing new was needed. Reports already draws a plugin's charts, and a [job](#slice-6-jobs-that-wait-for-a-yes-built-01390) already offers picks |
| Settings | A list in `plugin.json`: a switch, a choice, a number, a text or a folder. The Companion draws, checks and keeps them, and tells the plugin's programs and pages how they stand |
| By itself | Reports marked `itself`. On the plugin's panel, under the list of what would be read: **Never**, **Each hour**, **Every 6 hours** or **Once a day**, and **Do it now** |
| One place | **Your plugins at a glance**, in Settings: what each is allowed, whether it works by itself, and what happened. What jobs did stays in the panel under it, where it can be put back |

```mermaid
flowchart TD
    window["The window asks about every 5 minutes"] --> due{"Is a plugin on, let, and its time come?"}
    due -->|"No"| nothing["Nothing runs"]
    due -->|"Yes"| same{"Does it need and run no more than when it was let?"}
    same -->|"No"| still["It stands still until the person chooses again"]
    same -->|"Yes"| run["Its reports marked itself run, one plugin at a time"]
    run --> home["Its notes on Home are replaced"]
    run --> diary["The diary says it worked, or why it didn't"]
```

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **`surface` says where a report goes**, as it already did for a globe | A Companion that doesn't know the page lists the report on Reports, and loses nothing |
| **A note on Home counts as something that needs you** | Every line there does. The guide for authors says: give none when nothing waits |
| **At most 3 notes for each report** | Home is for what matters most |
| **An Atlas layer is asked for with a press**, and stays until the Companion closes | Nothing of a plugin's runs because a page was opened |
| **A line goes from tile to tile** between the points it names | It lies on the planet, and can be read in **The tile you picked** |
| **A place or line on a tile the planet hasn't is left out, and counted** | The plugin may have read another world |
| **The window names no folder**: it is picked in the system's own dialog | As everywhere in the Companion |
| **No setting is a place for a password**, and the panel says so | They are plain text, and every program of the plugin's is told all of them |
| **A setting a newer version can't have goes back to its default** | Better than a program told something it doesn't know |
| **Each hour, every 6 hours or once a day** | Round choices that suit a person's day. No report needs to be asked more often without a press |
| **One plugin at a time, and 5 minutes for each report** | As for a press. The PC is the person's |
| **One that goes online waits for Plugins in Going online** | The switch that already is for that |
| **Settings, the choice and the notes go when the plugin is removed** | They are its own |
| **The diary keeps 300 lines**, and the same work again is one line with how many times | Some months of a few plugins |

**It does not wait while a game runs.** Nothing here tells cheaply which program is a game. A plugin that should wait for one can say so in
its own words, and the person can choose **Once a day** or **Never**.

### A fault it mended

Since 0.134.0 an added plugin's report with a count of what waits (`waits`) was run by itself at every scan of the Companion's, as the kit's
own are. The card said "Off until you switch it on". Now nothing of a plugin's runs in those scans.

**What a next game needs:** for Home, settings and working by itself, nothing. For the Atlas, a map of its own there.

## Slice 8: plugins without code (built, 0.141.0)

The owner, 4 Dec 2026: "Go ahead with slice 8, please ^ ^".

### The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Ask something new of the reports there are, use the Companion in another language, and have it find a game's files, each from a plugin anyone can write with no programming |
| What does it stop them doing? | Nothing |
| How does it change the way they work? | A log of a game with no tools of its own can be read. Someone who reads no English can be given most of the window in their own language |
| What outside itself notices? | Reports, Settings' **Look and keys**, every page's words, Game files, Logs, and Add a game |

**Risk: low**, the agent's proposal: nothing of such a plugin runs. The one way it could harm is by words, and the words that matter are held
([below](#translations)). It is on while its plugin is, with no warning, as a theme is.

### What each part is

| Part | What it is |
| --- | --- |
| `charts/*.json` | One question, the kit's report it reads, the table's columns it takes, sums on them, and up to 8 charts: bars, lines or areas. The six sums are add, take away, multiply, divide, scale, and the total of a whole column |
| `words/*.json` | A language's short name, its own name, and messages by the keys of `locales/en-AU.json` |
| `games/*.json` | A game's id, name and Steam number, and where it keeps its data, saves, screenshots and log: each a home every PC has (`locallow`, `documents`, the game's own folder) and a path inside it |

```mermaid
flowchart LR
    plugin["A plugin that is on"] --> charts["charts/"] --> kit["The kit runs its own report, takes the table, does the sums"] --> reports["Reports"]
    plugin --> words["words/"] --> window["The window checks each message beside English"] --> look["Settings, Look and keys"]
    plugin --> games["games/"] --> looked["The kit looks there"] --> pages["Game files, Logs, Add a game"]
```

### Translations

**Each message is held to the English one** (`src/lib/i18n/words.ts`): it is one message of that name, with the same blanks, the same kinds of
yes and no, and nothing else in it: no other message, no function, nothing hidden. One that fails, or isn't there, shows in English.

**The outline said every message had to be there.** It doesn't: each version adds some, so every translation would stop at every update.
Settings says how many it has, and copies the ones it lacks.

**Nobody's unsigned words ask for a yes.** About a fifth of the messages are those a person decides by: allowing a plugin, a job's plan, going
online, AI services and their money, the chat's agent, publishing, updates, clearing space, and the language itself. They stay in English until
someone trusted signed the plugin.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **The kit works a chart out**, not the window | An author can try one with `plugins chart`, and its numbers are the same there |
| **Only the kit's reports, never a plugin's** | Nothing of any plugin's runs for a chart |
| **A number that is missing is never counted as nothing**, and neither is one divided by nothing | A gap is honest; a 0 is not |
| **A chart is read on a press**, never in a scan | As everything of a plugin's |
| **Choosing a language loads the window again** | What is drawn stays as it was written. The host, and whatever it is doing, goes on |
| **The window waits 3 seconds for its words**, then opens in English | It must always open. One in English waits for nothing |
| **The Guide, the tools' reports and the host's refusals stay in English** | They are not in the catalogue. Settings says so |
| **The person's own games list always comes first**, then plugins, then guesses | It is their PC |
| **Two plugins may know one game**: the first place that is there is used | Either may be right on this PC |
| **A log with no reader is read by what most logs share** (`game-files log`): levels, times and errors, and never which mod | The second needs tools made for that game |
| **32 files of each kind, 64 KB each, and 2 MB for a language** | Far above what any needs |

**Not tried: a language written from right to left.** The window is turned round for one, and nobody has looked at it.

**What a next game needs:** for charts, a report of its own in the kit. For its files and log, only a `games/` file, which anyone can write.

### Faults it mended

Holding English to its own check found two messages that had never been readable, and showed as code: the line under the places on Game files,
and the one said after a change to **How much colour**.

## An AI service asked through the Companion (built, 0.142.0)

**The owner's answer (4 Dec 2026, on the Decisions page)** to "May a plugin's job use an AI service key you keep in the Companion?":
**The Companion asks the service for it.** The options put were **No, a plugin brings its own key** (the lean), **Yes, named in each plan**,
and that one. Then: "let's go with AI asked through the Companion".

### The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Use any plugin's AI work with the keys they already gave the Companion, seeing every word that is sent and the most it can cost |
| What does it stop them doing? | Nothing. A plugin may still bring a key of its own, under `asks.money` |
| How does it change the way they work? | A price is read before the press, not on a bill afterwards. A model on their own computer does a plugin's words for nothing |
| What outside itself notices? | The plan's window, **What plugins did**, the month's count in Settings, and **AI services** in Going online |

**Risk: high**, the agent's proposal: it spends money and sends things online. By the shared rule it starts off, three times over: AI services
is off in Going online until switched on, a plugin must be allowed to ask by name with its reason, and each job waits for its own yes.

### From the plan to the answers

```mermaid
flowchart TD
    plan["The plugin's plan lists each request"] --> read["The host reads it strictly"]
    read --> who["For each: who it goes to, the pictures sent, the most it can cost"]
    who -->|"No price, no key, or switched off"| refused["Refused, before there is anything to say yes to"]
    who --> shown["The Companion shows every word, picture and price"]
    shown -->|"No"| nothing["Nothing was asked"]
    shown -->|"Yes, for up to so much"| again{"Worked out again: still the same?"}
    again -->|"No"| changed["Refused; plan it again"]
    again -->|"Yes"| ask["The Companion asks, one at a time, and keeps each answer at once"]
    ask -->|"Nothing came"| none["The plugin is not started"]
    ask -->|"Something came"| work["The plugin's program runs, told where the answers are"]
    work --> rest["Its files and picks, as in any job"]
```

### What each part is

| Part | What it is |
| --- | --- |
| In `plugin.json` | `asks.ai`, one line of why |
| In the plan | `requests`: **words** (an instruction and what is asked), **a picture** (what is asked, its size, its quality, pictures to go by) or **a sound** (what is asked, its length). Each with how often it is asked. [plugin-authors.md](../plugin-authors.md#asking-ai-services) has the form |
| Who answers | **Words: the service and model the person chose** in Settings, so a free one on their own computer does. **Pictures and sounds: the maker the plan names**, such as `fal/nano-banana-2`, from `config/ai-makers.json` |
| The price | Worked out here from that file's prices, for the longest answer there can be, and rounded up. The file says the day they were read |
| The asking | `plugin_requests.rs` settles and asks; `ai_make.rs` knows how OpenAI, fal and ElevenLabs are spoken to; `ai_client.rs` asks for words, as it does for help on pages |
| The answers | Files in the job's own folder. The program is told each one's place, or why it didn't come |
| In the window | `PlanRequests.svelte` in the plan, and what each request came to under **What plugins did** |
| In Settings, AI | A new part, **Pictures and sounds for plugins**: each service, what it makes, and its key. The month's count now has a sum |

### What can and can't be held

- **What is sent is held.** Only the requests shown go, each once for each answer, and the pictures sent are the very ones shown.
- **The key is held.** It goes to the address in the service's own row, never follows it elsewhere, and never reaches the plugin or the window.
- **The price is worked out, not held by the service.** It is the most the Companion can make of the service's own price list. If a service
  changed its prices since the day shown, the bill is the service's.
- **What the plugin does besides is still its own word**, as in any job: its program runs as the person.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **All requests are asked before the plugin's program starts** | Everything can then be shown beforehand. The other side: an answer can't decide the next question. That takes a second job |
| **What has no price here is refused** | A yes to an unknown sum is no yes. Adding a maker or a model is one row in `config/ai-makers.json` |
| **A maker not yet compared with a real bill says so**, on every plan | Only GPT Image 2 was, with the owner's own records of real pictures |
| **The highest figure where a price list leaves room** | OpenAI doesn't say how much each quality of its 2.6 models writes, so the top one is counted for all three. Real pictures will often cost less |
| **A picture or sound is never asked of a model on this computer** | There is no one way to ask one yet. A plugin can still run such a program itself |
| **A busy service is asked twice more**, after 15 seconds and a minute; anything that may have been charged is never asked again | No one pays twice for one answer |
| **What came is kept when the rest didn't**, and the job goes on if anything came | It was paid for, and the plugin is told what is missing |
| **Answers stay when the job fails or is stopped**, with **Open the folder with what came** beside it (named so since 0.211.0) | The same reason. They go when the job falls out of the newest 20 |
| **An answer that came is counted at its full price unless the service said less** | The month's sum should never be too low |
| **At most 50 requests and 100 answers in a plan, and 128 KB of words** | More than that nobody reads |
| **Nothing that can't be seen may be in a request** | What is read must be what is sent. Some joined emoji are refused with it |
| **US dollars, without tax** | It is how every one of these services lists its prices |
| **Three services for pictures and sounds**: OpenAI, fal, ElevenLabs | The ones the owner's own art and sound tools use |

### A job that fails after it was paid for (0.211.0)

The owner's screen note of 23 Dec 2026, after a job failed twice once its picture had come: "Did anything get made and was I charged?"
The record knew, and the window didn't say. Now the banner over the plugin's page and the job's own entry say how many answers came,
about what they cost and that they are kept, with the button that opens their folder. It holds for a job that failed, was stopped or
was cut short, those of earlier versions too: what kind of answers they are is read from the kept files.

**Finish it with what came** runs the `do` step again on the kept answers, and asks no service. The owner's answer of 23 Dec 2026 to
"When a plugin's job fails after AI services answered, should there be a button to finish it with what came, paying nothing?": **Yes,
showing the plan again first** (the lean; the others were **Yes, at one press** and **No, the folder is enough**). How it holds to the
rules a job already has (agent's choices, for the owner to revise):

- **It shows the plan again, whole, with nothing to pay, and waits for its own yes.** A yes is for one plan, once, and the files it
  would replace may have changed since.
- **The plan and what the program is told are kept with the job**, in `paid.json`, written after each answer and let go once the job
  ended well. So only jobs begun with 0.211.0 or later can be finished.
- **It goes on as the same job**, not a new one: what it cost, what it did and Put back stay one entry. If it fails again it can be
  tried again.
- **What was never asked stays unasked**: the program is told so, as it is of an answer that didn't come.
- **It takes the plugin as it is then**, since the fault may have been the plugin's and mended by a newer version.
- **Only while something came and is kept**, never for a job that ended well, nor for one cut short while its files were being put in
  place: what it replaced must not be taken for its own.

**No real request was ever sent in making this**: the tests stand in for every service.

**What a next game needs:** nothing. **What a next service needs:** a row in `config/ai-services.json` and its makers in
`config/ai-makers.json`; one spoken to in a new way needs its own few functions in `ai_make.rs`.

## The owner's own art and sound plugin

**The owner's answer (4 Dec 2026)** to "Which plugin of your own should be the first one installed from a file?": **Your art and sound tools**.
The options put were **Something small: one report of your own** (the lean), that one, and **Something for your radio side**. **Its design is
[D'thorga Art and Sound](../art-and-sound.md)**, with its first three slices built in 0.143.0.
