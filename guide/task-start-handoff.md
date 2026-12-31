---
title: Start a session from a handoff
kind: task
go: sessions
words: handoff, queue, waiting to start, open in visual studio code, vs code, start a session, new session, prompt, write a handoff, copy its words, not needed, which window
see: page-sessions, page-designs, task-message-session, task-install-editor-add-on, term-agent-session
for: agents
---
**A handoff is work written down for a session, to start when there is room.** Opening one fills in a new session's words. **Nothing starts until
you press Enter there.**

1. Open **Sessions** ({key:page.sessions}) and find **Waiting to start**.
2. Read what stands under the handoff's name: whether it can run beside the others, and which files they share.
3. Press **Open in Visual Studio Code**. Its project's window comes to the front, and a new tab opens with the words in its box.
4. **Read them, then press Enter.** The session takes the handoff first, and it leaves the list.

### Put one on the list
- **In your own words**: open **Write a handoff**, give it a name, pick a project and say what is to be done. It needs no design list.
- **From a design**: press **Hand off** on a slice in [Designs](page-designs), then **Save to the queue**.

The projects are the repositories on your list, and every folder a session has worked in.

### Good to know
- **"No session has taken it yet"** means that the tab was opened and nothing was sent, or that the session has not begun. Open it again if you
  closed the tab.
- **A session works in the folder of the window its tab is in.** That is why the project's own window comes first. To use the window in front, or
  to choose each time, open **Settings** and find **Which window a handoff opens in**.
- **Copy its words** works with any agent program: paste them to a session started in the project's folder.
- **Not needed**, under **Its words**, takes one off the list. Its file is kept.

### If the button is grey
It says why. Either Visual Studio Code is not here, or the extension it needs is not installed there, or the project's folder is not
known on this computer. **Copy its words** works all the same.
