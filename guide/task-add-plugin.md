---
title: Add a plugin
kind: task
go: settings?panel=added-plugins
words: plugin, plug-in, extension, add-on, install, file, dthorgaplugin, permission, allow, remove, uninstall, update, signed, unsigned, warning, public list, withdrawn, author
see: term-plugin, task-change-language, page-plugin, task-plugin-settings, task-plugin-job, task-plugins, task-going-online, page-reports
---
**A plugin comes from the public list, or as a file ending `.dthorgaplugin`.** It may add questions to [Reports](page-reports), [pages of its own](page-plugin), notes on [Home](page-home), places on the [Atlas](page-atlas), entries to this Guide, themes, charts, [another language](task-change-language), and where a game keeps its files.

1. Open **Settings** (the **S** key), on the **Plugins** tab, and go to **Plugins you add** at the bottom.
2. Press **Look at a plugin file…** and choose it. Or, under **Plugins anyone can add**, press **Show the list**, then **Look at** beside one. The Companion says who made it, what it adds and what it asks for. **Nothing is installed yet.**
3. Press **Install**. Its files go into the Companion's own folder. **Nothing of it runs yet.**
4. On the plugin's own panel, read **What it asks for**, then press **Allow all of this and switch it on**. An unsigned one shows a warning first: see below. Its questions are now on [Reports](page-reports), and its pages under **Plugins** in the page list.

### What it may ask for
- **To run its own programs on this computer, as you.** Any plugin with questions asks this.
- **To show pages of its own**, each drawn by the plugin inside a frame that keeps it from the rest of the Companion.
- **To know where your games or your repositories are.**
- **To keep files in a folder of its own.**
- **To go online**, with each address named. It also waits for **Plugins** under [Going online](task-going-online).
- **To run another program**, such as git, with each one named.
- **To do [jobs](task-plugin-job)**: to put files in your repositories, offer picks there, or spend money. Each job still shows you its whole plan and waits for your yes.
- **To have [AI services asked](task-plugin-ai)** for a job. The Companion asks, as the plan shows. The plugin never sees your keys.

**Allow only what you trust.** The Companion tells a plugin only what you allow, but a program running as you can reach whatever you can. The list is its maker's word, not a wall.

### Signed or not
- **Signed** means you know who it is from and that nobody changed it. It does not mean safe. Every plugin on the public list is signed.
- **Unsigned** means nobody the Companion trusts says who made it. If it runs anything, you are shown a full warning: read it, tick **I understand, and I trust whoever made this**, then press **Allow it at my own risk**. You are asked again for every new version.
- **One with only words, colours and charts asks for nothing.** Nothing of it runs, so there is no warning: press the **Switch … on** button, with its name in it.
- **If you are not sure, press Don't allow it.** Nothing of it runs, and you can remove it.

### Afterwards
- **To set it up, or have it look by itself,** see [choose what a plugin does](task-plugin-settings).
- **A signed plugin keeps itself new** from the public list, about once a day, and its panel says when it did. If a newer version asks for more, it waits for you, and [Home](page-home) says so. An unsigned one never updates by itself.
- **A newer version from a file:** look at it and install it the same way. If it asks for more, it does nothing until you allow that.
- **To go back,** press **Use … instead**. One other version is kept, and the one you left won't come back by itself.
- **To stop one that is working,** press **Stop** on Reports, leave its page, or switch the plugin off.
- **To take one away,** press **Remove**. If it kept files of its own, it asks whether those go too.

**Good to know**
- **Your plugins at a glance**, under their panels, says what each is allowed, whether it works by itself, and what happened.
- **A plugin found to be harmful can be withdrawn.** It then stops by itself, and Home and its panel say why. This needs **The public list of plugins** on under [Going online](task-going-online).
- **A plugin is never replaced by someone else's.** Remove the one you have first, if you mean to.
- **A plugin whose files were changed after you installed it does nothing**, and its panel says so. Install it again.
- **A plugin's questions only read.** What changes something is a [job](task-plugin-job), and each one waits for your yes.
- **To make one yourself,** see the [guide for authors](https://github.com/phobos-dthorga/phobos-companion/blob/main/docs/plugin-authors.md) on GitHub.
