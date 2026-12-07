---
title: Start a mod over after deleting its item from Steam
kind: task
go: publish
words: deleted, gone, removed, start over, start again, new item, gone from steam, not visible, private, deleted my mods
see: page-publish, task-publish-mod, task-publish-several
---
**Check Steam as you, then press Start over.** The repository forgets the old item's number, so the next upload makes a new private item. Only an item your own Steam client says is gone can start over.

1. Make sure **Steam is running and signed in** on this PC.
2. Open **Publish** and press **Check Steam as you** ({key:publish.check-steam}). Read the question and press **Ask Steam as me**. It only reads, and takes a few seconds; Steam shows you playing the game meanwhile.
3. Each card now says **On Steam** or **Gone from Steam (your Steam client)**. A gone mod's next step reads **Gone from Steam: start it over**.
4. Press **Start over every gone mod**, or choose one mod and press **Start over** ({key:publish.start-over}). Read the question, which names each mod and item, and press **Start them over** (or **Start it over**).
5. Commit the changed files: the catalogue (`config/workshop-publishing.json`) and each mod's item-number file.
6. Upload as usual, one mod or [several at once](task-publish-several): each goes up as a **new, private** item.

### What it keeps and what it leaves
- **A copy of what it replaces is kept first**, in `.local/workshop-start-over` in the repository: the catalogue entry, the item-number file and the mod's upload receipts.
- **Changelogs keep their Released marks.** Start over never touches them.
- If another of your mods names the old item as a Required item in its own files, the answer says so; point it at the new item once that exists.

### If Steam can't be asked
The page says so and reads Steam's public pages instead, which say **Not visible publicly: deleted, or private** of both a deleted and a private item. Start Steam, sign in, and check again.
