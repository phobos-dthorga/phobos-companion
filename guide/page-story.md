---
title: The night's story
kind: page
page: story
go: story
words: night, morning, overnight, while I was away, what happened, story, landed, failed, turned back, sky, constellation, star, summary, history of sessions, last words, last message, plan
see: page-sessions, task-off-to-sleep, page-decisions, term-main, term-agent-session
for: agents
---
**What every agent session did while you were away, and what is left for you.** The sentences at the top are the answer. "Reached
[main](term-main)" is the only thing called done.

### Which stretch of time
- **The last time you were away** opens first: from **I'm off to sleep** on [Home](page-home), or from when nobody touched the computer, until
  you came back. Two hours or more counts as a night.
- **If no such time ended in the last day**, it is the last 12 hours, and the page says so.
- **Last 12 hours, 24 hours and 7 days** are the other buttons, with each earlier time away from the past week.

### Left for you
**Sessions that wait for your answer come first.** Then come:
- **Questions and requests that were turned back.** The questions are on [Decisions](page-decisions).
- **Plans that were turned back.** They are not on Decisions: the session was told to keep its plan in a file, and to name it in its last words.
- **Finished work that stopped on its way**, sessions that were interrupted and never went on, and checks that failed last.
- **[Messages](task-message-session) no session has read**: open Sessions to see which.

The page answers nothing for you.

### The sky
**Each session is a constellation**, from when you left on the left to when you came back on the right.
- **Its line is solid where it worked**, and dotted where it was quiet.
- **A full star is work that reached main.** The more files, the larger the star. **An outlined star** is a commit that is not on main.
- **A ring broken in two is a check that failed.** Where it was put right later, the ring is whole.
- **A crescent is a question that was turned back**, and **a falling star is a session that was interrupted**.
- **A sealed letter is a message left for a session**, by you or by another session. Its words are not shown here.
- **The hills along the ground are the checks**, as wide as each ran, and higher the longer it took. A dashed hill failed. An empty one ended
  and nobody knows how, as when the computer was turned off.
- **The first light at the right** shows once you came back.

Rest the pointer on any of them to read what it was. At most 14 sessions are drawn, those with the most to tell; the rest are only in the lists.
In the plain theme the hills are blocks, and nothing is behind the stars.

### In order
**Everything that happened, by the clock.** Press a commit's words to read its code, where its repository is on your list
([add its folder](task-add-project-folder)). The buttons show one kind only. Checks that passed are left out until you ask for them, since a busy night has dozens.

### Each session
How long it worked, what came of it, and what it is doing now. **Only this one** keeps the rest out of the list and dims them in the sky.

**Its last words** shows the last message the session finished by the night's end, where it usually sums its work up. A very short one brings the
one or two before it. If it went on working after that, the page says so. It is read when you press, and let go
when you press again or leave the page. A picture of the page covers it.

### Where it comes from
**From git, the line for the PC, and each agent program's own records.** Any of them may be missing, and the story is told from the rest, so it
works with git and one agent program alone. No AI puts it together. It takes times, a session's title, the names of files it edited, and why it
stopped. **Nothing else of your conversations is shown until you press Its last words, and nothing of them is kept or sent.**

The checks and the times away are kept for about a week, so an older night cannot be told in full.

### Keys
- {key:page.story} opens The night's story. It is the key left of 1.
- {key:story.next} and {key:story.previous} go to the next thing that happened and the one before.
