---
title: Install only what's committed and safe
kind: task
go: mods
words: committed, safe, clean copy, unfinished, sessions working, pushed, GitHub, impatient, play now, claims
see: page-mods, task-before-playing, term-backup, term-install-record
---
**One press installs only the updates that are finished: committed, on GitHub, and not still being worked on.** Use it when AI
sessions are busy in your repository and you want to play now without their half-done work.

1. **Close the game.** Installing waits until it is closed.
2. Open **Mods** (the **2** key). On **Before you play**, find **Only what's committed and safe**.
3. Press **Install only what's committed and safe**. It reads each repository first; nothing changes yet.
4. Read the question. It lists each mod that would go in, from the version you have to the new one, and each update that **waits**,
   with why:
   - **a session is still working on its next version**: a session holds a claim on it, on the claims board;
   - **its changelog warns about saves**: an update that says it is not safe for a running save, needs a new one, or loses
     something. Install that one yourself from its card when you are ready;
   - **installing it would take away changes you have now**: what you have came from work not committed then.
5. Press **Yes, install these**, or **Cancel**.

**What makes it safe:** it builds in a **clean copy** of your repository, checked out at the newest commit that is also on GitHub,
kept in the tools' own folder (by default the tools' cache). Files a session is still changing, and commits not pushed yet, never
reach the game. Your repository is only read. Every install still keeps the copy it replaces as a [backup](term-backup), in your
repository's usual backups folder, so you can go back.

**The first press builds everything once**, so it takes longer; later presses rebuild only what changed.

**Where it works:** a repository with `config/installs.json` whose branch is on GitHub (or any other remote it pushes to). One with
no upstream is named in the question, and waits. The claims board is read only where sessions use it; without one, nothing waits for
a claim.
