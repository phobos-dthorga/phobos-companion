# Plugins: a plain Companion for everyone, and the owner's own on top (design, 3 Dec 2026)

**Status (3 Dec 2026):** **slice 1 is built** (0.133.0, not tested on screen): the four groups of features that come with the
program can each be switched on or off. **Installable plugins, signing and plugins' own pages (slices 2 to 5) are designed, not
built**, and wait for the owner's word.

**The owner's request** (3 Dec 2026): "Are you able to look back in my older, non-recently updated, GitHub repos where I've been
programming with Rust, Svelte, TypeScript, etc. ... and was bearing through some kind of plugin system? Because I think it's time
we implemented this kind of thing with regard to Companion so that the separation of what I personally desire for it can be kept
differentiated to a more, genericized, husk that is kept for mainstream, public, use."

## Read this first (gotchas)

- **A plugin today is a switch, not a file.** The four plugins are rows in `config/plugins.json`, inside the program. Nothing can
  be installed from elsewhere yet.
- **Off is refused by the host, not only hidden**: the plugin's tool kit commands are taken out of the manifest that presses are
  checked against (`companion_core::plugins::without`). A page reached by an address says its plugin is off.
- **Two things a switch does not reach**: the daily run of safe copies, which is Windows' own scheduled task, and the read-only
  tools a model is handed (`mcp call`), which the kit checks by itself.
- **A running plugin will not be locked in.** A separate process contains a crash, not a bad intention: it can touch whatever the
  person's Windows account can. WyrmGrid's documents say the same of its own. No text here or in the program may call it a sandbox.
- **Signed means "from whom, and unchanged"**, never "safe".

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
slice 3 its own pages, under the conditions below. Themes, Guide entries and everything else a person brings in stay data.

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

## Slice 2: plugins installed from a file (designed)

**What is in one** (agent's proposal): a ZIP named `.dthorgaplugin`.

| Part | What it holds |
| --- | --- |
| `plugin.json` | Format version, id (`org.example.name`), name, author, version, the Companion versions it fits, what it adds, what it asks for, and every file with its size and SHA-256 |
| `themes/`, `guide/` | Data, checked by the checks those already have |
| `tools/` | Python programs that print the kit's envelope, with a list of commands in the kit's manifest shape (`effect`, `surface`, `game`, options) |
| `pages/` | Slice 3 only |
| `signature` | Signs the whole list of files, when it is signed |

**How its tools join in.** The host adds the plugin's commands to the manifest every check reads, each remembered as that
plugin's. So pages find them by `surface`, the report viewer draws them, and the existing gates hold them, with no second system.
They run with the Companion's own Python, `-I`, a cleared environment, time and output limits, and the process tree ended on Stop.

**What it must ask for**, shown in words before approval, refused otherwise: reading a game's files, reading the listed
repositories, writing in its own folder, going online (each address named), running other programs. **A command's `effect` is the
author's promise, not a wall**; the approval card says so.

**The steps stay separate**: look at a file, install it, approve what it asks for, switch it on. A new version that asks for more
waits for a new approval. One version back is kept. Removing it says what it kept and asks whether that goes too.

**Only ours at first**: until slice 4, only a plugin signed with our key installs.

## Signing (slice 2, designed)

- **A key pair for plugins of its own**, made by the owner as the updater's was (`releases.md`), and **never the updater's**: losing
  one must not lose the other. Agents never make, see or hold it. The public half is in the program.
- **The signature covers the list of files and their hashes**, so one changed byte unsigns the plugin.
- **Authorised authors** (slice 4): the owner signs an author's public key with ours, and the author signs their own plugins. The
  owner never has to sign other people's files one by one, and can withdraw an author.
- **Withdrawing** needs a list the Companion can read. It goes with the data feeds (`online.md`), and is checked when a plugin starts
  if the list was read; offline, the last list read stands.

| Plugin | What the person sees |
| --- | --- |
| Signed by us, or by an author we authorised | One plain card: who made it, what it adds, what it asks for. **No wall of warnings** |
| Not signed, data only | The same plain card, saying it is unsigned: it runs nothing |
| Not signed, with tools | A warning card: it runs as you, and the Companion cannot stop it harming your files |
| Not signed, with its own pages | **The full warning**, on a page of its own: what could happen, in plain words; that House D'thorga did not make or check it and is not responsible for it; a tick, then a press. Asked again for each new version |

**The warning's legal words are the owner's to settle** before slice 4. The program's MIT licence already says it comes without
warranty; whether a warning adds protection, in Australia or elsewhere, is a question for someone qualified, not for an agent.

## Slice 3: plugins' own pages (designed; a trial comes first)

**A plugin's page never shares the Companion's own window code.** Agent's proposal: each runs in a frame of its own inside the
page, with scripts allowed and nothing else: no reach into the Companion around it, no files, no network and none of the
Companion's commands. It is handed the theme's colours, the language and the game shown, and it may ask for one thing, **its own
plugin's tools**, through a small message door the host checks like any other press.

That is safer than the question card said, which warned that such a page could press the Companion's own buttons: in a frame of
its own it should not be able to. **This is unproven.** The first work of slice 3 is a trial that tries to break out: calling a
Companion command from the frame, reading the page around it, reaching the network. If the desktop framework (Tauri) cannot keep
the frame out, own pages wait, and the owner is told.

Every page must also be usable by keyboard and readable in High contrast. The Companion can check some of that and say what failed;
it cannot promise it for someone else's page.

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
