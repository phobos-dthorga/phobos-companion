---
title: Find which of the Companion's pages are slow
kind: task
go: about?tab=speed
words: speed, slow, timing, how long, faster, page, opening, performance of the companion, compare versions
see: page-about, term-kept-page, task-clean-up, task-change-folder
---
**The Companion times every page you open, by itself.** There is nothing to switch on.

1. Use the Companion as you usually do. Three openings of a page are enough to compare it with another version.
2. Open **About** (the **I** key), on the **How fast pages open** tab. The page that has cost you the most time is first.
3. Under **Compare with**, choose another version. Each page says how much faster or slower it opens now, or **Too few to say**.
4. Press a page's name to see it version by version.

### Reading the figures
- **Going back to a [page kept in memory](term-kept-page)** opens nothing, so it is not counted.
- **One opening** is the middle one of yours, from your press until the last answer is drawn.
- **Something to read after** is how soon the page showed what it found last time, while it read again. It is empty where no opening did: the page is usually quick, or keeps no last answer.
- **Waiting a turn** is time behind other slow readings. **In the tools** is the tools' own time, which can add up to more than the opening when they run side by side.
- **Window memory after** is everything the window held, with how far that is above the lightest page.

### Three small Python processes in Task Manager
They are the Companion's tools, started ahead so a page's quick readings come sooner. Each answers one and ends, and another takes its place. They use no processor time while they wait, go when memory runs short, and end when you close the Companion.

### What it keeps
One small file for each opening, in a folder you can change in **Settings → Folders and files**, **Timings of the Companion's own pages**. They hold the names of pages and tools, never of your games or repositories, and never leave this PC. [Clean up](task-clean-up) lists the ones of versions you no longer use; the figures stay. It lists the tools' **companion-compiled** folder the same way: compiled copies of the tools' own files, made again when needed.
