---
title: Home
kind: page
page: home
go: home
words: where was I, start, overview, last time, summary, unfinished, uncommitted, handoff, left over, who left it
see: page-sessions, page-story, task-off-to-sleep, task-first-steps, term-repository, task-repository-ready, task-agent-features, task-safe-copies, task-going-online, task-after-a-crash, task-ask-session, page-drivespace
---
**Where was I?** The page to come back to after a break, for the game or project you are looking at (chosen at the top of the window). Under its opening sentence (how long since you were here, and the last thing you did) is **Start the game** ({key:game.start}; **Shift + G** since 0.160.0, when Search took Shift + S), with the arguments it starts with beside it when there are any; change them on the Mod list or in Settings → Games. Then come three tabs; **Alt + 1, 2, 3** jump between them.

**Where you work with agent sessions**, a line above the tabs says which session has the PC, how many wait, and how many wait for you.
**Open Sessions** shows [the whole picture](page-sessions), and **The night's story** shows
[what they did while you were away](page-story). **I'm off to sleep** turns their questions back until you are here again (see
[go to sleep while sessions keep working](task-off-to-sleep)).

### Needs you
**Everything waiting on you, one line each, with its button.** Nothing else is on this tab, and when nothing waits it says so. The tab's name says how many wait. A line marked down its edge needs you first. Any of these may show:

- **A newer version of the Companion is ready**, and **a program the pages use isn't here**.
- **Settings to look at**: mod settings added or changed since you last looked.
- **Your mod list**: problems in it, or new errors after your last change.
- **The checks found something** in your newest save (see [find out whether my game is in a state it should never be](task-check-saves)).
- **A program crashed**, and **after the unexpected shutdown**: files a crash or power cut left empty or filled with zeros, and a game's Workshop mods Steam took away (see [find out what a crash or power cut did](task-after-a-crash)).
- **Decisions** and **picks** waiting for your answer, and open **[screen notes](term-screen-note)**, when you work with [AI agent sessions](task-agent-features).
- **What is worth knowing of your agent sessions**: one that waits for you, one that left a question or has grown long, finished work that stopped twice, a
  handoff nobody started. **Not now** puts a line away for two weeks. [Settings](page-settings), **Games**, has a switch for each.
- **What was turned back while you were away**, for a day. Questions are on Decisions; a plan is in its session's own file.
- **What a plugin you added found**, with its name and when it looked (see [choose what a plugin does](task-plugin-settings)).
- **A drive is getting full**, or nearly full, with what is free (see [Drive space](page-drivespace)). **Remind me in a week** puts it off, unless it gets worse.
- **Texts to look at again**: words your players read that somebody doubted, or that changed since they were answered (see [Texts](page-texts)).
- **Your records want a copy**, **mods ready to publish**, and **room to clear**.

**Ask a session** on a crash, a failed check on GitHub or another author's changed code, where you work with AI agent sessions, sends it [with your question](task-ask-session).

### Recent work
- **Your games and projects**, each with when you last worked on it, and **Look at this** to switch to another.
- **Left unfinished:** files changed but not yet committed, with when they were last changed and, where you work with agent
  sessions, which session claims that repository on the board. "No session claims it" often means a ChatGPT session, or one that
  ended, left it.
- **Handoffs waiting:** notes a session left for a later one, still in a repository's `docs/` folder, with when each was written
  and its own "Where it stands" line. A handoff whose work is built should move to `docs/history/`: ask a session to move it.
- **The latest work**: the newest commits in its repositories. Each opens its code.
- **Not released yet:** mods with changelog entries no released version holds; each opens its changelog on the Changes page.
- **Open work**, from each repository's list of what is still to do, where it keeps one (see [make a repository ready](task-repository-ready)).

### Repositories
- **Checks on GitHub**, for each repository: commits not pushed, files changed, and whether its last push passed its checks, with any nightly run that has stopped. **Look now** asks GitHub at once; **Going online settings** switches it off (see [choose what the Companion asks the internet](task-going-online)).
- **Their code changed**, when a repository's nightly watch found commits in other authors' public source that touch a method your code names. An early warning: read the commit before acting.
- **Safe copies**, for a repository that lists what cannot be made again (see [safe copies](task-safe-copies)).
- **Which [tool kit](term-tool-kit) each repository uses**, how far behind the newest it is, and what moving its pin would bring.
- Any repository that **couldn't be read**.

The very first time, with nothing on your list yet, Home shows [First steps](task-first-steps) instead, with your sessions' line and what waits for you above them where you work with agent sessions. If **git** isn't installed, a line at the top of every page says so, with where to get it.

### Around the window
- **The pages are listed down the left**, [one side at a time](task-page-list): **Agents** (where you work with [agent sessions](task-agent-features)), **Games** or **Code**, each page with its key beside it. A number beside a page says how many things there wait on you. No number means nothing waits. The number on a side's button counts what waits on its pages.
  - **Mod list:** problems and warnings in your list of active mods, plus how many mods a sort would move.
  - **Logs:** new errors the game's first run showed after your last change to the mod list.
  - **Mods:** things to do before you play (a build, changes not installed, textures to encode), updates that changed a method your mods patch, and mod settings to look at.
  - **Tests:** rows the game saw working that nobody has judged.
  - **Texts:** those doubted, and those whose words or code changed since they were answered.
  - **Reports:** what the save checks found in your newest save, faults and things worth a look together.
  - **Decisions** and **Picks:** those waiting for your answer.
  - **About** shows a mark, not a number, when a newer version of the Companion waits.
- **The numbers come from scans made by themselves**, which only read: when the Companion starts, on **Look again**, and when you come back to its window after five minutes or more away, such as after an update (fifteen while a game runs).
- **The panel on the right of every page** says where what you see comes from and how the tools are. **What the colours mean** is one line there: press it, or **Tab** to it and press **Enter** or **Space**, and it opens; the same closes it. It stays as you left it while the window is open. In a narrow window the panel is under the page.
- **The game you are looking at is at the top**: press it to choose another, each with when you last worked on it.
- **Settings, Mods and About are in tabs**, one part at a time; a tab says when something in it needs you.
- **Anything that takes a while shows a progress bar**: what it is doing, the steps already done, and a count where the work can be counted (else about how long is left, from last time). A strip along the bottom follows any work, on any page.

### Keys
- **1** opens Home. **[** and **]** step to the game before or after. **R**, or **Look again** at the top of the window, reads the page you are on again, and with it the games, their repositories and the numbers beside the pages. It works on every page; what you have not saved stays.
