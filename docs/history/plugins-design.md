# Plugins: a plain Companion for everyone, and the owner's own on top (design, 3 Dec 2026)

**Status (3 Dec 2026):** **all five slices are built, not tested on screen.** Slice 1 (0.133.0): the four groups of features that
come with the program can each be switched on or off. Slice 2 (0.134.0; the owner: "Go ahead with slice 2, the installable
plugins"): a plugin installs from a file.
Slice 3 (0.135.0; the owner: "Go ahead with slice 3, the plugins' own pages"): a plugin may bring pages of its own, each held in a
locked frame, after a trial that tried to break out. Slice 4 (0.136.0; the owner: "Go ahead with slice 4, opening it to everyone"):
anyone's plugin installs, an unsigned one only behind the full warning; a public list finds, fetches, updates and withdraws plugins;
and there is a [guide for authors](../plugin-authors.md) with commands in the tool kit. **The owner's plugin key is still to be made**
([the steps](#the-owners-one-time-setup)): until then every plugin counts as unsigned, and the public list stays empty. Slice 5 (0.137.0; the
owner: "Go ahead and fix the Linux checks while doing Slice #5"): RimWorld's own tools come apart from the installer, are fetched when
wanted, and can be updated on their own. **What came after is in [plugin-abilities.md](../plugin-abilities.md)**: slice 6 (0.139.0), jobs
that change something once the person said yes to their plan; slice 7 (0.140.0), a plugin's part in Home and the Atlas, its settings, and
working by itself; and slice 8 (0.141.0), charts, languages and details of games, which run nothing.

**The owner's request** (3 Dec 2026): "Are you able to look back in my older, non-recently updated, GitHub repos where I've been
programming with Rust, Svelte, TypeScript, etc. ... and was bearing through some kind of plugin system? Because I think it's time
we implemented this kind of thing with regard to Companion so that the separation of what I personally desire for it can be kept
differentiated to a more, genericized, husk that is kept for mainstream, public, use."

## Read this first (gotchas)

- **Two kinds of plugin, on one Settings tab.** The four that come with the program are rows in `config/plugins.json`. The ones a
  person adds are files ending `.dthorgaplugin`, kept in the program's own folder.
- **No key, no signed plugin.** `config/plugin-keys.json` holds the public halves of the keys trusted, and starts empty: every plugin
  then counts as unsigned. The key is the owner's to make, **never the updater's, and never an agent's**.
- **The yes to an unsigned plugin is for one file.** It holds that file's hash, so a newer version, or a signed plugin whose key is no
  longer trusted, asks again.
- **The public list can only take away by itself.** It can stop a plugin. What it names still has to be signed, and to pass every
  check a file does.
- **The format may still change until the Companion's 1.0** (the owner's choice). Its reader is in two places, the host and the tool
  kit's `plugins check`, held together by `fixtures/plugins/manifests.json` in the kit.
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
- **A game's own tools are not a plugin file.** They are part of the tool kit, so they may do what it may. That is why they are taken
  only as the very file the program was made with, or signed by a trusted key itself ([slice 5](#slice-5-a-games-own-tools-apart-from-the-installer-built-01370)).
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
| Which parts leave the plain Companion? | AI agent session features; RimWorld tools; Safe copies and records backup; Workshop publishing | **All four**. Later the same day, on the Decisions page: the records backup **moves back into the Companion** (0.138.0) |
| Where does a feature's page live? | **In the program, off by default** (the lean). Rebuilt inside the plugin from data. Two editions | "**In the program, and we choose whether to enable or disable by default, plugin-by-plugin.**" |
| Who makes plugins at first? | **Only us, then everyone** (the lean). Everyone from the start. Only ever us | **Only us, then everyone** |

For slice 4, the same day, by question card:

| Question | Options put | Answer |
| --- | --- | --- |
| The warning's words | **Plain and full** (the lean): what could happen, who is responsible, a tick, then a press. **Short and blunt**: the same three facts in as few lines as possible | **Plain and full**, as drafted on the card |
| Who gets the full warning? | **Programs or pages**: any unsigned plugin that runs anything (the lean). **Only pages, as designed**: programs get a shorter card. **Every unsigned plugin**, even themes | **Programs or pages** |
| Freezing the format | **Open now, freeze later** (the lean). **Freeze it now** | "**Open now, freeze later, possibly even only once we make a true, 1.0 production release for the first time.**" |
| How is a plugin withdrawn? | **A public list, read online**. **Only with a new version of the Companion**. **Only when I press** | "**A public list, read online, and I think our GitHub repository would be a good, central host for this kind of thing as it is already for a multitude of other features.**" |
| How far should the list go? (after: "we could have automatic updates/downloads for the public, central, list too, all from our GitHub repo") | **Plugins too: found, fetched, updated**. **Updates only offered**. **Only the withdrawn list** | **Plugins too: found, fetched, updated** |

**This changes a rule.** `AGENTS.md` said what others bring is data, never scripts. From slice 2 a plugin may bring tools, and from
slice 3 its own pages, as built below. Themes, Guide entries and everything else a person brings in stay data.

## The four questions, and the risk (`rules/designs.md`)

| Question | Answer |
| --- | --- |
| What does it let the person do? | Have only the Companion they use: plain for someone who plays or mods one game, full for the owner. Later, add to it without waiting for a release |
| What does it stop them doing? | Nothing they chose: every feature is one press away. A feature nobody uses on this PC no longer shows unasked |
| How does it change the way they work? | Personal and special tools stop having to suit everyone, so they can be built for the owner without making the public program heavier |
| What outside itself notices? | Home, the page list, Go to anything, the shortcuts, Settings and the host's own checks all follow the switches |

**Risk:** slice 1, low, with one thing worth knowing: switching off Safe copies and records backup stopped the automatic backup,
though the panel said so. Since 0.138.0 no plugin touches it. Slices 2 and 3, **high** (other people's code on the person's PC), so by the shared rule installable plugins
start off: nothing is installed, approved or started except by the person. Slice 4, **high** for the same reason: an unsigned plugin
runs only after the whole warning, a tick and a press, and what comes in by itself is only a newer version of a plugin the person
already has, by the same signer, that asks for nothing more.

## Slice 1: the plugins that come with the program (built, 0.133.0)

| Plugin | Adds | On by itself when |
| --- | --- | --- |
| **Agent sessions** | Something's off as a note, Ask a session, Decisions, Picks, the claims board | A repository has `AGENTS.md`, `CLAUDE.md`, `.claude` or `config/decisions.json`, or notes or answers are kept |
| **Workshop publishing** | The Publish page, its note and its setting | A repository has `config/workshop-publishing.json` |
| **Safe copies** (with the records backup until 0.138.0) | The Safe copies page and its note | A repository has `config/safe-copies.json` or a `config/safe-copies` folder |
| **RimWorld tools** | The tool kit's RimWorld commands | RimWorld is on the games list |

- **Agent's choice: all four start on "When something uses it".** The owner's PC keeps everything, with nothing to press; a
  stranger's starts plain. Each plugin's own default is its `starts` value (`found`, `on` or `off`), changed on one line.
- **The records backup belongs to no plugin** (0.138.0; the owner's answer on the Decisions page, "Move it back into the Companion"):
  its panel, its note on Home and its timer are always there. The records are the one thing the Companion holds that a person cannot
  make again, so a stranger is reminded too. It copies nothing until they choose a folder.
- **The choice made before plugins still stands**: `features.json`'s `agentFeatures` is read until that plugin is chosen again.
- **Switching off deletes nothing.**

How it is built is in [architecture.md](../architecture.md), "Plugins".

**What a next game needs:** a game with its own tool kit commands is one row in `config/plugins.json` with its words, and nothing
else. A game without any needs no plugin.

## Slice 2: plugins installed from a file (built, 0.134.0)

### What is in one

A ZIP named `.dthorgaplugin`: `plugin.json`, its signature, and the files it lists. **What each part and field holds is written for
authors in [plugin-authors.md](../plugin-authors.md)**; the examples, `examples/plugin-repository-sizes/`, (0.141.0) `examples/plugin-without-code/` and (0.142.0) `examples/plugin-asks-ai/`, are whole working ones.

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
  `phobos_modkit.progress`). The kit's inside is not frozen: that is part of what `companion` is for.

### What it asks for, and what that does

| Asks | When allowed | When not asked |
| --- | --- | --- |
| Its own programs (any plugin with commands) | Its commands join the manifest | Nothing runs |
| Its own pages (any plugin with `pages`) | They are listed under **Plugins** in the page list | Never shown |
| `games`, `repositories` | It is told where they are | It is told of none |
| `folder` | It is given `plugins/kept/<id>/` | It is given none |
| `online` | Its `reads-online` reports run, while **Plugins** is on in Going online | It can have no such report |
| `programs` | It is handed the search path and the person's own folders | It is not |
| To work by itself (0.140.0): not an ask, as it starts off | Its reports marked `itself` run as often as the person chose, and only read | They run on a press |
| `changes`, `money` (0.139.0) | A plan of its jobs may name files and picks, or a cost, and waits for its own yes | A plan that names one is refused |

**None of this is a wall**, and the card says so: the program runs as the person, so it could find any of it by itself.

### The steps, and what each writes

| Press | What happens |
| --- | --- |
| **Look at a plugin file**, or **Look at** one of the public list | The system's own file dialog; the file is read whole in memory and every rule checked. A copy is kept to install from, one at a time |
| **Install** | Its files go to `plugins/files/<id>/<version>/`, whole or not at all. Nothing runs |
| **Allow all of this and switch it on** | What that version asks for is allowed, and it is on. Bound to the version shown |
| **Read the warning before allowing** | For an unsigned plugin that runs anything, in place of the press above: the warning, a tick, then **Allow it at my own risk** |
| **Switch off** / **on** | Off ends what runs; on needs everything allowed |
| **Use … instead** | The other version kept; pressed again, it returns |
| **Remove** | Both versions and what was allowed go. Its own folder goes only when asked |

A new version that asks for nothing new stays on; one that asks for more does nothing until allowed.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **A plugin's reports may only read, or read online.** Nothing that writes or starts a game | A write needs its own card and checks, as each page's has. Since 0.139.0 that is a [job](../plugin-abilities.md), which waits for a yes every time |
| **Allow and switch on are one press**; looking, installing and allowing are three | Fewer presses, with each still saying what it did |
| **Going online has one switch for all plugins**, on from the start | Each address is already allowed one by one |
| **Its own pages of the Guide are tasks and terms only** | F1 and each page's entry stay the Companion's |
| **An older version may be installed over a newer one** | The person chose it; the card says it is older, and the newer one then never puts itself in again |
| **What a plugin keeps is not in the records backup** | Unknown sizes. Ask for it if one keeps something precious |
| **Limits**: 32 MB a file, 64 MB unpacked, 512 files, five minutes a run | WyrmGrid's sizes, and longer than any report needs |

**What a next game needs:** nothing. A plugin for one game names that game's id, and one for the whole PC names none.

## Signing

- **The signature covers `plugin.json`**, which holds every file's hash, so one changed byte unsigns the plugin. The same kind of
  signature as the updater's (minisign), made by the same signer.
- **A key of its own**, never the updater's: losing one must not lose the other. A test refuses the updater's key here.
- **A key taken out of `config/plugin-keys.json` stops what it signed** at the next version of the program, so a lost key can be
  withdrawn that way today.
- **Authorised authors** (0.136.0): the owner signs a card with the author's name, their public key and what their plugins' ids begin
  with. The card and its signature travel in each plugin (`author.json`, `author.signature`), and the author signs `plugin.json` with
  their own key. The owner never signs other people's files one by one, and an author can never sign for another's ids.
- **Withdrawing** one version, one plugin or one author's key is a line on [the public list](#the-public-list).
- **A plugin is replaced only by its own signer's.** Another's, or an unsigned one of the same id, is refused until the person removes
  the one they have, so nobody inherits what another was allowed or kept.

| Plugin | What the person sees |
| --- | --- |
| Signed by us, or by an author we authorised | One plain card: who made it, who vouches for them, what it adds, what it asks for. **No wall of warnings** |
| Not signed, data only | The same plain card, saying it is unsigned: it runs nothing |
| Not signed, with programs or pages | **The full warning** (`OwnRiskDialog.svelte`): what could happen, in plain words; that House D'thorga did not make or check it and is not responsible for it; a tick, then a press. Asked again for each new version |

**The warning's words are the owner's, chosen by card, and nobody qualified has checked them.** The program's MIT licence already says
it comes without warranty; whether a warning adds protection, in Australia or elsewhere, is a question for someone qualified, not for
an agent.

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

### What the owner does with the key

Each asks for the key's password, and is the owner's alone. Run them in `external/phobos-modkit/python`.

| To | Command |
| --- | --- |
| Sign a plugin of ours | `python -m phobos_modkit plugins pack FOLDER --sign "$env:USERPROFILE\.tauri\dthorga-plugins.key" --signer ..\..\..\node_modules\@tauri-apps\cli\tauri.js` |
| Authorise an author | `python -m phobos_modkit plugins authorise --name "Their name" --ids org.example --key their.key.pub --sign "$env:USERPROFILE\.tauri\dthorga-plugins.key"`, with the same `--signer`. It writes `org.example.author`, which goes back to them |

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

How a page is written, and its gotchas, are in [plugin-authors.md](../plugin-authors.md#pages-of-its-own).
`examples/plugin-repository-sizes/pages/` is a whole working one.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **A page's reports only read**, as slice 2's do | A page that could write would press for the person. Since 0.139.0 it may ask for a job's plan, which the Companion shows and the person answers there |
| **A page can press none of the Companion's keys or buttons**, nor open its pages | Otherwise a page could do what only the person should |
| **No number key for a plugin's page**; Go to anything finds it | The keys are the Companion's, and a plugin may come and go |
| **Pages are one more thing to allow**, with a line of its own on the card | The owner's "huge warnings" belong to unsigned plugins |
| **Automatic checks of others' pages for accessibility are not built** | What can be checked is small; the authors' guide asks for it |

**What a next game needs:** nothing. A page for one game names that game's id; one for any game names none, and is told which is shown.

## Slice 4: open to everyone (built, 0.136.0)

| Part | What it is |
| --- | --- |
| **Anyone's plugin installs** | Unsigned ones too, with the warning above for any that runs something |
| **For authors** | [plugin-authors.md](../plugin-authors.md), and the tool kit's `plugins new`, `check`, `try` and `pack` (kit 1.167.0), after WyrmGrid's developer kit |
| **Authorised authors** | Above, under Signing |
| **The public list** | Below |

The design waited for one private and one public plugin of the owner's to be used for real first. **The owner chose to open now and
freeze later**, perhaps only at 1.0, so the format can still learn from them.

### The public list

`plugins/list.json` in this repository's main branch, with each plugin beside it in `plugins/files/`. The Companion reads both from
GitHub's raw files through the tool kit, with no account.

| When | What happens |
| --- | --- |
| About once a day, **only while a plugin is installed** | The list is read. A withdrawn plugin stops at once, its page closes, and Home says why |
| Then | A newer version of a **signed** plugin is fetched, checked and put in, when it is by the same signer and asks for nothing the old one didn't. One that asks for more waits, and Home says so |
| **Show the list** (Settings → Plugins) | The same, at once, and the plugins on it are shown. **Look at** one fetches it and shows its card, like a file |
| **The public list of plugins** off, in Going online | None of it. The last list read still stands, so what was withdrawn stays stopped |

- **Never by itself:** an unsigned plugin; a version the person went back from, or any not newer than it; a plugin whose report runs or
  whose page is open, until the next time; a plugin the person doesn't have.
- **A list that can't be read, or is not one, changes nothing.** Each line is read by itself, so a newer list never loses its warnings
  on an older Companion.
- **A mistake in the list stops at the gate**: a test checks every file on it against its line and the keys trusted.

**To list a plugin, or a newer version of one:** `python -m phobos_modkit plugins publish FILE --into ..\..\..\plugins` in
`external/phobos-modkit/python`, then commit and push. Only its newest version is kept. An agent may do this with a file the owner
signed, when the owner says to.

**To withdraw:** `python -m phobos_modkit plugins withdraw --plugin org.example.name --why "It sent files away." --into ..\..\..\plugins`;
`--version 1.0.0` for that one only, or `--key their.key.pub` for everything an author signed. Commit and push. **People are shown the
reason.** A Companion that is running hears of it within about a day.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **Only signed plugins are listed** | The list is ours, so being on it says somebody knows who made it. An unsigned one is still a file anyone can share |
| **The list is read only while a plugin is installed**, or on a press | Someone with none is not affected by it, so nothing is asked for them |
| **A switch of its own in Going online**, on from the start, and asking before it goes off | **The card said the list waits for Plugins.** Plugins is what plugins themselves send, and someone who switches that off is being careful: they should not lose the warnings with it |
| **An update while a plugin is switched off still comes in** | It is then the newest when it is switched on, and nothing runs meanwhile |
| **One version of a signed plugin is one content for good; an unsigned one may change under its number** | Its maker is trying it out, and the person's yes is for the one file anyway |
| **The warning for a plugin with pages and no programs says what pages can do**, not what programs can | The owner's card spoke of programs; the words must be true of the plugin in hand |
| **How someone asks to be authorised or listed is an issue on GitHub** | The owner decides each, and nothing is promised |

**What a next game needs:** nothing.

## Slice 5: a game's own tools apart from the installer (built, 0.137.0)

**In short:** the installer carries a plain tool kit. RimWorld's own commands, and the two compiled tools only they use, are a file of
about 3 MB on the same release, fetched when the RimWorld tools plugin is on. The kit's side is its `docs/game-tools.md`.

### The owner's answers (3 Dec 2026, by question card)

| Question | Options put | Answer |
| --- | --- | --- |
| How do RimWorld's tools reach someone who wants them? | **Fetched when wanted** (the lean): not in the installer; fetched from our GitHub release when the plugin comes on, checked to be exactly the one this version was built with. **Inside the installer, put in when wanted**. **A file to install by hand** | **Fetched when wanted** |
| May they be updated without a new Companion? | **Yes, on its own**: signed with the plugin key; old and new versions must be kept working together. **Only with a new Companion** | **Yes, on its own** |

### How it works

```mermaid
flowchart LR
  K[The whole tool kit] -->|game-tools split, as the installer is built| P[The plain kit, in the installer, with the hash of each package]
  K --> F[DthorgaRimWorldTools, on the same release]
  P --> C[The installed Companion]
  F -->|the plugin is on: fetched, its hash compared| C
  N[A newer package, signed, on the public list] -->|about once a day| C
  C -->|PHOBOS_MODKIT_GAMES| J[The kit, with the game's commands again]
```

| Part | How |
| --- | --- |
| What leaves the kit | The kit's `games/packages.json`. What any game needs of RimWorld's folder stays: the mod list, installs and the Workshop |
| What the installer says | `runtime/game-tools.json`: the kit's version, and each package's file, size and hash |
| When it is fetched | At the start, when a game is added or a plugin switched on, each hour while missing, and on **Try again**. Only while the plugin that owns the game is on, and the kind **A game's own tools** is on |
| From where | The release of this very version, `v` and its number; or a newer one the public list names for this kit |
| What is taken | The file with the hash the installer gave; or one whose list is signed by a key in `config/plugin-keys.json` itself. Then every file in it is compared with its list |
| Which kit it joins | One it names. The kit's `game-tools pack` names a kit only after loading every module, comparing every command and running the kit's tests on the pair |
| Where it is kept | `game-tools/` in the program's folder. The one before stays until the program next starts, since something may still be reading it |
| How the kit finds it | The host names the folders in `PHOBOS_MODKIT_GAMES`; `game-tools/in-use.json` says the same to a kit started by itself, as an AI program does |
| Withdrawn | `org.phobosdthorga.tools.rimworld` on the public list, with its version: the one made with comes back |

### Read this before changing it

- **Nothing of it runs beside the repository**, so the owner's own Companion never shows it. To see it, start the installed program with
  `PHOBOS_COMPANION_BUNDLED=1`, or use a PC without the repository.
- **A draft release can't be fetched from.** GitHub answers "404" until the release is published. Until then **From a file…** takes the
  ZIP that `npm run installer` leaves in `companion-game-tools`, in the build folder, or the one attached to the draft.
- **The installer and the package are one build.** Building the installer again may make another package; `release-files.mjs` refuses a
  pair that doesn't match.
- **A fix sent out by itself may touch only files that go into the package.** Anything else needs a new Companion.

### Agent's choices, for the owner to revise

| Choice | Why |
| --- | --- |
| **The package holds only the game's part of the kit**, not a second whole kit | Two games' packages can stand side by side, and it is 3 MB, not 20 |
| **The one made with the Companion needs no signature** | The installer carries its hash, and the installer itself is signed. It works today, before the plugin key is made |
| **An authorised author can't sign one** | These tools may write files and start the game, as the kit's own do. A plugin's may only read |
| **A switch of its own in Going online**, on from the start, and asking before it goes off | It is fetched by itself, and without it a game's pages stand empty after the next version |
| **The game's pages stay in view while it is fetched**, under a line that says so | Every page shows what any game has meanwhile, and is read again once the tools are in |
| **Only RimWorld comes apart** | The other games have one small adapter each |

**Honestly measured:** it takes about 2 MB off a 21 MB installer. What it gives is a Companion that holds nothing of a game you don't mod,
and fixes to RimWorld's tools without a new installer.

**What a next game needs:** in the kit, a row in `games/packages.json`, its `commands.py` and two lines; here, a plugin that owns the game
in `config/plugins.json`. A test fails until it has one.

## Where the owner's own plugin lives

**The first one lives in the open, for any game** (the owner's answer by card, 4 Dec 2026: [art-and-sound.md](../art-and-sound.md)). What follows is for
one that should stay private.

**Agent's proposal: a private repository beside the others**, built into a signed `.dthorgaplugin` the owner installs like anyone
else. The public repository then never needs to know it exists. Agents cannot make repositories here, so the owner would make it.

## Open questions

None. Which plugin of the owner's own should prove the format was answered on 4 Dec 2026: their art and sound tools
([art-and-sound.md](../art-and-sound.md)).
