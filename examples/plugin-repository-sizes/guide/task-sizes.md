---
title: See how much room your repositories take
kind: task
go: reports
words: size, space, disk, big, large, megabytes, room
see: task-plugins
---
**The plugin Repository sizes measures every repository on your list**, and says which part of each takes the most.

1. Open **Reports**.
2. Press **How much room does each of my repositories take?**

Or open the plugin's own page, **Repository sizes**, under **Plugins** in the page list. Press one there to see what takes the room inside it.

Large repositories take a while. It says which one it is measuring. **Stop** on Reports ends it; leaving the plugin's page does too.

**To keep it in the repository**: press one on the plugin's page, then **Write this down in the repository…**. You see the plan first, and nothing is written until you press **Yes, do this once**.

**Good to know**
- Measuring only reads. Nothing is moved or deleted.
- What it writes is one file, `docs/repository-size.md`. To undo it, open **Settings**, **Plugins**, and find it under **What plugins did**.
- A repository's `.git` folder holds its whole history, so it is often the largest part.
