---
title: Sessions
kind: page
page: sessions
go: sessions
words: handoff, message, waiting to start, sessions, agents, line, queue, waiting, heavy run, gate, dragon, lantern, who is working, put next, checkouts, unfinished files, claims board, clash, conflict, merge, two sessions
see: page-story, task-start-handoff, task-message-session, task-sessions-together, task-off-to-sleep, term-claim, term-main, term-agent-session, page-home
for: agents
---
**Who is at work on this PC, who has it now, and who goes next.** The first sentence is the answer. It needs no game and no list: a session
shows here wherever it works. The page reads itself again every
half minute while you look at it. **Where work would clash** and **Checkouts** take some seconds, so they are read as the page opens and when
you press **Look again**.

### Let your sessions work together
This line shows while something is not set up, and has the words to copy. See [how to](task-sessions-together).

### The dragon
**Shown once a session has used the line for the PC.** Until then one folded line says what that is for.

**Each heavy run that ended today is a stretch of the dragon's body**, as long as it took.
- **One spine plate is one minute**, and every fifth is a brighter colour.
- **A gap in the scales is a check that failed.**
- **The fire is the run going on now.** It grows as the run nears its usual time.
- **The lanterns are the sessions waiting**, in the order they will go. A dashed one cannot go yet, and a dotted line leads to the one
  it waits for.
- **Asleep** means nothing heavy has run today.

The body holds at most ten runs and 75 minutes, the newest nearest the head. In the plain theme it is a row of bars.

### Who goes next
Each session says about when its turn comes, how long its run takes, and why it stands where it does. "Perhaps" means that session's
own usual time is not known yet.
- **Put next** moves one to the front. **The run going on now is never stopped.** Only one session is put next at a time, and **Take it
  back** undoes it.
- **A session that waits for another's work goes after it**, whatever you press. The page says what it waits for.
- **Finished work that stopped on its way** is work a session was sending to GitHub when a check stopped it. Nothing is lost; its session
  goes on with it.

### Waiting to start
**Handoffs no session has taken yet**: work written down, to start when there is room. **Open in Visual Studio Code** fills in a new session's words
there, and you press Enter. Under each stands what it cannot run beside. See [how to](task-start-handoff).

### Messages
**Leave a message**, beside each session, tells it something without stopping it. **Messages** then says whether it was kept, shown or read. A
message approves nothing. See [how to](task-message-session).

### Where work would clash
**Two sessions can change one place without knowing of each other.** Then whoever finishes second is stopped, after a long wait. This part
tries every session's unfinished work against the others' ahead of time, and changes nothing.
- **Two sessions, or two pieces of work, changed the same place**: the file, both sessions, and which of them is to change it. **Where in it** shows the very lines.
  Two that gave one number to different things, such as a version, are found too.
- **[Main](term-main) has changed the same place since**: that piece of work is out of date, and is brought up to main first.
- **Two sessions changed this one file**, in the same folder: only they can tell their lines apart. One may only have
  [claimed](term-claim) it.

**Where the session named is running and [set up to](task-sessions-together), you need do nothing.** It hears of its own as it starts and
before its work waits for the PC. With the tool kit's hook `note-edit`, which those lines leave out, it also hears as it edits the file. If it cannot settle it, its question comes to you as usual. **One marked "not running" hears nothing** until you open it: open it, or
ask another to look. **Where nobody is known**, no session is told: ask one to look. **"Works in this
folder"** names the one session running there, which may not be the one that changed the file: ask it first.

At the foot stands what was not tried: repositories with no main branch, and work nobody touched for seven days.

### Checkouts
**Whose each unfinished file is**, for every repository on your list and every one a session works in. One small scale is one file.
- **One session's**: that session claimed it.
- **Nobody claimed it**: ask before anyone throws it away.
- **Two sessions'**: both changed the same file, so a person or a session should look.

It also says when a repository is behind GitHub, or holds work not sent there yet.

### Every session
**An eye for each session**, which shows what it is doing by its shape as well as its colour:
- **Waiting for you**: it asked you something. These come first.
- **Working**, or **In the line** for the PC.
- **Finished their turn**: it stopped, and waits for your next words.
- **Not running**: closed, but it still holds something.
- **Cannot tell**: its program does not say.

Press a count to see only those. **Holds** opens what a session has [claimed](term-claim). The whole claims board is folded at the foot.

### What it changes
**Only your presses do.** **Put next** sets one mark in the line. A handoff or a message you write is one file in the Companion's own folder. The page
starts no session, answers none and stops none.

### Keys
- {key:page.sessions} opens Sessions.
- {key:sessions.next} and {key:sessions.previous} go to the next session and the one before.
