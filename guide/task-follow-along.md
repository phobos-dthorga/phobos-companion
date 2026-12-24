---
title: Have the Companion follow your code editor
kind: task
go: home
words: follow along, follow, editor, VS Code, Visual Studio, language server, open in companion, cursor, where am I
see: task-open-in-editor, page-codemap, page-settings
---
**With the D'thorga add-on in your code editor, every page shows what the Companion knows about the place you are at**, in the
panel on the right, and the editor can open a place in the Companion.

1. [Install the D'thorga add-on](task-install-editor-add-on) in your editor: one press in **Settings**.
2. Move about in your editor. **Follow along**, at the top of the panel on the right of any page, shows the file and line your
   editor is at, and the method, class or Def that holds the line.
3. Stay on one a moment: its connections are counted, the test rows that name it are listed, and **its history** is read (the
   commits that changed its lines, and the changelog entries they wrote). Moving the cursor asks nothing.
4. **Show it on the Code map** puts it in the middle of the map. **Pause** keeps what is shown while you look; press it again to
   catch up with the editor.

**From the editor:** **D'thorga: Open in D'thorga Companion** (a command, or a line above a method) brings the Companion to the
front at that place. A place the Companion does not know is not opened, and the panel says so.

### Good to know
- **Follow along** is on in Settings, **Setup**, under **Your code editor**: **On** or **Off**. On by default. Off, the
  Companion does not look at where your editor is; opening a place from the editor still works.
- **It only reads.** The add-on writes two small files in the Companion's own folder; the Companion reads them, never more than
  every three quarters of a second, and never takes the keyboard from you.
- **The panel stays in view as the page scrolls, and scrolls by itself**, with the mouse, or with **Up**, **Down** and **End** once
  **Tab** reaches it. In a narrow window, or with big text, it is under the page instead.
- A file of another game shows which game, with a button that goes to its Code map.
