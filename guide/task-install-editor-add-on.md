---
title: Install the D'thorga add-on in your code editor
kind: task
go: settings?panel=editor
words: add-on, extension, plugin, VS Code, Visual Studio, VSCodium, Cursor, vsix, install, language server, pygls, Python, buttons, Editor Link, handoffs
see: task-open-in-editor, task-follow-along, page-settings, task-plugins
---
**One press puts the D'thorga add-on into your code editor.** It gives the editor buttons for what the Companion knows: where a Def
or method is declared, every place that names it, its history, and [Follow along](task-follow-along). The Companion comes with the
add-on and with the Python it needs, so nothing else has to be installed.

1. Open **Settings** (the **S** key), on the **Setup** tab, under **Your code editor**, then **Add-ons for your editors**.
2. Beside your editor, press **Install the add-on** (or **Update the add-on** when it has an older one).
3. **Close your editor and open it again** to start the add-on.

**Visual Studio** opens its own installer instead: answer it there, and close Visual Studio first if it asks. Then, in Visual
Studio, tick **View → Toolbars → D'thorga** once to show its buttons.

### In your editor
- **VS Code (and VSCodium, Cursor):** the **D'thorga** eye down the left side opens the **Here** panel, with a button for
  everything. The D'thorga button at the top right of a file opens **What to do here**.
- **Visual Studio:** the **D'thorga** toolbar, the right-click menu, **Extensions → D'thorga**, and the **D'thorga: Here**
  window.
- **Handoffs**, where agent sessions are in use: the ones you saved from [Designs](page-designs). In VS Code the list is beside
  **Here**; in Visual Studio it is the **D'thorga: Handoffs** window. Each can be copied, opened at its record or marked taken. VS
  Code also has **Start in Claude Code**, which fills in the prompt and leaves the sending to you.
- The add-on starts when you open an XML, JSON or Lua file of one of your repositories.

### Good to know
- **It uses your own Python when that one has what it needs**, and the Companion's otherwise. The add-on's log says which.
- **Only the Companion from its setup file comes with the add-ons.** A copy built on your own computer says so.
- **The file is checked first:** the Companion installs only the add-on it came with, unchanged.
- **Code editors** is a [plugin](task-plugins): switched off, this and Open in your editor go away.
