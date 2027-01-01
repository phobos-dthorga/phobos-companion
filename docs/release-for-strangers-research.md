# Ready for strangers: the release audit read again, signing, Linux, and being found

**Status (31 Dec 2026): research only. Nothing is built, and nothing was built or installed to find it.** Read from our own files and from
Microsoft's, Tauri's, SignPath's and each listing's own pages on 31 Dec 2026, then checked a second time; where the check disagreed, its
answer stands here. It serves [meeting-the-goals.md](meeting-the-goals.md), and reads [release-audit.md](release-audit.md) again for a new
first person: **someone with Claude Code and git, no game, none of our repositories, perhaps on Linux.**

**Since then: Linux is built, as a preview (0.255.0, 1 Jan 2027): [linux.md](linux.md).** What this page says of Linux is how it stood before.

**The answer: the first run is mended; three things still stand in the way.** Nearly every word before the window opens says "every game you
mod". The installer is unsigned, which costs more than the audit knew. Nothing is built for Linux.

Marks: **[C]** read in our files or a maker's own pages, **[R]** reported by users only, **[A]** the agent's own view. Sizes are small,
medium or large, never hours.

## Read this first (gotchas)

1. **An unsigned installer never earns Windows' trust** [C, [Microsoft](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation)]:
   "Unsigned files must build reputation anew with every update." We release often, so the warning would never fade [A]. Smart App Control
   on Windows 11 "will block execution of unsigned files unless the file has a positive reputation".
2. **A certificate does not end the warning at once** [C, same page]: a new one is "flagged as unrecognized until reputation accumulates".
   What it gains is that trust then carries from one version to the next, "signed using the same publisher identity".
3. **SignPath's free signing and paid extras may not fit together** [C, [terms](https://signpath.org/terms)]. A project "must use an
   OSI-approved Open Source license without commercial dual-licensing for all components", and "may not contain any proprietary, non
   open-source component", "especially code published by a maintainer or an affiliated person/organization". The terms say nothing of an
   extra sold apart. **Ask SignPath before the money shape is fixed** ([money-research.md](money-research.md)).
