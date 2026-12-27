---
title: Code map
kind: page
page: codemap
go: codemap
words: code, class, method, def, function, calls, patches, harmony, connections
see: page-logs, task-code-behind, task-ask-session
---
**How the code fits together.** Search for any class, method, Def or function, then follow how it connects: what it calls and what calls it, what holds it, what it builds on, overrides, patches and uses.

- **Before you search**, it lists the busiest code: where the work has gone lately.
- **Follow along**, in the panel on the right of every page while the D'thorga add-on runs in your code editor, [shows the place your editor is at](task-follow-along): the method or Def there, its connections, tests and history. **Pause** keeps it still.
- **Press anything** in the picture to put it in the middle. The same picture is in the code viewer, as **How it connects**.
- **C# is exact from what was last built, so build first.** Lua, and C# with nothing built, are read by name, and their lines are drawn dashed.
- **Some of this is missing**, in a red-edged panel at the top, means the tools could not read all of the built code, often because a build was running. It says why, and what is left out. Wait a minute, then press **Look again** ({key:look-again}).
- **TypeScript, Svelte and Rust** are read too (since 0.99.0), for a program like the Companion: functions, components (**U**) and
  Rust types (**T**), their imports, and calls by name. **A window's ask is joined to the host command that answers it**, exactly,
  so following one leads from a button's code to the Rust that does the work.
- **Around it**, **Flow of calls** and **As a list** are three ways to see the same connections.
- **Show its history** reads every commit that changed it.
- **Open in your editor** (**Shift + E**) [opens the thing in the middle in your own editor](task-open-in-editor), at its first line; one beside the details opens the thing you chose in the picture.
- Patches on another author's method say who else patches it and whether their last update changed it; **Read their code** opens it. In the picture, **a red dotted ring** marks a method many other mods patch, or one the last update changed.

**Ask a session**, where you work with AI agent sessions, [asks what the thing in the middle does](task-ask-session), or whether an update's change matters to your mods.

### Keys
- **9** opens the Code map. On the page: **A** around it, **F** flow of calls, **L** as a list, **+** and **-** zoom, **0** fits it all, **Backspace** goes back in the picture, **Shift + E** opens the thing in the middle in your editor.
