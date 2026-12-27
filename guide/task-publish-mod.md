---
title: Put a mod on the Steam Workshop, or update one
kind: task
go: publish
words: publish, workshop, upload, update, page alone, pictures alone, same version, release, steam, make public, private test, subscribe test
see: page-publish, task-going-online
---
**A new item always starts private**, so only you can see it until you make it public. Steam must be running and signed in for **The Steam client**; for **SteamCMD**, have your login ready.

1. Open **Publish** (**Shift + W**) and choose the mod.
2. On **Workshop page**, read the page, change it if you like, and press **Save the page**. Commit it.
3. Read **Change note**: that is what Steam will get.
   To change the gallery too, [prepare its pictures first](task-publish-gallery); the saved gallery goes with the version through **The Steam client**.
4. Press **Prepare** (**E**). It also puts right **Needs fixing first**, where the reason is that the release notes are stale. Leave **Build first** pressed to build the mod before it is staged.
5. Press **Upload privately** (**Shift + U**), read the question, and press **Upload privately** again. **A mod that is Held back can still go up privately**: the question says what holds it, and your yes is for going past that. It can't be made public until the hold is lifted.
6. Open the item (**Open in Steam**, **O**) and check the title, page, cover and visibility. Accept Steam's Workshop agreement if it asks.
7. **Subscribe to it yourself and test it in the game.**
8. When it works, press **Make public** (**Shift + M**), then **Go on**, then **Make it public for everyone**.
9. Press **Read Steam back** (**B**) to mark the version **Released** in the changelog. Commit the catalogue, the changelog and any ID file the tools wrote.

**If a mod needs another of yours, put that one up first.** Steam lists what a mod needs under **Required items**, and a mod that isn't on Steam yet can't be listed. If you did it the other way round, the missing one is added with the mod's next update.

**To send several at once**, libraries first, see [Send several mods to the Steam Workshop at once](task-publish-several).

**When only its Workshop page or the pictures on it changed**, no new version is needed. Commit and push the page, choose the mod and press **Send the page alone** (**Shift + U**). Nothing else goes: no files, no change note, nothing for anyone to download. If the mod's own files changed too, a line says so, and they wait for its next version. Commit the catalogue afterwards.

**To update an item later:** raise the mod's version and write its changelog entry, then **Prepare** and **Send the update**. The change note covers every version since the last one sent.
