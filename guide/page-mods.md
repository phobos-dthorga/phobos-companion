---
title: Mods
kind: page
page: mods
go: mods
words: install, update, backup, go back, restore, build, encode, textures, version, committed, clean copy
see: task-before-playing, task-install-committed, task-docs-only-changes, task-go-back, task-back-up-mod, term-backup, term-changelog-entry, term-build, term-textures, term-last-reading, term-tool-lines
---
**Your installed mods, beside what installing from the repository would bring.** The page for updating, going back and backups, in three tabs. A tab says when something waits in it. It opens with [its last reading](term-last-reading) while it reads again, and coming back to the window reads it again only when something changed.

### Before you play
Whether anything needs building, installing or encoding, with a button for each: **Build now**, **Install everything that changed** and **Encode their textures**. A mod in the repository that was never installed is named on a line of its own, with **Install for the first time**: it is there for you to choose, so **Ready to play** still shows beside it. **Only what's committed and safe** has **Install only what's committed and safe**: it [installs only finished updates](task-install-committed), from a clean copy of the last commit on GitHub, and names each update that waits and why. It also says what updated [since you last played](task-what-updated), with **Check what they mean for ours** to see whether those updates touch our mods, and [Settings to look at](task-new-settings) lists every mod setting added, removed or given a new default. Where you work with AI agent sessions, **Ask a session** [sends the whole panel with your question](task-ask-session).

### Installed and backups
At the top, [when only a mod's docs differ](task-docs-only-changes): show it as an update (as before) or quietly. Then each mod, under its repository:

- **Installed now** and **After installing**, side by side: the [changelog entries](term-changelog-entry) each copy has, the files that would change, settings, and in-game tests to look out for.
- **The line under a mod** (0.253.0) says what matters most about the version in your game, such as new errors in its first run or test rows that wait for your word. Press it, and **About this**, on the right, tells the rest. Each in-game test to look out for opens its row on [Tests](page-tests).
- **Only its changelog's words differ** on a mod whose changelog was only reworded, or had lines taken out of older versions: nothing in it is new or gone. The rewordings and the **lines trimmed** are folded away under their own headings; open one to read them.
- **Install from the repository** and **Back up the installed copy**. Each asks first, in words.
- **Backups**, newest first. **What going back changes** shows what you would gain and lose; **Go back to this** does it. **Remove repeated backups** deletes backups that repeat the one before them, keeping the oldest of each run. **Keep each file once** packs backups still kept as a zip or a folder.

- **Compare** beside a changed picture or sound in **Show the files**: installed now against **In the repository**, or against a
  backup, with the same views as the code viewer. See [Compare a changed picture or sound](task-compare-pictures-sounds).
- **Compare pictures with their encoded textures** on a mod (where the game's tools pair them): each picture beside the texture the
  game loads in its place, turned the right way up. **Stale** ones show an old picture in game.

### Textures
The active mods whose [textures](term-textures) want encoding, each with how many would show an old picture, how many were never encoded, and how many a picture-loading mod unpacked. **Encode their textures** is on Before you play.

**Installing, going back and encoding wait until the game is closed.** Building does not. **These buttons change your installed mods and encode textures, Workshop mods' too**, always asking first.

A repository opts in with `config/installs.json`: see [make a repository ready](task-repository-ready).

### Keys
- **2** opens Mods.
- {key:about.this} goes to **About this**, and back.
- **;** and **'** step to the tab before or after; {key:tab.1} to {key:tab.5} jump to the first five tabs by their place, and {key:tab.6} to {key:tab.9} to the next four. **Left** and **Right** move along the tabs when one has the keyboard. Each tab is a step of the trail, so **Back** returns to the tab you left.
