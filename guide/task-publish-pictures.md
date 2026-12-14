---
title: Redraw a mod's Workshop page pictures
kind: task
go: publish?tab=pictures
words: pictures, images, cards, redraw, draw, out of date, stale, workshop page, description, grid, facts, tiles, edit, label, card list, text, words, page text, caption, bold
see: page-publish, task-publish-mod, task-publish-gallery
---
**Draw the new pictures beside the ones you have, then use the ones you want.** Nothing in the repository changes until you choose **Use the new pictures**.

1. On **Publish**, choose the mod and open **Pictures**. Each picture in the mod's Workshop description is listed, with **Out of date** or **Matches its card**, and what moved since it was drawn: a picture it uses changed, its words changed, a figure moved. A tile without a picture and the versions since drawing are shown as hints.
2. Press **Draw new pictures** ({key:publish.pictures-draw}). The tools draw every picture from the mod's card list (`cards.json`, beside its page) into their own folder, and each appears under **New**, beside **Now**. Open either to see it whole.
3. Press **Use this one** under a picture, or **Use the new pictures** ({key:publish.pictures-accept}) for all of them, and confirm. Each is checked first: if a card or a picture it uses changed since drawing, nothing is put in place, and you draw again.
4. **Commit the new pictures before you prepare an upload.** Preparing refuses a picture that is not committed, since the Workshop page shows each picture from the version's own tag.

**Change a card's words or pictures** with **Edit the cards**: each card's headline (a header's title) and line; each tile's label, line and picture, chosen from the mod's own files with a filter; each typed figure. **Move up**, **Move down**, **Remove**, **Add a tile** and **Add a figure** work from the keyboard. A figure counted from the repository, and a tile painted from layers, are kept as they are. **Save the card list** writes it only when the tools find it whole; the cards whose words changed then show as out of date, so draw new pictures. **Undo changes** goes back to the list as read.

**The text under each picture.** Words drawn into a picture can't be searched, translated or read aloud, so the Workshop page also carries each grid's and figures card's words as text, just under its picture. Each such card shows that text as its card makes it, and whether the page has it: **Matches its card**, **Differs from its card** (open **What the page says now** to compare) or **Not on the page yet**. **Write this text**, or **Write the text under the pictures** (Shift+X) for every card that needs it, writes it on the page after a yes; **Use the new pictures** writes it too, with the pictures. A caption line you wrote under a picture stays as it is. A bold opening longer than 48 characters is refused, since the mod's setup card would wrap it: shorten the label in **Edit the cards**. A picture the page does not show yet is yours to place, in the **Page** tab. **Commit the page with the pictures.**

A mod whose page has no card list beside it says so, and has nothing to draw. Drawing needs the image library Pillow, which the Companion carries; a Companion running beside the repository uses the Python on your PC, which needs it installed (`python -m pip install Pillow`).
