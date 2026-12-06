---
title: Performance
kind: page
page: performance
go: performance
words: performance, slow, lag, stutter, stall, ticks, frames, TPS, FPS, profile, recording, lock, hot spot
see: page-memory, page-explorer, page-codemap, task-ask-session, term-finding, term-flame-graph, term-stall, term-lock-wait, term-ms-a-tick
---
**Where your running game spends its time, and whose code it is.** A recording follows the game for a few seconds; its report opens on **the few things that matter most** (a lock the game waits on, the longest stall and who caused it, the busiest mod) and the game's own figures, then every table.

- **Record for … seconds…** asks first, every time. **Save your game first**, and unpause at the speed that feels slow: recording can make the game stutter for a moment. Nothing in the game is changed.
- {key:performance.record-in-game} **records from inside the game**, at once and for 30 seconds, while this program runs: press it the moment the game stutters. The recording opens here when it ends (change the key in Settings).
- **Every mod, method and type in a finding or a table is a link**: a mod opens in the Mod list, a method on the Code map, a type in the Explorer.
- **Whose code it is**: each mod what matters names. For another author's Workshop mod, **What players say** shows when it was last updated and the uploader's latest replies: whether a report would be read and a fix may come.
- **Look closer**: who calls a method, a [flame graph](term-flame-graph) of a thread's time (press a box to see who calls it), one mod, compare with another recording, or our own mods across every recording.
- **Ask a session**, where you work with AI agent sessions, sends the whole recording, or a Look closer answer, [with your question](task-ask-session).
- **Around this recording**: what changed that day on the Timeline, and the Memory page's watches.
- **Elsewhere**: each mod's cost in the newest recording shows on the Mods page and in Edit the list, a method's on the Code map, and Home says when the newest recording found a risk. Recordings show on the Timeline, in Go to anything and beside the test row they were made for (a label such as "row 785").
- With D'thorga Framework running, the figures include **ticks and frames a second** and **milliseconds a tick**, the fair way to compare two recordings.

### Keys
- **Shift + F** opens Performance. On the page: **T** asks to record.
