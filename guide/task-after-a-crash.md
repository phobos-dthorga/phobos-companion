---
title: Find out what a crash or power cut did
kind: task
go: home
words: crash, crashed, power cut, blackout, unexpected shutdown, crash dump, dmp, zero, zeros, zeroed, damaged file, corrupt, workshop gone, mods gone, steam deleted
see: page-home, page-reports, task-open-where-you-left-off
---
**Home tells you by itself.** After a power cut the Companion [opens on the page you left](task-open-where-you-left-off), and the line at its top has **Go to Home**. Open **Home**: a note called **After a crash** shows when there is something to say, and nothing otherwise.

1. **When a program crashed** since you last looked, and Windows kept a crash dump, the note names each program and when. **Why did it crash?** opens the Reports page at the newest dump's answer; **Got it** puts these away until the next crash.
2. **When your PC shut down unexpectedly** (a crash, a power cut, holding the power button), the note looks once, by itself, for files the shutdown damaged: a file being written at that moment can come back empty, or its full size with every byte zero, or with a stretch of zeros inside. It takes a few minutes, shows a bar, and changes nothing.
3. **If it finds any**, it lists each with what is wrong and what puts it right: git's last commit for a file git keeps (**Put back** does that, after asking), a rebuild for something a build made, a safe copy for the rest. A file an agent session had claimed on the claims board names that session, which was writing it and can write it again.
4. **When Steam took a game's Workshop mods**, a note with the game's name shows, such as **RimWorld's Workshop mods are gone**. Steam can delete a game's whole Workshop folder, or its record of it, when it starts again after a power cut. The note says what is missing and how the mods come back:
   - **Steam downloads them again.** Your subscriptions are kept by Steam for your account, so start Steam, start the game from Steam once, and leave it at its menu until Steam's **Downloads** page is done.
   - **Or from your safe copies**, when they hold the game's Workshop mods, for a mod since taken off the Workshop or broken by an update:
     1. Close Steam (**Steam**, then **Exit**).
     2. Press **Restore the … mods from your safe copies…** on the note.
     3. Read the card, then press **Yes, restore them**. **Not now** leaves everything as it is.

     The note then says how many files were copied back. A file that differs from your copy, such as one Steam has already downloaded again, is left as it is, and nothing is deleted. While Steam runs, the restore is refused and the note says so.

The look runs only after Windows recorded an unexpected shutdown that no look has covered, reaching back to it, so it never repeats. It reads the repositories on your games list with their worktrees, the games' own folders where the tool kit knows them (installed mods, saves and settings), each listed game's Steam Workshop folder (counting its mods, never opening them), the tool kit's build folder and cache, this program's own records, and agents' notes. If Steam deletes a Workshop folder after the look has run, the look does not see it; the **Reports** page's **Did a crash leave any files empty or filled with zeros?** looks again.

**On another system** than Windows, the crash dumps and the shutdown record are Windows' own, so the note stays quiet. The same questions are on the **Reports** page for every game: **Why did this program crash?**, **Did a crash leave any files empty or filled with zeros?** and **Did my PC shut down unexpectedly since the last look for zero-filled files?**
