# Plugins: a plain Companion for everyone, and the owner's own on top (design, 3 Dec 2026)

**Status (3 Dec 2026):** **slices 1, 2 and 3 are built, not tested on screen.** Slice 1 (0.133.0): the four groups of features that
come with the program can each be switched on or off. Slice 2 (0.134.0; the owner: "Go ahead with slice 2, the installable
plugins"): a plugin installs from a signed file. **Nothing installs until the owner has made the plugin key** ([the steps](#the-owners-one-time-setup)).
Slice 3 (0.135.0; the owner: "Go ahead with slice 3, the plugins' own pages"): a plugin may bring pages of its own, each held in a
locked frame, after a trial that tried to break out. Opening to everyone and the RimWorld package (slices 4 and 5) are designed, not
built, and wait for the owner's word.

**The owner's request** (3 Dec 2026): "Are you able to look back in my older, non-recently updated, GitHub repos where I've been
programming with Rust, Svelte, TypeScript, etc. ... and was bearing through some kind of plugin system? Because I think it's time
we implemented this kind of thing with regard to Companion so that the separation of what I personally desire for it can be kept
differentiated to a more, genericized, husk that is kept for mainstream, public, use."

## Read this first (gotchas)

- **Two kinds of plugin, on one Settings tab.** The four that come with the program are rows in `config/plugins.json`. The ones a
  person adds are files ending `.dthorgaplugin`, kept in the program's own folder.
- **No key, no installing.** `config/plugin-keys.json` holds the public halves of the keys trusted, and starts empty: a plugin can be
  looked at, and Install isn't offered. The key is the owner's to make, **never the updater's, and never an agent's**.
- **Off is refused by the host, not only hidden**: the plugin's tool kit commands are taken out of the manifest that presses are
  checked against (`companion_core::plugins::without`). A page reached by an address says its plugin is off.
- **Two things a switch does not reach**: the daily run of safe copies, which is Windows' own scheduled task, and the read-only
  tools a model is handed (`mcp call`), which the kit checks by itself.
- **A running plugin will not be locked in.** A separate process contains a crash, not a bad intention: it can touch whatever the
  person's Windows account can. WyrmGrid's documents say the same of its own. No text here or in the program may call it a sandbox.
- **A plugin's page is different: the window engine does hold it in**, and that is tried each time the gate runs
  (`src-tauri/tests/frame_trial.rs`). The page's *programs* are still not locked in.
- **Never loosen the frame's locks, the window's policy or its browser arguments without that trial passing.** On Windows, Tauri puts
  its command door, with the key to it, into every frame. The locks are all that stands between a page and the Companion's commands.
- **The Companion's window cannot reach the internet at all**, since 0.135.0. Anything online goes through the host, as it always did.
- **Signed means "from whom, and unchanged"**, never "safe".
- **A version's content never changes under one number.** A changed plugin needs a new version, even after the old one was removed.

## What the owner built before

Read on 3 Dec 2026 from the repositories themselves; nothing was run.

| | OnAir WyrmGrid (July 2026) | Republic Observatory (Aug 2026) |
| --- | --- | --- |
| What a plugin is | A `.wyrmplugin` file: a ZIP with a list of its files, each with its size and SHA-256 | An Analysis Pack: one JSON file, with no code |
| How it runs | Its own Python process, started with `-I` and a cleared environment, speaking length-prefixed JSON | It does not run; the host reads and works it out |
| Who draws | The host, always | The host, always |
| The person's steps | Inspect, install, approve what it asks for, start, go back one version, remove: each separate | Import, enable a revision, go back, remove |
| Approval | Tied to the plugin, its version and exactly what it asked for; a change asks again | Nothing to approve: it can ask for nothing |
| Signing | None: every package is shown as unverified | None: identity is its content's hash |
| Proved by | Open-Meteo, aviation weather, RainViewer, Fleet Locations | One example pack |
| For authors | An Extension Developer Kit: new, validate, package, test | An authoring guide |
| Where it is written | ADR-0002, 0021, 0022, 0026; `docs/plugins/` | ADR-0005; `docs/extensions/` |

**Taken from them (rules, not code):** first-party plugins use the same door as everyone's; installing never approves and never
starts; a version's bytes never change under the same number; unknown formats do nothing; one plugin's failure never stops another
or the Companion; installing from a file works offline, and a catalogue is never needed; and Observatory's caution, **do not publish
a format before real plugins have proved it**.

**Not taken: WyrmGrid's message protocol.** It feeds live flight data to a plugin that stays running. The Companion already has a
simpler one: a tool runs as a process, prints one JSON envelope, and its manifest says what each report does.

## Owner's answers (3 Dec 2026, by question card)

| Question | Options put | Answer |
| --- | --- | --- |
| What may a plugin contain? | **Data and tools** (the lean): themes, Guide entries and game details, and Python tools run as separate processes after approval. **Data only**. **Data, tools and own pages**, with their own window code | "**Data and tools by default, with own pages been provided for when a mod is loaded with such capability, behind huge warnings about possible consequences and how we are not to be held liable ... (unless we provide secure signing capabilities for authorized mods (maybe for even our own?) to skip that part?)**" |
| Which parts leave the plain Companion? | AI agent session features; RimWorld tools; Safe copies and records backup; Workshop publishing | **All four** |
| Where does a feature's page live? | **In the program, off by default** (the lean). Rebuilt inside the plugin from data. Two editions | "**In the program, and we choose whether to enable or disable by default, plugin-by-plugin.**" |
| Who makes plugins at first? | **Only us, then everyone** (the lean). Everyone from the start. Only ever us | **Only us, then everyone** |

**This changes a rule.** `AGENTS.md` said what others bring is data, never scripts. From slice 2 a plugin may bring tools, and from
slice 3 its own pages, as built below. Themes, Guide entries and everything else a person brings in stay data.

## The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have only the Companion they use: plain for someone who plays or mods one game, full for the owner. Later, add to it without waiting for a release |
| What does it stop them doing? | Nothing they chose: every feature is one press away. A feature nobody uses on this PC no longer shows unasked |
| How does it change the way they work? | Personal and special tools stop having to suit everyone, so they can be built for the owner without making the public program heavier |
| What outside itself notices? | Home, the page list, Go to anything, the shortcuts, Settings and the host's own checks all follow the switches |

**Risk:** slice 1, low, with one thing worth knowing: switching off Safe copies and records backup stops the automatic backup, and
the panel says so. Slices 2 and 3, **high** (other people's code on the person's PC), so by the shared rule installable plugins
start off: nothing is installed, approved or started except by the person.

## Slice 1: the plugins that come with the program (built, 0.133.0)

| Plugin | Adds | On by itself when |
| --- | --- | --- |
| **Agent sessions** | Something's off as a note, Ask a session, Decisions, Picks, the claims board | A repository has `AGENTS.md`, `CLAUDE.md`, `.claude` or `config/decisions.json`, or notes or answers are kept |
| **Workshop publishing** | The Publish page, its note and its setting | A repository has `config/workshop-publishing.json` |
| **Safe copies and records backup** | The Safe copies page, the records backup and their notes | A repository has `config/safe-copies.json`, or a records backup folder is chosen |
| **RimWorld tools** | The tool kit's RimWorld commands | RimWorld is on the games list |

- **Agent's choice: all four start on "When something uses it".** The owner's PC keeps everything, with nothing to press; a
  stranger's starts plain. Each plugin's own default is its `starts` value (`found`, `on` or `off`), changed on one line.
- **Someone who chose a backup folder keeps their backups through the update**: the chosen folder is itself a sign.
- **The choice made before plugins still stands**: `features.json`'s `agentFeatures` is read until that plugin is chosen again.
- **Switching off deletes nothing.**

How it is built is in [architecture.md](architecture.md), "Plugins".

**What a next game needs:** a game with its own tool kit commands is one row in `config/plugins.json` with its words, and nothing
else. A game without any needs no plugin.

## Slice 2: plugins installed from a file (built, 0.134.0)

### What is in one

A ZIP named `.dthorgaplugin`. The example, `examples/plugin-repository-sizes/`, is a whole working one.

| Part | What it holds |
| --- | --- |
| `plugin.json` | What it is, what it adds, what it asks for, and every file with its size and SHA-256 |
| `signature` | Signs `plugin.json`, and so every file it lists |
| `themes/*.json` | Themes, held to the checks every theme is |
| `guide/*.md` | Guide entries (`task` or `term`), read by the Guide's own reader |
| `tools/` | Python programs, with any files of their own |
| `README.md`, `LICENSE`, `CHANGELOG.md` | For people to read |
| `pages/` | Pages of its own (0.135.0): HTML, scripts, styles, pictures, fonts, sounds. [A page of its own](#a-page-of-its-own) |

`plugin.json`, as its author writes it (the packing script adds `files`):

| Field | Holds |
| --- | --- |
| `format` | 1 |
| `id` | `org.example.name`: three parts or more, small letters, digits and dashes |
| `name`, `author`, `summary` | One plain line each |
| `version` | Three numbers, such as `1.0.0` |
| `companion` | `from`, the oldest Companion it fits; `before`, if it is known not to fit one |
| `asks` | `games`, `repositories` and `folder` (true or left out); `online` and `programs`, lists of `name` and `why` |
| `commands` | Each `name`, `summary`, `program` (a file in `tools/`), `game` (an id, or left out for this PC as a whole) and `reports` |
| A report | `effect` (`reads`, or `reads-online` when it asks to go online), `question`, and as needed `name`, `surface`, `waits`, `top`; `scope: "machine"` when the command is for no game. One with no `question` is not listed on Reports: it is for the plugin's own page |
| `pages` | Up to eight: each `name` (small letters, digits and dashes), `title` (up to 32 characters, for the page list), `file` (an `.html` file in `pages/`) and, for one game only, `game` |

### How its tools join in

- **The host adds its commands to the manifest every check reads** (`Store::joined`), after the tool kit's own and named
  `<plugin's id>/<command>`, so one can never stand in for a kit command. The Reports page lists its questions, the report viewer
  draws the answers, and a page that finds a tool by `surface` can find a plugin's.
- **Each runs as a process of its own** with the Companion's Python (`plugin_tools.rs`): `-I`, a cleared environment, five minutes
  and 32 MB of answer at most, its whole process tree ended by **Stop**, by switching it off and when the program closes.
- **Every file is compared with the signed list just before it runs**, so one changed after the install does nothing.
- **It is told, on standard input, only what was allowed**, as JSON: `companion`, `plugin`, `folder` (its own), `repositories`
  (`name`, `path`, `game`) and `games` (`id`, `name`, `steamAppId`, `places`). What was not asked for is empty. `input` is what the plugin's own page sent with its
  request (0.135.0), or null.
- **It answers with the kit's envelope** on standard output, and may import the kit to make it (`phobos_modkit.report`,
  `phobos_modkit.progress`). The kit's inside is not frozen: that is part of what `companion` is for until slice 4.

### What it asks for, and what that does

| Asks | When allowed | When not asked |
| --- | --- | --- |
| Its own programs (any plugin with commands) | Its commands join the manifest | Nothing runs |
| Its own pages (any plugin with `pages`) | They are listed under **Plugins** in the page list | Never shown |
| `games`, `repositories` | It is told where they are | It is told of none |
| `folder` | It is given `plugins/kept/<id>/` | It is given none |
| `online` | Its `reads-online` reports run, while **Plugins** is on in Going online | It can have no such report |
| `programs` | It is handed the search path and the person's own folders | It is not |

**None of this is a wall**, and the card says so: the program runs as the person, so it could find any of it by itself.

### The steps, and what each writes

| Press | What happens |
| --- | --- |
| **Look at a plugin file** | The system's own file dialog; the file is read whole in memory and every rule checked. A copy is kept to install from, one at a time |
| **Install** | Its files go to `plugins/files/<id>/<version>/`, whole or not at all. Nothing runs |
| **Allow all of this and switch it on** | What that version asks for is allowed, and it is on. Bound to the version shown |
| **Switch off** / **on** | Off ends what runs; on needs everything allowed |
| **Use … instead** | The other version kept; pressed again, it returns |
| **Remove** | Both versions and what was allowed go. Its own folder goes only when asked |

A new version that asks for nothing new stays on; one that asks for more does nothing until allowed.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **A plugin's tools may only read, or read online.** Nothing that writes or starts a game | A write needs its own card and checks, as each page's has. The first plugins don't need one |
| **Allow and switch on are one press**; looking, installing and allowing are three | Fewer presses, with each still saying what it did |
| **Going online has one switch for all plugins**, on from the start | Each address is already allowed one by one |
| **Its own pages of the Guide are tasks and terms only** | F1 and each page's entry stay the Companion's |
| **An older version may be installed over a newer one** | The file is signed, and the person chose it; the card says it is older |
| **What a plugin keeps is not in the records backup** | Unknown sizes. Ask for it if one keeps something precious |
| **Limits**: 32 MB a file, 64 MB unpacked, 512 files, five minutes a run | WyrmGrid's sizes, and longer than any report needs |

**What a next game needs:** nothing. A plugin for one game names that game's id, and one for the whole PC names none.

## Signing

- **The signature covers `plugin.json`**, which holds every file's hash, so one changed byte unsigns the plugin. The same kind of
  signature as the updater's (minisign), made by the same signer.
- **A key of its own**, never the updater's: losing one must not lose the other. A test refuses the updater's key here.
- **A key taken out of `config/plugin-keys.json` stops what it signed** at the next version of the program, so a lost key can be
  withdrawn that way today.
- **Authorised authors** (slice 4): the owner signs an author's public key with ours, and the author signs their own plugins. The
  owner never has to sign other people's files one by one, and can withdraw an author.
- **Withdrawing one author or one version** needs a list the Companion can read. It goes with the data feeds (`online.md`), and is
  checked when a plugin starts if the list was read; offline, the last list read stands.

| Plugin | What the person sees |
| --- | --- |
| Signed by us, or (slice 4) by an author we authorised | One plain card: who made it, what it adds, what it asks for. **No wall of warnings** |
| Not signed | **Today: the card, why it can't be installed, and no Install.** The rest of this table is slice 4 |
| Not signed, data only | The same plain card, saying it is unsigned: it runs nothing |
| Not signed, with tools | A warning card: it runs as you, and the Companion cannot stop it harming your files |
| Not signed, with its own pages | **The full warning**, on a page of its own: what could happen, in plain words; that House D'thorga did not make or check it and is not responsible for it; a tick, then a press. Asked again for each new version |

**The warning's legal words are the owner's to settle** before slice 4. The program's MIT licence already says it comes without
warranty; whether a warning adds protection, in Australia or elsewhere, is a question for someone qualified, not for an agent.

### The owner's one-time setup

Agents never do these: the key is a credential.

1. **Make the key**, in PowerShell in the phobos-companion folder:
   `npx tauri signer generate -w "$env:USERPROFILE\.tauri\dthorga-plugins.key"`. It asks for a password and writes two files: the
   private key `dthorga-plugins.key` and the public key `dthorga-plugins.key.pub`. **Not the updater's key**, which is
   `dthorga-companion.key` in the same folder.
2. **Keep a copy** of the private key and its password where you keep the updater's. Never in a repository, and it does **not** go
   on GitHub: plugins are signed on your own PC.
3. **Give an agent the public key**: `Get-Content "$env:USERPROFILE\.tauri\dthorga-plugins.key.pub" -Raw | Set-Clipboard` copies it.
   It is one line and not secret. It goes into `config/plugin-keys.json` with the next version.

### Making a plugin

1. A folder with a `plugin.json` and its files, as `examples/plugin-repository-sizes/`.
2. `python scripts/pack_plugin.py FOLDER` packs it unsigned. **Look at a plugin file** then shows its card, or what is wrong.
3. **The owner signs it**: `python scripts/pack_plugin.py FOLDER --sign "$env:USERPROFILE\.tauri\dthorga-plugins.key"`. It asks for
   the key's password.
4. A change is a new `version`.

## Slice 3: plugins' own pages (built, 0.135.0)

A plugin's page never shares the Companion's own window code. Each runs in a frame of its own, with scripts allowed and nothing
else. The heading and the buttons over the frame are the Companion's, so it is always said whose page it is.

### The trial, and what it found

The design said to try to break out first, and to let own pages wait if the frame could not hold. **It holds, with every lock below
in place.** `src-tauri/tests/frame_trial.rs` opens the real window engine (WebView2) on a hidden window, serves a hostile page through
the very code that serves plugins' pages, and lets it attack. It runs twice: once **with no locks**, as a control, to prove the
attacks work and would be noticed, and once with the Companion's own.

| Run | What got out |
| --- | --- |
| **Control, no locks** | More than forty things: the Companion's commands by three ways, its page and storage, and going online by every way tried |
| **The Companion's locks** | **Nothing**, of about sixty tries. An honest page beside them still loaded, took the theme's colours and was answered |

Three things it showed that reading would not have:

- **On Windows, Tauri's command door is put into every frame**, and so is the secret key that opens it, whatever the setting for "main
  frame only" says. A plain frame would have been no protection at all.
- **A page's policy does not stop two ways of going online**: telling the browser to connect ahead of time (`preconnect`), and WebRTC's
  address lookups. Both were open with every other lock on. They are closed by turning off the engine's own network for the whole
  window, which never needed it.
- **A page that never stops working does not freeze the Companion.** The window went on answering, 63 ms late at worst.

**What it cannot say:** whether an engine fault nobody knows of would let a page out. WebView2 is updated by Windows, and the trial
runs against whichever version is there. One attack, starting another program through a link, was held when tried by hand with a
harmless link of our own; the trial tries it too, but its control run cannot show it succeeding.

### The locks

| Lock | Where | What it holds |
| --- | --- | --- |
| `sandbox="allow-scripts"` | The frame, and again in each file's headers | No origin of its own, so Tauri refuses its commands; no storage, forms, pop-ups, downloads, or moving the window to another page |
| The page's own policy | `plugin_frame::policy`, sent with every file | It loads its own files and the Companion's two, and nothing else. No frames or workers inside it |
| The window's policy | `tauri.conf.json`, `frame-src` | The Companion's window shows frames from that one address only |
| A permissions list | `plugin_frame.rs` | No camera, microphone, clipboard, screen, USB and the rest |
| No network in the engine | `tauri.conf.json`, `additionalBrowserArgs` | No name is looked up and no WebRTC goes out, for the whole window |
| An unguessable address | `plugin_frame::serve` | Made when a page is opened, gone when it is closed; one page at a time |
| The door | `src/lib/plugins/door.ts`, `plugins_page::ask_for_page` | The host knows by itself whose page is open, and runs only that plugin's reports |

### A page of its own

Put an HTML file in `pages/`, name it under `pages` in `plugin.json`, and load the Companion's two files. They are served beside every
page's own, and a plugin never packs them:

```html
<link rel="stylesheet" href="companion.css" />
<script src="companion.js"></script>
<script src="mine.js" defer></script>
```

| In the page | What it is |
| --- | --- |
| `await companion.ready` | What the Companion tells: `language`, `dark`, `colourAmount`, `colours`, `game` (`id` and `name`, or null) and `page` |
| `companion.now` | The same, as it stands now |
| `companion.onchange(hear)` | Calls `hear` when the game shown or the theme changes |
| `companion.ask(command, { report, top, input, onprogress })` | Runs one of the plugin's own reports, and gives `{ report, data }`. `input` is any JSON up to 64 KB, given to the tool on standard input as `input` |
| `--colour-text` and the rest | The theme's colours, set on the page before `ready` |

**Gotchas for whoever writes one:**

- **No scripts written in the HTML.** They must be in files. Styles may be written in it.
- **Nothing is kept between visits.** There is no storage: keep things through a tool, in the folder the plugin asked for.
- **Nothing from the internet**, not even a font. A tool with a `reads-online` report fetches, and only within a moment of a press
  in the page.
- **Four requests at once** at most, each held to the same five minutes as any other.
- **What a tool is told by its page is not to be trusted** more than anything typed: the example looks a repository up by name among
  those it was given, and never takes a path.
- **Put what you show in as text, never as HTML.** A mod or a repository may be called anything.
- **Escape gives the keyboard back** to the Companion, unless the page uses it and says so with `preventDefault()`.
- **It must work by keyboard and be readable in High contrast.** `companion.css` starts it off; the Companion does not check.

`examples/plugin-repository-sizes/pages/` is a whole working page.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **A page's reports only read**, as slice 2's do | A page that could write would press for the person. A write still needs the Companion's own card |
| **A page can press none of the Companion's keys or buttons**, nor open its pages | Otherwise a page could do what only the person should |
| **No number key for a plugin's page**; Go to anything finds it | The keys are the Companion's, and a plugin may come and go |
| **Pages are one more thing to allow**, with a line of its own on the card | The owner's "huge warnings" belong to unsigned plugins, which nothing installs until slice 4 |
| **Automatic checks of others' pages for accessibility are not built** | What can be checked is small, and only signed plugins install today |

**What a next game needs:** nothing. A page for one game names that game's id; one for any game names none, and is told which is shown.

## Slice 4: open to everyone (designed)

The format is frozen at version 1 and written up for authors, with commands in phobos-modkit to start, check, pack and test a plugin
(WyrmGrid's developer kit is the pattern). The warnings above go live. It waits for **one private plugin and one public plugin of
the owner's** to have been used for real.

## Slice 5: RimWorld's tools as a package (designed, and last on purpose)

About a third of phobos-modkit's Python (17,200 of 54,700 lines on 3 Dec 2026) is for particular games, nearly all RimWorld.
phobos-rimworld's own scripts use it too, so it stays in the kit's repository; what changes is that the installer would carry it as
a package of its own. **It saves a stranger some download and nothing else, since slice 1 already hides it.** Do it only if the size
matters or another game's tools arrive.

## Where the owner's own plugin lives

**Agent's proposal: a private repository beside the others**, built into a signed `.dthorgaplugin` the owner installs like anyone
else. The public repository then never needs to know it exists. Agents cannot make repositories here, so the owner would make it.

## Open questions

On the Decisions page (`config/decisions.json`): which plugin of the owner's own should prove the format, and whether the records
backup should stay part of the plain Companion.
