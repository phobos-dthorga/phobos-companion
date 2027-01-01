---
title: Find where something was decided, answered or said
kind: task
go: search
words: decided, decision, answer, answered, design, record, records, changelog, handoff, note, memory, conversation, conversations, chat, session, said, private, privacy, where did we, own records
see: page-search, task-find-everything, term-context, page-decisions, page-settings
---
**When you remember that something was settled, and not where.** Search reads every repository on your list at once, whichever game is chosen.

1. Press {key:page.search}, then **Records** under **Where to look**.
2. Type a few words you remember. The counts show by kind, then by repository.
3. Press a repository for its matches, or **Every match in your own records** ({key:search.every}). Too few? Try **Any letters** ({key:search.mode}).
4. Press a match.
   - **A card that still waits** opens on [Decisions](page-decisions).
   - **A changelog entry** opens on Changes, at the code behind it.
   - **Anything else** opens here, marked **The match**, with what stands before and after it. **Show more before it** and **after it** read on. A section of a record also has **Open in your editor**.

Narrow it with `repo:Name`, with `kind:card` (or changelog, rules, handoff), or with `in:answers`.

### Agents' notes and your past conversations
**These are private, and not read until you say so.** In [Settings](page-settings), Games, **What Search may read of yours**:

- **Agents' notes**: what agents wrote down for later sessions.
- **Your past conversations**: what you and the agent wrote, and what you chose or typed on a question card, such as **Yes**. Such a match says **You, on a card**
  and shows the question with it; `kind:pick` finds only those. Never what any other tool was told or answered.
- **Let agent sessions search them too**: a switch of its own. What a session finds goes to that session's AI service.

Switching either of the first two off deletes the index made from it, and takes it from sessions too. Help on a page never gets them. A picture of this page, and anything you ask an AI about it, leave their words out.
