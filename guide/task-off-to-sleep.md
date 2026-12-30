---
title: Go to sleep while agent sessions keep working
kind: task
go: home
words: away, asleep, night, overnight, questions, permission, blocked, stuck, I'm here, good night, leave the PC
see: page-story, page-sessions, page-decisions, term-agent-session, task-change-folder
for: agents
---
**A session that asks you something stops until you answer.** While you are away its questions are turned back instead, so it writes them
down and goes on with the rest.

1. Open **Home** ({key:page.home}).
2. In the line about the sessions, press **I'm off to sleep**.
3. **If a session waits for your answer already, Home names it first.** Nothing can take back a question on screen: answer it, or press
   **Off to sleep all the same**.

When you are back, press **I'm here**. **Your first key after four hours without one ends it too**, so a bumped mouse at night does not.

### What happens while you are away
- **A question** is turned back. The session is told to put it on [Decisions](page-decisions), and to go on with what does not depend on it.
- **A plan** that waits for your yes is turned back too. The session keeps it in a file, not on Decisions, names that file in its last words, and ends
  its turn.
- **A request for permission is answered no**, never yes. The session finds another way, or leaves that part.

**Home says what was turned back** for a day, with a button to Decisions for the questions. **[The night's story](page-story) tells everything the
sessions did**, from your press on.

### If you forget to press it
**After 30 minutes with no key or mouse you count as away by yourself**, until your next key. Change that in **Settings**, on **Folders and
files**, under **When I count as away**: 15, 30 or 60 minutes, or never. With never, only the button counts.

**A game controller is no key**, and neither is answering from a phone. If you do either for long, choose 60 minutes or never.

### Set it up once
**Nothing is turned back until Claude Code is told to ask**, and Home says so while it is not. The tool kit's page on it, `docs/away.md`, has
the few lines for Claude Code's settings file, `settings.json` in the `.claude` folder of your home folder. A session may add them if you allow it.
