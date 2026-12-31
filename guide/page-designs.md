---
title: Designs
kind: page
page: designs
go: designs
words: design, slice, search, filter, find, order, sort, scales, sketch, progress, record, built, go, waiting, plan, seen, verdict, hand off, handoff, prompt, run together, wave, clash
see: page-decisions, page-picks, page-changes, page-tests, task-install-editor-add-on
for: agents
---
**How far along each design is, slice by slice**, from every repository that keeps design lists. A design record splits its work
into **slices**, and each slice is drawn as a **scale**. A design fills with colour as its slices are built.

**To find something**, do any of these. They work together:

1. **Press a count** at the top, such as **Need you**, to see only those slices. Press a second to see both kinds, and press one again
   to let it go.
2. **Type in the search box** ({key:filter}). It looks in names, versions, test rows, record files and what a slice waits on, in
   finished designs too. Every word must be there, and what it finds is marked.
3. **Choose an Order**: what needs you, last worked on, nearest finished, most left to do, or by name.
4. Where more than one repository keeps design lists, choose one under **Repository**.

What you did not ask for goes dim, and when few slices are found their designs open by themselves. **Show everything** puts it all back.

**The counts are also the key to the scales:**

- **Need you** (a mark like !): waits on a go, an answer or a pick from you.
- **Ready to build** (half filled): has your go, and nothing it waits on is open. It could start now.
- **Waiting on others** (an empty outline): waits on another slice, or on something its list says in words.
- **Sketches** (a dashed outline): an idea, not firm yet.
- **Built** (filled): in a version.
- **Seen in play** (filled, with a gem): every test row it names has your **Passed**.

**Press a design to open it.** What is left to do comes first, and its built slices wait in a fold, such as **40 built slices**.
**Open all** and **Close all** do every design in the list at once.

An open slice shows four steps, a mark for each:

1. **Designed**: the slice is firm, not a sketch.
2. **Answered**: no question on [Decisions](page-decisions) still holds it back.
3. **Built**: it is in a version. The version's button opens its changelog on [Changes](page-changes). Work that changed
   no mod's files (design lists, records) is built by a commit instead: its **Commit** button opens the code viewer on that
   commit.
4. **Seen in play**: every test row the slice names has your **Passed** verdict on [Tests](page-tests). Until then the mark is
   an empty ring with a count beside it, such as **1/2** (one of two rows passed). A partly passed row, or one the game has only
   seen working, does not count yet: only your verdict passes a row. A slice that names no test rows keeps a dotted ring, which
   means "not worked out yet", never "not tested".

A filled mark is done and an empty ring is not yet. Point at a mark, or use a screen reader, to hear its words.

**Test rows** wait in a fold under a slice, such as **10 test rows**. Press it for the rows by number. Each is a button that opens Tests at that row, where you
give your verdict. A slice built in another repository names rows in that repository's test list, shown with its name, such as
**a-tool 12**. When that repository is not on this computer, its rows cannot be counted: the mark says how many, and the row has no
button.

**Waits on** says what each slice still needs. A **question** button opens Decisions at that card, a **picture** button opens
[Picks](page-picks) at that pick, and another slice's button takes you to that slice. Anything that waits on you is in bold,
and the slice is marked **Needs you**. Home gives each slice that needs you a row of its own, with **Open in Designs**.

**Sketches** are listed under a design's slices. Dropped and merged slices wait in a fold below them, so their names are never lost, and
the search finds them.

**Finished designs** wait at the foot of the page, in a fold that says how many there are, such as **5 finished designs**. Press it to open
them. A design is finished when every slice is built and no sketch is left. A link to a slice in one opens the fold for you.

**Hand off** on a slice's row gives the prompt to start an agent session on it: what to build, where it stands, its questions,
what to read first, what to claim and what finishing means. A slice with your go gets **Hand off**. A slice without one gets
**Hand off to plan**, which tells the session to plan it and write its questions, and build nothing. When the slice has a go but
something it waits on is still open, the prompt warns first and says where to stop. Press **Copy the prompt** and paste it into
a new session. A built slice has nothing to hand off, and says so.

**The prompt names the repository the slice is built in**, and that is where to start the session. It is usually the one the design
list is in. Where all of a slice is built in another repository, the prompt is for a session there and follows that repository's rules.
A prompt to plan always stays with the design list's repository.

Where agent sessions are in use, **Save to the queue** keeps the handoff for later instead. The next agent session that starts in
the repository the slice is built in is told it is waiting, so you can say "take handoff" there rather than paste. The page names
that repository once it is saved, and **Open in Visual Studio Code** then [starts one](task-start-handoff) at once. All of them wait on [Sessions](page-sessions). A slice already waiting in the queue is not saved twice. With the [D'thorga add-on](task-install-editor-add-on) in VS Code or Visual Studio, the queue is also listed in
your editor, under **Handoffs**, where you can copy a handoff, open its record or mark it taken.

**Run together**, the second tab, shows the slices that are ready to build in **waves**. The slices in one wave can be built side by side, and a
later wave comes once the one before is built. Under each slice, every **clash** is written out in words:

- **Comes after**: build the other slice first.
- **Same files**: both change the same files, so they are kept apart.
- **Held now**: a session holds a claim on something the slice needs.

**Mods raised by more than one slice** are listed once each, at the top. Those slices can be built one after the other, or share
one version. A slice that does not say which files it changes is marked, because a clash with it cannot be known. Below the waves,
the slices held back and those waiting only for your go are listed. Working out the waves takes some seconds, and the bar shows it.

Whether two slices' designs agree in meaning is the one thing no list can say. **Ask a session** beside a wave, a clash or a shared
mod asks that question, naming the slices, their records and rows. Where agent sessions are off, it asks your chosen AI instead.

While it reads, a bar shows how it is going. If the lists were read but could not be shown, the page says why: press **Read
again**, and if it happens again, press **!** to report the page.

Apart from the queue, the page only reads and copies: it never changes a list, a question or a claim. A repository starts its lists with a file in
`config/designs`; an agent session keeps them up to date.

**A repository whose design lists have a mistake** says so at the top, with the reason under **Technical details**. The
other repositories show as usual.

### Keys
- {key:designs.next} and {key:designs.previous} go to the next design and the one before; **Enter** opens it.
- {key:filter} goes to the search box, and **Escape** empties it.
- **Shift+L** opens Designs.
