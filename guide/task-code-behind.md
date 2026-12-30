---
title: See the code behind a changelog entry
kind: task
go: changes
words: code, commit, diff, picture, wing, hoard, rose window, submodule, pin, inside, what changed in code, show the code, calls gone, calls added, ring, translation key, Def, jump, data file
see: term-changelog-entry, page-changes, task-compare-pictures-sounds, term-ring-of-calls, term-rule-for-names
---
1. Find the entry on **Changes** (the **7** key), or on **Mods**.
2. Press **Show the code**. The viewer opens on a picture of the whole commit that wrote it, with what the entry says, the entries
   written with it and any submodule it moved beneath.
3. Press a file, in the list or in the picture. Its lines get the room, and the picture folds to a strip above them with that file lit.
4. The row of buttons is always first. **The picture** ({key:code.picture}) opens it again; then four ways to read the code: **What
   changed** (the lines added and removed), **The code as it now stands**, **The code as it was**, and **How it connects**.
5. Above a file's lines, a button for each method, class or Def the commit changed in it. Press one to light its lines (an accent
   bar at their end); press it again to put them out. **How … connects** then shows its picture, with its lines beneath.

In **How it connects**, **Some of this is missing** above the picture means the tools could not read all of the built code. It says why; close the viewer, wait a minute and open it again.

Code is coloured as VS Code colours it, with VS Code's own grammars, in your theme's code colours (see [themes](task-change-theme)).

### Read the picture
Each piece is a file, larger the more of its lines changed, and it stands with the others of its folder. The same commit always looks the
same. Point at a piece to see its file lit in the list, and the other way round. **Wing**, **Hoard** and **Rose window** draw the same
facts three ways; the one you choose is kept.

| In the picture | Wing | Hoard | Rose window |
| --- | --- | --- | --- |
| A file | a strip of glass, from the wrist to the wing's edge | a gem: long for code, square for data, round for words, a gold coin for the rest | a pane of glass in the round window |
| Lines removed | a dark, jagged break | a dark red part, cracked | dark red cracked glass |
| A new file | a star | a star | a star |
| A removed file | an empty frame with a cross | an empty gold setting | dark glass with a hole |
| A renamed file | two arrowheads | a paper tag | two arrowheads |
| A picture or sound | pale glass with rings | a pearl | pale glass with rings |
| The file you are reading | slides out, framed in cream | in a gold setting | a gold edge |

In the list, the bar under each file says the same: what it gained, then what it lost. **By folder**, under the picture, adds that up. A plain theme such as High contrast shows
blocks instead of a picture.

### Follow a name
1. In a C#, Lua, Python, XML, TypeScript, Svelte or Rust file, press any name once the line saying the names are being read has gone (a few seconds).
2. A card says what it is, its signature and where it is declared; its other uses in the lines are ringed. In Lua, Python and
   XML it says **Found by name**; when a name may stand for several things, choose one from its list.
3. **Go to its declaration** moves to its line, or opens its lines on the card; **How … connects** shows its picture;
   **Read their code** opens the game's or another mod's code for it.
4. From the keyboard: **Step through the names**, then **←** **→** along the names, **↑** **↓** between lines, **Enter** (or **F12**)
   to its declaration, **Escape** to let it go.

C# names are read with Microsoft's Roslyn by the tool kit, which needs the .NET SDK; without it, a line says so and the code
still shows. Lua, Python and XML names are matched by name against what the tool kit knows of the repository.

### Jump between data files and code
For a game the tool kit has [rules](term-rule-for-names) for (RimWorld and Ostranauts), names cross between its data files and
its code:

1. **In C#**, press the text of a translation key (`"Lamps_Lit".Translate()`). Its card says **translation key** and **Found by a
   rule**; **Go to its declaration** opens its English line on the card, so you read the words the player sees.
2. **A DefOf field** (`LampDefOf.Lamps_Hum`) keeps its own card, and beneath says **It stands for the def …**: **Show the def**
   opens the Def's lines; **How the def … connects** shows its picture.
