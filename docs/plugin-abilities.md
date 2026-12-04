# What plugins can do next: four more abilities (design, 4 Dec 2026)

**Status (4 Dec 2026):** slice 6, **jobs that wait for the person's yes**, is built (0.139.0), **not tested on screen**. Slices 7 and 8
are designed only in outline, below. What plugins are, how they are signed and how their pages are held is in [plugins.md](plugins.md).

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
| **7** | A plugin joins Home, the Atlas, charts and Picks; works by itself, with settings the Companion draws; and one place shows what each is allowed and what it did | Outline below |
| **8** | Plugins without code: sums and charts, translations, and details of a game | Outline below |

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
| The plan | What it would do in plain lines, the longest it may take, each file by repository and path, each pick, and the most it says it could cost. [plugin-authors.md](plugin-authors.md) has the form |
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
| **The Companion hands a plugin no AI keys** | It never has handed one to anything but the service itself. A question on the Decisions page |
| **No new setting** | Each job already asks, and a plugin that asks for neither changes nor money has no such job |

**What a next game needs:** nothing. A job names repositories, whichever game they are for.

## Slice 7, in outline: part of the Companion, and at work by itself

- **Facts in, the Companion draws.** A plugin's report may say it is for Home (a note), the Atlas (places and lines), a chart, or the
  picks it makes. The Companion draws each in its own way, so it stays readable and works by keyboard.
- **By itself only when switched on**, for each plugin, with how often chosen from a few buttons. Then it **may only read, or go online to
  the places allowed. It never changes a file or spends money by itself.** A version that asks for more turns the switch off again.
- **Settings are a list in `plugin.json`**, drawn, kept and checked by the Companion: a choice, a number, a folder, on or off.
- **One place** lists what each plugin is allowed, what it did by itself, and the jobs of slice 6.

## Slice 8, in outline: plugins without code

- **Sums and charts** from reports there are: add, take away, multiply, divide safely and scale, drawn as lines, areas or bars.
- **Translations** of the Companion's words, held to the same check as English: every message there, with the same blanks.
- **Details of a game**, such as where it keeps its saves and logs. The owner accepted this on the first plugin card (3 Dec 2026), and it was
  never built.
- **They run nothing**, so they need no warning, and an unsigned one is as easy to add as a theme.
