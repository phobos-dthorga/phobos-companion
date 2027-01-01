# Release audit: what stands between the Companion and another person (20 Nov 2026)

**Status (20 Nov 2026):** written at the owner's request. **A1, A2, A3 and A5 are built in Companion 0.36.0** (the installer carries its own Python and tool kit, the games list starts on First steps, and a missing git is said plainly); not yet tried on a clean PC. **B1 and B3 are built in 0.37.0, and B4 in part** (the Guide's entries from the kit and each repository are not); see "Built in 0.37.0" below. **A4 and B7 are built in 0.38.0** (the kit's compiled tools come ready-built; About leads to which other programs the tools use). **C3 is built in 0.61.0** (About lists what the Companion contacts). The rest is not built (checked 24 Nov 2026). The owner
answered four of the questions below. Written after
the owner said: "eventually, I wish to make Companion available to others. That's the greater view we should be taking with regard
to everything revolving around the Companion." The rule that follows from it is in `AGENTS.md` ("Design for a stranger").

## Read this first (gotchas)

Gallery conversion (0.166.0) adds an optional external tool: an installed FFmpeg for pictures that need a smaller JPEG copy.
It is not bundled. The kit finds it on PATH or through **FFmpeg for gallery pictures** in Settings → Folders, and explains
what to install when conversion needs it. Browsing the gallery and using already-small PNG, JPEG or GIF files need no converter.

- **From 30 Dec 2026 the first person is someone with agent sessions and no game** (the owner's direction,
  [coordination-centre.md](coordination-centre.md)); the person below is now the second. Read again for them on 31 Dec 2026 in
  [release-for-strangers-research.md](release-for-strangers-research.md): **B5 (signing) and C2 (Linux) matter much more, B3 and B4 are
  turned over, A4, B2 and B7 matter less.** The findings below keep their numbers and their words.
- **The person this is for** has never seen these repositories, may mod a game other than RimWorld, may not work with AI agents,
  may not read English, and installs the Companion on a fresh Windows PC from a download.
- **Findings are grouped by how soon that person would hit them:** A stops a first install working, B spoils the first hour, C
  is needed before calling it ready.
- **Sizes are small, medium or large**, never hours. Each finding names its options and the agent's lean; the owner decides.
- **Unverified claims are marked so.** Figures about other projects (installer sizes, a signing service's terms) were not checked
  against their own pages for this audit.
- Read beside the design record's "Where each page stands" table, which says what each page needs from a repository.

## A. Stops a first install working

| # | What stands in the way | What the person would see | Options (lean first) | Size |
| --- | --- | --- | --- | --- |
| A1 | **The program finds the tool kit and the games list by the folder it was built in** (`repository_root()` is fixed when it is compiled, `src-tauri/core/src/lib.rs`) | Every page fails: the kit is not found at a path on the owner's PC | **Ship the kit inside the installer** as resources and look there first (the variable stays for developers); keep the games list in the program's own data folder | Medium |
| A2 | **It needs Python 3.14 on the PATH** (`kit.rs`, `PHOBOS_COMPANION_PYTHON`) | The same failure, or a "python not found" message in technical words | **Bundle the embeddable Python for Windows** with the kit (the installer grows by roughly 10 to 20 MB, unverified); or find Python on first run and explain how to install it; or freeze the kit into one program | Medium |
| A3 | **The games list is made by hand** (`.local/games.json` beside the program; Home says to copy `config/games.example.json`); Add a game from Steam refuses when there is no list | A blank Home with instructions about a JSON file | **Start an empty list in the program's data folder on first run**, with a First steps welcome that adds games from Steam and picks the folder repositories live in | Small to medium |
| A4 | **The kit's Rust tools are built with cargo on first use** (`native.py`: the save index, among others) | Reading a save fails: "cargo is not installed; install Rust" | **Ship the tools built**, with the kit; build only for developers | Medium |
| A5 | **git is needed** for Home, Changes, the Timeline and the code viewer | Those pages fail with git's own message, or none | **Check for git and say plainly how to get it** (Git for Windows); bundling it is large | Small |

## B. Spoils the first hour

| # | What stands in the way | What the person would see | Options (lean first) | Size |
| --- | --- | --- | --- | --- |
| B1 | **What a repository must hold is written only for agents**: a `CHANGELOG.md` in this project's shape, and opt-in files (`config/test-evidence.json`, `config/installs.json`, `config/decisions.json`) | Pages that say a repository has nothing to show, with no way to learn why | **A "Make your repository Companion-ready" part of the Guide**, with small examples of each file, and each page saying which file it would read | Medium |
| B2 | **Installing, backing up and going back work only where the kit has an install adapter** (RimWorld) and the repository has its own install script | The Mods page has little to offer for any other game | A **simple general adapter** (copy a mod's folder into a chosen mods folder, keeping a backup) for games that need nothing more; game adapters where they do | Large |
| B3 | **Words that assume the owner**: the NAS and Synology in the records backup (4 and 1 times), Waylith in the Mods page's textures (5), AI agents (20), Steam (19, mostly fair) | Puzzling words; agent features with nothing behind them | **Features for agents shown only where a repository uses them** (decisions, claims, notes), with a setting; Waylith's lines only for games where it applies; NAS worded as "a backed-up folder" | Small to medium |
| B4 | **The Guide is written for the owner**: no First steps, no repository conventions, agent features not marked optional, English only | Help that assumes what they don't have | **First steps and repository entries; agent entries marked optional; entries also from the kit and each repository** (plain text, checked by the host, kept apart by where they came from, with a format version) | Medium |
| B5 | **The installer is not signed** | Windows SmartScreen warns of an unrecognised program before it installs | **Say so in the download page and the Guide**; look into free signing for open-source projects (SignPath Foundation offers it, unverified) | Small to medium |
| B6 | **Updates come from the repository it was built from** (About; "ask an agent session to build it") | No way to learn of or get a newer version | **Releases on GitHub**, and Tauri's updater with signed update files. **Built in 0.85.0** ([releases.md](releases.md)); the owner's key in 0.85.1, the first release | Medium |
| B7 | **Some tools need more programs**: .NET (assembly reading, the Memory page), ilspycmd (decompiling), RimSort's todds (texture encoding), Steam | A tool that fails when it is first used | **Each tool says in words what it needs and where to get it** (most already do); the Guide lists them per page | Small |

## C. Before calling it ready

| # | What stands in the way | Options (lean first) | Size |
| --- | --- | --- | --- |
| C1 | **One language**: the interface's words are in one catalogue (Australian English) built to be translated; the Guide is English only | Language folders for the catalogue and the Guide, falling back to English entry by entry; a language choice in Settings | Medium |
| C2 | **Done as a preview in 0.255.0** ([linux.md](linux.md)). Was: **Built and checked on Windows only**, though Tauri and most of the kit run elsewhere and the owner prefers Linux | A Linux build next, after the first Windows release | Medium to large |
| C3 | **Privacy is not stated anywhere a person would read it** | **Built in 0.61.0**: About lists every kind of call to the internet, the address each contacts and whether it is on, beside the Mod list's Steam calls, and the Guide has "Choose what the Companion asks the internet". From 0.61.0 the Companion does go online by itself (gate lights, `docs/online.md`), keyless, reading public pages only; nothing is sent about the person. **From 0.71.0 one kind sends the person's own text**: AI services (`docs/ai.md`, A2), off until switched on, only what the page showed them, on their press, with their own key kept in the system's key store. A stranger needs a model on their own computer, a program they already log in to (0.115.0: Claude Code, Codex or Gemini CLI, no key), or a key from an online service to use it: optional, and the Guide says how | Small |
| C4 | **Licences of what would be bundled** | MIT for the code and the art clause for the crest are in `LICENSE`; add Python, the kit and the built tools to `THIRD_PARTY_NOTICES.md` when they are bundled. **Built in 0.216.0**: every licence text travels with the installer and each game's tools, About opens them, and the gate fails when one is missing. **Releases 0.85.1 to 0.215.1 went out without them**. **Decided, to build: the Visual Studio add-on's Microsoft files** (the owner, 27 Dec 2026: the 2026 packages, without what isn't covered; [below](#the-visual-studio-add-ons-microsoft-files-c4)) | Small |
| C5 | **Something's off goes to agent sessions only** | For others: an opt-in way to turn a note into a report they send themselves, showing exactly what would be sent. **Built in 0.100.0** (the owner's choices by card, 25 Nov 2026): a GitHub issue filled in, opened in their browser to submit themselves, with their words, the page and versions, and the picture saved for them to drag in | Medium |

## The Visual Studio add-on's Microsoft files (C4)

Read on 24 Dec 2026, from the licence files inside Microsoft's packages and Microsoft's own pages. **Not legal advice.** The choice was
the owner's: card `vs-addon-microsoft-files`, answered 27 Dec 2026 ([the answer](#the-owners-answer-27-dec-2026)). Every release that carries the add-on (since 0.151.0) has these files.

**May an add-on ship them? Not by the terms of the packages we build with (17.14); yes, for some, from 18.12.**

| Files in add-on 0.3.0 | 17.14, what we ship | 18.12 and 18.13 | Can the build leave them out? |
| --- | --- | --- | --- |
| `Microsoft.VisualStudio.Extensibility`, `.Contracts`, `.Framework` | Sharing forbidden | **Allowed** | No: our code calls them, and Microsoft's build ships them |
| `Microsoft.VisualStudio.Utilities` | Sharing forbidden | **Allowed** | Perhaps: Visual Studio 2026 has a shared copy |
| `ProjectSystem.Query`, `CoreUtility`, `Imaging.Interop.14.0.DesignTime`, `Microsoft.ServiceHub.Resources` | Sharing forbidden | No permission found | It builds without them; loading not tried |
| `RemoteControl`, `Utilities.Internal` | Sharing forbidden, in terms given by address | The same | It builds without them, and Visual Studio 2026 has shared copies; loading not tried |

- **The 17.14 terms** ("Visual Studio Add-ons and Extensions", section 4): you may not "share, publish, rent, or lease the software", or
  "combine it with any of your applications for others to use". The search for 0.216.0 found no permission; this is an outright ban.
- **The 18.12 terms add "Redistribution Rights"**: object code, as part of an extension for Visual Studio, unmodified, not on its own,
  with a copy of the terms and every notice kept.
- **The two by address**: [Remote Control](https://visualstudio.microsoft.com/mt736441/) and
  [Internal Utilities](https://visualstudio.microsoft.com/mt736439/) ban sharing too. RemoteControl's package links to the
  [Telemetry](https://visualstudio.microsoft.com/mt736442/) terms, which read the same.
- **Microsoft's lists of files that may be passed on** ([2022](https://learn.microsoft.com/en-us/visualstudio/releases/2022/redistribution),
  [2026](https://learn.microsoft.com/en-us/visualstudio/releases/2026/redistribution)) name none of them.
- **Microsoft's build puts them in.** Its 17.14 targets leave out twelve assemblies the extension host supplies, and pack the rest.
- **The trial builds**: 18.12 needs .NET 10 and makes an add-on for Visual Studio 18.12 or newer only, so **Visual Studio 2022 is
  dropped**. Both it and 17.14 build with the last six files left out. `Extensibility` names `ProjectSystem.Query`, so a missing file
  could still fail when the add-on runs.

**Unknown**: whether the add-on loads without those files; how Microsoft regards add-ons built with the older packages, which its own
tools fill this way; whether the 18.12 permission was meant to reach back.

### The owner's answer (27 Dec 2026)

Every option offered, the chosen one first. **Not built yet.**

- **Chosen: move to the 2026 packages, and leave out what isn't covered** (the lean). The add-on then needs Visual Studio 2026 (18.12 or
  newer), and Visual Studio 2022 is dropped. The owner tries it once in Visual Studio before it goes out.
- Stop shipping it; people build it themselves. **The fallback** if the add-on won't load without the six files.
- Ask Microsoft first, and leave it as it is meanwhile.
- Leave it as it is.

## Built in 0.37.0: it speaks to a stranger (B1, B3, part of B4)

| # | What was done | Left |
| --- | --- | --- |
| B1 | **Make a repository ready for the Companion**, a Guide entry: what each page reads (git and a `CHANGELOG.md`; the optional `outstanding-work.md`, `test-evidence.json`, `installs.json`, `settings.json`, `decisions.json`). Changes, Mods and Tests, with nothing to read, say so with a button to it; Tests names its file | Small examples of the JSON files live in the kit's docs, which the Guide cannot link to yet |
| B3 | **Features for agent sessions are hidden unless switched on, or detected** (the owner's answer; from 0.240.0 Claude Code having worked on the PC counts, and [the first run](first-run-with-agents.md) needs no game): Settings' "Features for AI agent sessions" offers When a repository uses them (the default), Always and Never, and says what it found. Hidden, there is no Something's off or its key, no Decisions page, key or note, no screen notes and no claims board. The NAS is "your backup" in words and the Guide; Waylith is named only where a mod's textures are affected, and explained | About still says "ask an agent session" to build the installer: that goes with B6 |
| B4 | **Entries for agent sessions are marked** (`for: agents`), grouped last, with the way to show those features; First steps (0.36.0) and the repository entry are there; entries name `test-pass apply` rather than an agent | **Entries from the kit and each repository** (namespaced, versioned, checked by the host), and other languages (C1) |

## Built in 0.38.0: its tools are ready to use (A4, B7)

| # | What was done | Left |
| --- | --- | --- |
| A4 | **The installer carries the kit's compiled tools ready-built** (kit 1.62.0's `programs bundle`): the XML indexer, so reading a save needs no Rust, and the assembly reader, needing only the .NET 10 runtime. The installed kit finds them before building anything | The .NET 10 runtime is not carried: the Code map's C# links and the patch pages need it installed (B7 says so) |
| B7 | **One answer to "what else is needed?"**: kit 1.62.0's `programs status` (git, the two compiled tools, .NET 10, the diagnostics tools, ilspycmd, Steam, a game's own), on Reports and from a button on About; a Guide entry lists which page needs what | Each tool's own refusal already names what it lacks; none was reworded |

## Added in 0.50.0: pictures and sounds in the code viewer

What it adds to what stands between the Companion and another person, all small, and none of it needing anything installed:

| What | Why it is safe enough | Left |
| --- | --- | --- |
| **The window's content policy allows `media-src 'self' blob:`**, so it can play a sound it decoded itself | Only addresses the window made from bytes the host handed it; nothing from the network | None |
| **Open with its own program** writes a copy into the program's own folder (`opened-copies`) and asks the system to open it | Only for a kind the kit named as media (never a program or an unknown kind), only on a press; copies are let go after a day | On Linux and macOS it uses `xdg-open` and `open`, unchecked |
| **Save a copy** writes one file where the person chose in the system's Save dialog | The host writes only the path the dialog gave | None |
| **Pictures and sounds outside the repositories are read** (0.53.0): a mod's installed copy and backups, each mod's preview, its encoded textures | Only a file a kit answer named in this run, of a picture or sound kind, at most 64 MB; nothing is written | None |

## Already right

Much of the foundation already suits others, and should be kept so:

- **Multi-game from the start**, with **nothing personal built in** (a standing rule since 19 Nov 2026), and pages that say in words
  when a game cannot use them.
- **What others bring is data, checked by the host**: themes since 0.33.0, as OnAir WyrmGrid's ADR-0009; the Guide's entries are
  the next.
- **The host checks every request** against the kit's manifest, and the window never names a path to write.
- **Local only**: everything is kept on the person's own PC, with its own records backup.
- **Accessible**: keyboard routes for every common move, accessibility audits in the tests, dark first, a High contrast theme.
- **The Guide**, F1 on every page, kept current by a rule and tests.

## Proposed order (agent's lean)

1. **A clean PC can install it and start**: A1, A2, A3 and A5 together. The milestone: a fresh Windows account installs it, adds a
   game from Steam, and sees Home, Changes and Game files work.
2. **It speaks to a stranger**: B3, B4 and B1, so the words, the Guide and a repository's opt-in files make sense without us.
3. **Its tools are ready to use**: A4 and B7.
4. **It can be handed out and kept current**: B6 and B5, then a first public release.
5. Then C1, C2, C5 and B2 as each earns its place; C3 and C4 with the release.

## Questions for the owner

**Answered (20 Nov 2026):**

| Question | The owner's answer |
| --- | --- |
| Bundle Python and the kit inside the installer, so nothing else need be installed first (except git)? | **Yes, bundle them** |
| When features for AI agents (claims, screen notes read by sessions, decisions) aren't in use? | **Hidden unless switched on, or otherwise detected**: shown by themselves where a repository uses them, otherwise off until turned on in Settings |
| Where should releases live? | **GitHub Releases** (the phobos-companion repository) |
| Which part first? | **A clean PC can install it and start** (A1, A2, A3, A5) |

**Answered (23 Nov 2026):**

| Question | The owner's answer |
| --- | --- |
| Sign the installer? | **SignPath Foundation**, the free signing for open-source projects (B5). Its conditions, and what else going online would add, are in [later.md](later.md#going-online), O6 and O1; researched for the owner on 25 Nov 2026 in [signing.md](signing.md) |

**Still open:**

| Question | Agent lean |
| --- | --- |
| Which platform after Windows? | Linux, after the first Windows release |
| Should the general Mods adapter (B2) come before a first release? | No: after, once someone asks for a game that needs it |
