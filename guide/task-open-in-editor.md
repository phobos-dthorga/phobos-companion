---
title: Open a file in your code editor
kind: task
go: settings?panel=editor
words: editor, VS Code, Visual Studio, Rider, Zed, Sublime, Notepad++, Cursor, VSCodium, open file, go to line, IDE
see: page-codemap, task-code-behind, page-settings, task-follow-along, task-install-editor-add-on
---
**Wherever the Companion shows a file and a line of your code, Open in your editor opens it there**, at that line.

1. Press **Open in your editor** beside the file, or **Shift + E** where one place is in view: the file in the code viewer, the
   thing in the middle of the Code map, the text open on Texts.
2. Your editor opens the file at the line. A line beneath the button says where it went.

**Where you find it:** the code viewer (the file shown, and a name's declaration on its card), the Code map, Code health (each new
copy and each place a repeat is found), Texts (the text and the code beside it), Tests (the code a row's notes are in) and Logs (a
step of a fault's stack that is your own code: it finds the method first, as **Find in the code** does).

### Choose the editor
1. Open **Settings** (the **S** key), on the **Look and keys** tab, under **Your code editor**.
2. Press the editor you want. Each says whether it is **found** on this computer. **The first one found** uses Visual Studio
   Code first, then the others in the list.

It knows Visual Studio Code (and its Insiders build), VSCodium, Cursor, Visual Studio, JetBrains Rider, Zed, Sublime Text,
Notepad++ and **Your system's own choice**.

### Good to know
- **It opens the file as it is now.** In the code viewer at an older commit, the line may have moved since.
- **Visual Studio, and your system's own choice, open the file at the top**: they can't be sent to a line from outside. The line
  beneath the button says which line to go to (**Ctrl + G** in Visual Studio).
- **Your system's own choice opens only text files** (code, XML, JSON, notes), never a file that could run.
- **Only files inside your repositories** on the games list are opened.
