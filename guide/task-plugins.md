---
title: Switch a plugin on or off
kind: task
go: settings?panel=plugins
words: plugin, plug-in, extension, add-on, hide, show, missing page, publish, safe copies, RimWorld, agents, optional, simpler
see: term-plugin, task-add-plugin, task-agent-features, page-settings
---
**A [plugin](term-plugin) is a group of features you can do without.** Each is on by itself where something on this PC uses it.

1. Open **Settings** (the **S** key), on the **Plugins** tab.
2. Under the plugin, press **When something uses it** (the usual), **Always** or **Never**. It takes effect at once.

Each panel says whether the plugin is on now. Open **What uses it on this PC** to see why.

Plugins you [added from a file](task-add-plugin) are on the same tab, under **Plugins you add**.

### The plugins that come with the Companion
- **Agent sessions**: for work with AI agent sessions. On where a repository has an `AGENTS.md`, a `CLAUDE.md`, a `.claude` folder or a `config/decisions.json`. [More about it](task-agent-features).
- **Workshop publishing**: the [Publish](page-publish) page. On where a repository has a `config/workshop-publishing.json`.
- **Safe copies and records backup**: the [Safe copies](page-safecopies) page and [backups of your records](task-records-backup). On where a repository has a `config/safe-copies.json`, or you chose a backup folder.
- **RimWorld tools**: what only RimWorld has, such as reading its saves and its log. On while RimWorld is on your list of games.

**Good to know**
- **Off means off.** Its pages, keys and notes go, and the Companion refuses to run its tools.
- **Nothing is deleted.** Switch it on again and everything it kept is there.
- **With Safe copies and records backup off, no backup is made by itself.** A daily run you set up in Windows keeps going: stop it on the Safe copies page first if you don't want it.
