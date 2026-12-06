---
title: Flame graph
kind: term
words: flame graph, flame, call path, call stack, boxes, where the time goes, thread
see: page-performance, term-stall, term-ms-a-tick
---
A **flame graph** draws a recording's time as stacked boxes. The bottom box is everything the thread did; each box above is a method that the one under it called, **as wide as the time spent in it and in everything it called**. A wide box near the top is where the time actually went; a wide tower is the path that led there.

```mermaid
flowchart BT
  accTitle: How a flame graph stacks
  accDescr: The thread's start at the bottom calls the game's update, which calls the tick, which calls a mod's method; each box sits on the one that called it.
  A["Everything on the main thread"] --> B["Root_Play.Update"]
  B --> C["TickManager.DoSingleTick"]
  C --> D["A mod's method"]
```

- The colours say whose code a box is: a mod's, the game's or the engine's. The table under the picture says the same in words.
- Boxes too narrow to tell apart are gathered into one fainter box, "*n* smaller", so the widths still add up.
- On the [Performance](page-performance) page, **Look closer → Flame graph** draws the main thread; press a thread's name in its list to draw that one. **Press a box** (or its name in **Show the numbers**) to see who calls that method. **Who calls a method** draws the paths that reach it the same way.