4. **[signing.md](signing.md) is wrong about the Microsoft Store.** It says "Free" and "No warning". That is true of an MSIX package, and
   "Currently Tauri only generates EXE and MSI installers" [C, [Tauri](https://v2.tauri.app/distribute/microsoft-store/)]. For those, "The
   binary and all of its Portable Executable (PE) files must be digitally signed" by a trusted authority
   [C, [Microsoft](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements)]. So the Store
   needs a certificate too, and for every program inside, not only the setup file.
5. **The window's "no network at all" is a Windows setting** [C, `src-tauri/tauri.conf.json:23`]: the line that cuts it off is WebView2's
   own. On Linux only the content policy would stand behind what [privacy.md](privacy.md) promises [A; nothing was run].
6. **A Linux build would have no updates and no check today** [C]: `src-tauri/src/updates.rs:96` bars the updater off Windows, and both of
   the Companion's workflows run on Windows alone. The kit's own tests do run on both.

## The release audit, for the new first person

| Finding | Now | Why |
| --- | --- | --- |
| A1, A3 (the kit and the games list are found) | Done; matters less | No games list is needed since 0.240.0 |
| A2 (Python carried in) | Done on Windows; **matters more** | The Python carried is the Windows one (`scripts/installer.mjs:24`) [C] |
| A4, B7, B2 (compiled tools, other programs, install adapters) | Matter less | They serve games [A] |
| A5 (git) | Matters less | This person has git |
| B1 (what a repository must hold) | **Matters more** | Their repositories have no changelog in our shape [A] |
| B3, B4 (words that assume the owner; the Guide) | **Turned over** | Features for agents were to be hidden, and their Guide entries "grouped last". They are now what the program is first for |
| B5 (signing) | **Matters much more** | Gotchas 1 to 4 |
| B6 (updates) | Done, Windows only | Gotcha 6 |
| C1 (one language) | The same | |
| C2 (Windows only) | **Matters much more** | People with many agent sessions are often on Linux or macOS [A] |
| C3 (privacy) | Done | [privacy.md](privacy.md) names the night's story, what it takes from a session's records, and that last words are kept nowhere [C] |
| C4, C5 | Done | |

## Words that assume a game [C]

| Where | The words |
| --- | --- |
| `README.md:3`, `tauri.conf.json:34`, `package.json`, `src-tauri/Cargo.toml` | "One desktop program for every game you mod" |
| `README.md:24` | "**It reads a list of your games**" |
| `README.md:68` | "**Choose where your mod projects are**, then **Add a game from Steam**." |
| `locales/en-AU.json:50` | "It shows what you need to know about the games you mod and the projects you work on…" |
| The same file, lines 16 and 19 | "Your games", the menu's and Home's title |
| The same file, lines 47, 4348, 4390 | "Your list of games couldn't be read.", and two more that name the games list |
| `guide/page-home.md:9` | "…for the game you are looking at" |

- **The installer's own words name no game**, and the window's title is plain [C].
- **"phobos-modkit" is in no word of the window** [C]. A stranger meets it in the README, the Guide's Tool kit entry, About, and as
  `phobos_modkit` in the lines the set-up gives to copy.
- **"games list" stands nine times** in the window's words [C]. A person with only project folders has one all the same.

The card `cc-first-words` asks when these change.

## Signing

| Way | Cost | Open to one person in Australia? |
| --- | --- | --- |
| [SignPath Foundation](https://signpath.org/terms) (the owner's choice, 23 Nov 2026) | Free | Yes, if it accepts the project: "we require a certain verifiable reputation", and gotcha 3 [C] |
| [Certum, for open source](https://shop.certum.eu/open-source-code-signing-on-simplysign.html) | €49, in the cloud [C]. How long it lasts and which papers it asks were not read on its own page | Yes. The certificate shows the person's own name after "Open Source Developer" [C] |
| Azure Artifact Signing | About US$9.99 a month [C] | **No**: "Individual developers must be located in the United States or Canada." Microsoft's two pages disagree on whether an Australian organisation may |
| The Microsoft Store | Registration is free for one person [C] | Gotcha 4 |

**My lean** [A]: ask SignPath the question in gotcha 3 first. Certum is the way that depends on nobody's judgement of the project.

## Linux

**The owner's choice, 31 Dec 2026, by card: "Linux next, before signing"**, with server features to be explored: [linux-and-servers.md](linux-and-servers.md).

**What Tauri gives** [C, [tauri.app](https://v2.tauri.app/distribute/appimage/)]: deb, rpm and AppImage are built in. **Only AppImage is named
for the updater.** Build on "the oldest base system you intend to support". A blank window on some NVIDIA cards has a workaround, to ship
"only … if you have verified your app is affected".

**What is ready** [C]: the host has Linux branches for the key store, opening an address, editors, process groups and the plugin frame. The
kit's coordination parts (`away`, the night's story, the file lock, paths) have Linux and macOS paths, and its tests run on Ubuntu.

**Where the real work is** (sizes [A]):

| Place | The work | Size |
| --- | --- | --- |
| `scripts/installer.mjs` | A Python to carry for Linux; today it builds the Windows setup only | Large |
| `tauri.conf.json` | A second kind of bundle, and gotcha 5 proved again | Medium to large |
| `.github/workflows/`, `scripts/release-files.mjs` | A Linux machine, its files' names, and one update list for two systems | Medium |
| The kit's compiled tools (`programs bundle`) | Built for Linux | Medium |
| `src-tauri/core/src/process.rs` | Nothing ties a started program to ours off Windows | Medium |
| `src-tauri/src/view_picture.rs:86` | "a picture of the window is drawn only on Windows so far": screen notes | Medium |
| `src-tauri/src/updates.rs:96`, `core/src/kit.rs:94` | The updater's bar; the carried Python's name | Small each |
| Kit `away.py` | Idle time is read on GNOME, or with `xprintidle`; elsewhere "cannot tell" | Small |

Most of the kit's Windows-only lines are in game tools (measuring, memory, dumps), which this person does not use [C].

## Where strangers look, and what each asks [C]

| Place | What it asks | Open to us now? [A] |
| --- | --- | --- |
| [winget](https://learn.microsoft.com/en-us/windows/package-manager/package/repository) | A manifest by pull request; an installer that can run silently. Neither page read speaks of signing. Its policy 1.8.2 asks that donations go through "a secure purchase API" | Yes |
| **A Claude Code plugin marketplace of our own** ([page](https://code.claude.com/docs/en/plugin-marketplaces)) | One `marketplace.json` in a repository. A plugin may carry "skills, agents, hooks, and MCP servers". Claude Code warns that plugins run code, and does not update another's marketplace by itself | Yes. **It could carry our hooks**, which today a person copies by hand |
| [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code/blob/main/CONTRIBUTING.md) | Its web form only, and "must be created by human beings". Fourteen days old, or a hundred stars: read as either, to check | **The owner's own hand** |
| [Scoop](https://github.com/ScoopInstaller/Extras) | "at least 100 stars or 50 forks" | Not yet |
| [Homebrew](https://docs.brew.sh/Package-Acceptance-Policy) | 75 stars, or 225 when the maker submits it; thirty days old | Not yet; there is no macOS build |
| [Show HN](https://news.ycombinator.com/showhn.html) | Something people can try; the maker answers | Yes; better after signing |

## What nobody has tried

- **The installer on a second computer.** Still so, from [first-run-with-agents.md](first-run-with-agents.md).
- **Any Linux build**, and whether the window stays off the network there.
- **Whether SignPath takes a project whose maker also sells an extra apart.** Only SignPath can say.
- **Not opened**: Certum's page of papers needed, winget's own repository rules, r/ClaudeAI's rules.
