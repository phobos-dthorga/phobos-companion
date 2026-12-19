---
title: Designs
kind: page
page: designs
go: designs
words: design, slice, progress, record, built, go, waiting, plan, seen, verdict
see: page-decisions, page-picks, page-changes, page-tests
for: agents
---
**How far along each design is, slice by slice**, from every repository that keeps design lists. The design most recently
worked on comes first.

A design record splits its work into **slices**. Each slice is a row with four steps, a mark for each:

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

**Test rows:** under a slice's name lists the rows it names by number. Each is a button that opens Tests at that row, where you
give your verdict.

**Waits on** says what each slice still needs. A **question** button opens Decisions at that card, a **picture** button opens
[Picks](page-picks) at that pick, and another slice's button takes you to that slice. Anything that waits on you is in bold,
and the row says **Needs you:**. Home gives each slice that needs you a row of its own, with **Open in Designs**.

**Sketches** are greyed below each design's table. Dropped and merged slices stay hidden until you tick **Show dropped and
merged slices too**, so their names are never lost.

While it reads, a bar shows how it is going. If the lists were read but could not be shown, the page says why: press **Read
again**, and if it happens again, press **!** to report the page.

The page only reads. A repository starts its lists with a file in `config/designs`; an agent session keeps them up to date.

**A repository whose design lists have a mistake** says so at the top, with the reason under **Technical details**. The
other repositories show as usual.

### Keys
- **Shift+L** opens Designs.
