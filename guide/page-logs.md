---
title: Logs
kind: page
page: logs
go: logs
words: error, exception, log, player.log, crash, warning, stack, report, issue, github, bug, explain, AI
see: task-add-plugin, task-log-fault, page-codemap, task-going-online, task-explain-fault, task-ask-session
---
**What the game's log says about its last run.** Messages that differ only in names and numbers are grouped, most serious and most frequent first, with what is new since the run before and the mods each one points at.

**For a game with no tools of its own**, the log is read by the signs most logs share. Its levels, times and errors are found; which mod a message is about is not. If it isn't found, [a plugin that knows the game](task-add-plugin) can say where it is.

Open one to see its stack: **Find in the code** opens a step found in your repositories on the [Code map](page-codemap), where **Show its history** lists the changes that touched it, and **backups from before this** leads to the Mods page's backup from before a change.

**When did it start?** The line in each error (0.253.0) says whether it was first noted in this run, and after which of your mods was installed, or since when it has been noted. Open the message, and **About this**, on the right, tells the rest: what changed just before, which version was running, which change last touched your code in its stack, and whether it is a known problem. What came first is not always the cause.

**Reporting a fault.** Under the mods a message points at:

- For a mod of **yours** on GitHub, **Report this on GitHub** opens your repository's new-issue form in your browser, filled in with the fault, how often and when, the stack and the lines as written. A report too long for the address goes on your clipboard to paste.
- For **another author's** mod whose public source is known, **Their reports** lists their issues, those naming this fault's words first, so you can see whether it is already reported. **Their new-issue form** opens their form blank: write your report yourself, after looking.

The Companion never posts anything: you read each form and press Submit there yourself.

**Explaining a fault.** Once [an AI is chosen](task-ai-services), **Explain this fault** shows what it would send and sends it only on **Send**: see [Have a fault in the log explained](task-explain-fault).

**Asking an agent session.** Where you work with them, **Ask a session** beside **Read the log again** sends the whole log's list with your question, and the one inside an opened message sends that message with its stack: see [Ask an agent session](task-ask-session).

**Open in your editor**, beside **Find in the code** on a step of a fault's stack, finds the method the same way and [opens it in your editor](task-open-in-editor), at the step's own line when the stack names its file. Only your own code: the game's or another mod's is not in a repository.

### Keys
- **5** opens Logs.
- {key:about.this} goes to **About this**, and back.
