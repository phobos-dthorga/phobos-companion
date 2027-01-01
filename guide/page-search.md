---
title: Search
kind: page
page: search
go: search
words: search, records, decided, answer, card, handoff, changelog, design, note, conversation, chat, session, find, everything, overview, words, letters, context, mod, def, save, log, setting, snapshot, needle, recording, recordings, method, methods, performance
see: task-find-everything, task-find-what-was-decided, term-context, term-whole-words, task-find-anything
---
**Everything about some words, overview first.** Type a word and the page says where it is found before it shows a single match: how many in your game's data, a save, the log, your mods' settings, the methods in your performance recordings, the snapshot the Explorer holds, and the things [Go to anything](task-find-anything) finds, each counted by mod or repository. Press a mod to see its matches; press a match to open it where it lives. It only reads.

- **The counts change as you type**, a quarter of a second after the last key. The tools answer from indexes they build ahead, in their own cache outside your repositories: the first time a game is searched takes a couple of minutes on a large mod list, then each index is built again only when what it was built from changes. **The indexes** at the foot say how old each one is; **Build again** ({key:look-again}) builds them all afresh.
- **[Whole words or Any letters](term-whole-words)** ({key:search.mode}): whole words finds **steel** in "Growing steel"; any letters, three or more, finds it inside **SteelBar** too, with whole words first.
- **[Your own records](task-find-what-was-decided)**: design records, docs, changelogs, handoffs, decision cards and your answers, over every repository on your list, and, once you switch them on, agents' notes and your past conversations. They belong to no game, so they are there whichever is chosen.
- **[Where to look](term-context)**: This page, Play, Code, Help, Records or Everywhere. A search starts where you came from; **Widen to everywhere** ({key:search.widen}) says how many more matches are outside.
- **Narrow it** with `mod:Name`, `kind:ThingDef`, `in:label`, `id:Steel` or `def:Steel`; quotes keep words together, as in `mod:"Combat Extended"`.
- **Every match in one list** ({key:search.every}) ranks them all, best first, 25 to a page.
- **Where each match opens**: a definition on Reports, Look up (as your mods patched it); a person or thing in the Save explorer; a fault on Logs; a setting in your own editor, at its line; a method on Performance, in its recording, showing who called it; a kind in the Explorer's snapshot.
- **Your performance recordings** are searched by method name, never by the recording's label, so "which recording had RadioTick in it?" is one search. Each match says how long the method was on the stack and when it was recorded. The index is built again only when you keep or remove a recording.
- **The snapshot** is searched only while the Explorer holds one: by every kind's name, and in the descriptions it has already read. Nothing is taken for a search.
- **A source a game lacks is said in words**, such as a game whose data files the tools cannot read yet.

The words you find are marked in place. Building ahead and narrowing with filters were inspired by ZIPender's Needle; none of its code is used.

### Keys
- {key:page.search} opens Search from anywhere; in [Go to anything](task-find-anything) (**/**), the top row **Everything about "…"** opens it with the same words.
- {key:search.every}, {key:search.widen} and {key:search.mode} on the page, and {key:look-again} builds the indexes again.
