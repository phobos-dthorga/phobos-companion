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

Plugins you [added yourself](task-add-plugin) are on the same tab, under **Plugins you add**.

### The plugins that come with the Companion
- **Agent sessions**: for work with AI agent sessions. On where a repository has an `AGENTS.md`, a `CLAUDE.md`, a `.claude` folder or a `config/decisions.json`, or where Claude Code has worked on this PC. [More about it](task-agent-features).
- **Workshop publishing**: the [Publish](page-publish) page. On where a repository has a `config/workshop-publishing.json`.
- **Safe copies**: the [Safe copies](page-safecopies) page. On where a repository has a `config/safe-copies.json` or a `config/safe-copies` folder.
- **Code editors**: [Open in your editor](task-open-in-editor), [Follow along](task-follow-along) and [the add-on for your editor](task-install-editor-add-on). **Always** at first, since these were part of the Companion before.
- **RimWorld tools**: what only RimWorld has, such as reading its saves and its log. On while RimWorld is on your list of games. **The installer leaves these tools out**: the Companion fetches them by itself (about 3 MB), and its panel says which version is here.

### When RimWorld's tools are not here
A line over RimWorld's pages says so, and why.

1. Press **Try again** when you are online.
2. Or, for a computer that is never online: from the project's [releases page](https://github.com/phobos-dthorga/phobos-companion/releases), take `DthorgaRimWorldTools` of **the same version of the Companion**, and press **From a file…**. Any other file is refused.

**Good to know**
- **Off means off.** Its pages, keys and notes go, and the Companion refuses to run its tools.
- **Nothing is deleted.** Switch it on again and everything it kept is there.
- **With Safe copies off, a daily run you set up in Windows keeps going**: stop it on the Safe copies page first if you don't want it.
- **No plugin touches [backups of your records](task-records-backup)**: once you choose a folder, the Companion always makes them.
