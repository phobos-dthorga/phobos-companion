# Design brief: the Publish page of D'thorga Companion

**For:** ChatGPT (or any designer), as a self-contained brief. Paste everything below the line, and attach the screenshot named
at the end. **What we want back:** two or three layout proposals, each as a simple text wireframe plus a short reason, and your
pick. No code is needed; the building happens elsewhere.

---

## What the program is

D'thorga Companion is a desktop app (Tauri, with Svelte for the window) that a solo game-mod author uses to build, check and
publish their mods. The **Publish page** is where mods go up to the **Steam Workshop**. One person uses it, the author, who:

- has **unreliable fine motor control**, so they prefer the **keyboard over the mouse**, and large, well-spaced targets;
- finds **reading comprehension hard**, so the page should be scannable: short lines, clear headings, the important thing first,
  and nothing they must not miss buried in a paragraph;
- uses **dark themes only** (the page is dark maroon and near-black, with a rose accent and cream text);
- wants **plain words**: no idioms, no jargon where a plain word exists.

## What the page holds today, top to bottom, all in one long scroll

1. **Title and a two-line lead.**
2. **"How uploads reach Steam"**: a choice of sender (Steam client or SteamCMD) with a sentence about each, buttons **Read Steam
   back** and **Send several at once (N waiting)**, then **"Is it still on Steam?"** with three buttons and two lines of text.
3. **"Send several at once"** (the batch): a paragraph of rules, four choice buttons (Every waiting mod, Every mod, None, Make
   them public too), a progress bar while sending, then **one row per mod** (about 10): the mod's name as a toggle button, its
   version here and on Steam, and what the batch would do with it ("Goes up", "Left out" with a reason, and so on). Under the
   rows: a summary line, the two checks in force, and **Send these N** (plus a new **Open run logs** button).
4. **Mod cards and the chosen mod**: a narrow column on the left listing every mod as a card (name, Workshop item number,
   private/public, version here and on Steam, a status line like "Needs fixing first"). On the right, the chosen mod: its title,
   status lines, "What holds it back", buttons **Build first**, **Prepare**, **Open in Steam**, then four tabs (**Workshop page**,
   **Change note**, **On Steam**, **Uploads**, with Alt + 1 to 4).
5. **The Workshop page tab**: the page's text as code (BBCode, in an editor on the left) and a **live preview** on the right, which
   is very tall (the full Workshop description, with pictures), followed by a byte count, "No problems found", **Save the page**
   and **Undo my changes**.
6. **A closing paragraph** on how checks and visibility work.

## The problems the author named

- "It looks as if we could improve this page and its layout, visually, by quite a fair margin."
- In practice: the page is **one very tall scroll** (in a screenshot at 2741 px wide it runs about 6,500 px tall). The batch list
  and the chosen mod compete for attention, and the long preview pushes everything else away. The batch rules and the "how it
  works" text take a lot of room for text that is read once.
- A batch run can take minutes, and the author needs to see **where it is** (it now names each step: building, writing release
  notes, preparing, waiting for Steam) and, soon, a **Stop** button.

## Constraints

- **Keep every function.** Everything listed above stays reachable. Moving, folding and tabbing are all fine.
- **Keyboard first**: every action reachable by Tab and Enter, tabs keep their Alt + number keys, and focus never jumps
  unexpectedly.
- **The two dangerous actions stay deliberate**: sending to Steam, and making items public, each ask a clear yes first. Don't
  make them easier to hit by accident.
- **Status near what it describes**: a mod's state belongs beside the mod, not in a banner far away.
- The window is usually wide (a large monitor), but the layout should still work at about 1,280 px.

## Questions we'd like your view on

1. Should the **batch** and the **single mod** be two tabs, two modes of one view, or stay side by side?
2. Where should the **long preview** live so it doesn't dominate: its own tab, a collapsible panel, or a side-by-side view only
   when wide?
3. How should the **rules text** (batch rules, "how it works") be handled: folded behind a "How this works" toggle, moved to the
   Guide, or kept short inline?
4. While a batch runs, what should stay on screen: the progress, the current step, the per-mod outcome as it lands, Stop, Open run
   logs?

**Attach:** the screenshot of the current page (from the author's screen note of 8 Dec 2026).
