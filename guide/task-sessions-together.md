---
title: Let agent sessions work together
kind: task
go: sessions?set=up
words: plugin, claude plugin install, command, set up, setup, hooks, settings.json, Claude Code, told, answers, turned back, first time, coordinate, together, copy the lines
see: page-sessions, task-off-to-sleep, task-answer-decision, term-agent-session, term-claim
for: agents
---
**Sessions work side by side without this.** A few lines in Claude Code's own settings let each one hear of what concerns it. You do it once,
for every repository.

1. Open **Sessions** ({key:page.sessions}) and open **Let your sessions work together**. It says what is set up and what is not. If it isn't
   there, everything is set up.
2. **With one command:** press **Copy the command**, run it in a terminal, and start a new session. It installs **D'thorga Sessions**, a plugin of
   Claude Code's own that holds these lines. **On Linux the page doesn't offer it yet**: use the lines.
3. **Or with the lines:** press **Copy for a session** and paste it to a session of yours. It keeps a copy of your settings file, adds the lines, and shows you
   what it changed.
4. Or press **Copy the lines alone** and add them yourself. **Where the file holds hooks already, put these beside them**, event by event.
5. **Start a new session.** Those already open don't know of it.

**Use one of the two ways, never both**, or each thing runs twice; the page says so when it does. **The Companion never writes in that file**, and
reads only whether these lines or the plugin are there.

### What each part does
| Part | Without it |
| --- | --- |
| **While you are away, a question is turned back**, and a request for permission is answered no | A session that asks you something stops until you answer |
| **A session reads your answers as it starts** | You give it your answers yourself: [Decisions](page-decisions) has a button that copies them |
| **A session reads the notes you left with Something's off**, on its project | You paste each [note](term-screen-note) to a session |
| **A session reads what it still holds, and where its work would clash** | You tell it what the Sessions page shows |
| **A session is told that a message is kept for it**, at its next step | [Leave a message](task-message-session) stays grey |

### What sessions must be told themselves
**A session takes a [claim](term-claim), or waits its turn for a long check, only because its instructions say so.** Press **Copy the words for
CLAUDE.md** and put them in the file the page names, `CLAUDE.md` in your own `.claude` folder. They hold whole commands with this PC's paths,
so keep them out of a repository other people read. When everything above is set up, the button is under **What a session must be told to take
its turn**, or under **Nobody uses the line for the PC**.

### If it doesn't work
- **It still says not set up**: the lines must stand inside `"hooks"` in the file the page names.
- **It says every hook is turned off**: take `disableAllHooks` out of that file.
- **You moved the Companion**: copy the lines again, or take the plugin out and install it again, since both name the folder it is in. Until then a
  question reaches you as it always did.
- **Before you remove the Companion**, take the plugin out: `claude plugin uninstall dthorga-sessions@dthorga`. Left in, each of its parts says at every
  step that it could not start.
