---
title: See whether another mod has gained a feature your patch waits for
kind: task
go: settings?panel=added-plugins
words: patch watch, patches, retire, feature, update, extension point, waiting
see: task-plugin-job
---
**The page Patch watch, under Plugins**, lists the patches your repositories keep only until another mod can say the same thing in data.

1. Open **Patch watch**.
2. Read each watch's state. **A sign appeared** or **Updated since last checked** means: read that mod's update.
3. Once read, move the watch's **checked** date to today in the repository's `config/patch-watch.json`.

**Good to know**
- **It only reads.** It never changes a patch or a mod.
- **A sign is a lead, never a verdict.**
- **Home can tell you**, if you let the plugin run by itself: **Settings**, **Added plugins**.