3. **In a Def or a patch**, press a class to reach the C# class, another Def's name to reach that Def, or a parent's name to reach
   the Def that has it. A class of the game's or another mod's offers **Read their code**.
4. **In an English translation file**, each key is a name: press one, then **How … connects** shows every method that asks for it.
5. **In Ostranauts**, the same for a key in `Text.Get("…")`, a `…Key` in a data file, and a data object named by its `strName`.

A name that nothing in the repository has says so on its card: the game's own, another mod's, or a mistake.

### See what a change did to its calls
1. Open **How it connects** on a commit that changed C#. Under the picture, **What this commit did to its calls** follows once the
   methods have been read before and after the commit (several seconds).
2. A [ring of calls](term-ring-of-calls) the commit **cut** is drawn dashed; one it **made** is drawn solid and heavy. Each is
   also said in words, round from the method the commit changed and back.
3. Below, the calls of what is in the middle of the picture: **gone** (dashed, struck through), **new** (heavy) and **kept**.
   **Before**, **After** and **The change** choose which to show. A call that went whole to another method says **moved to** it;
   **through base** and **in Assembly-CSharp** say how and where a call goes.
4. Press one of our calls to put it in the middle, or one of **Other methods whose calls changed**.

For a ring through the game's own code, the tool kit reads the game's methods a change hands on to, from the game's installed
files; it never loads or runs them. A game the tool kit cannot read that way gets a line saying so.

An entry not yet committed shows every change not yet committed, new files included. A commit that wrote several entries is shown whole, and says so. In the viewer: {key:code.picture} opens and folds the picture, **C**, **N**, **Shift + N** and **H** switch the views, **J** and **K** step through the files, and **Shift + E**
[opens the file shown in your editor](task-open-in-editor): at the name you pressed, else the thing you lit, else the first line the
change added. A name's card has **Open in your editor** for its declaration too.

A changed picture, texture or sound is drawn or played instead of lines: see [Compare a changed picture or sound](task-compare-pictures-sounds).

### Read what a moved submodule brought
A repository can hold another inside it, as a submodule, pinned to one of its commits. A commit that moves the pin changes one line
of its own, so the code it stood for lives in the other repository's commits.

1. Open the commit that moved the pin. Under the picture, **Inside …** names the submodule, from which commit to which, and how many
   commits lie between.
2. Each commit is listed newest first, with its files, lines added and removed, and the changelog entries it wrote.
3. Press one to open it like any other commit: its files, **How it connects**, names to follow and **Open in your editor** all
   read from the submodule. **Back** returns to the commit that moved the pin.

A pin moved back lists the commits it took away. The commits are read from the submodule as it is on your computer, and nothing is
ever downloaded: when it doesn't hold them, or isn't there at all, the section says so; bring it up to date yourself (for example
`git submodule update`) and open the commit again.

### Read a Markdown file as a page
A changed Markdown file (a `.md` file: a README, a guide, a design record) can be read whole, as a page, instead of its changes.

1. Choose the file in the viewer's list.
2. Press **Read it as a page** ({key:code.read}). The whole file shows as it stands after the change (as it stood before, for a
   file removed): headings, lists, tables, quotes and code.
3. A diagram written for Mermaid (a block that starts ` ```mermaid `) is drawn as a picture in your theme's colours. **Show the
   source** shows the words it was drawn from; a diagram that cannot be drawn shows them instead, with the reason.
4. Press **What changed** ({key:code.read} again) to go back to its lines.

```mermaid
flowchart LR
  accTitle: Reading a Markdown file
  accDescr: Choose the file, press Read it as a page, and its diagrams are drawn; What changed goes back to its lines
  A[Choose a .md file] --> B[Read it as a page]
  B --> C[Headings, tables and diagrams]
  C -->|What changed| A
```

The file is shown as words only: nothing in it can run, and a diagram is a picture that cannot reach anything.
