---
title: Tests
kind: page
page: tests
go: tests
words: test, accepted, spot check, take back, verdict, passed, failed, test list, row, seen in play
see: task-pass-test, term-test-row, term-seen-working, term-last-reading, task-ask-session
---
**The in-game tests waiting for you**, from each repository's test list, where it keeps one (see [make a repository ready](task-repository-ready)).

**A set of tools has a test list too**, where its repository keeps one: things to look at on screen. The tools write no notes
about themselves, so their rows go straight from **Waiting** to your verdict.

The rows are on shelves:

- **Yours to look at:** these run, and something about each only you can judge: how it looks, sounds, reads or feels. Each says what. Rows with only wording to read come last: those seen often are accepted already, and nothing waits on them. Ten to a page; stop whenever you like.
- **Accepted:** rows that left your list without your word, which is never the same as passed. **By proof** means figures and checked results showed everything a machine can check; **seen often** is weaker: many times, on several days, with no fault noted (by default 10 notes on 3 days; the tool kit's `test-pass` sets the bar). **Take back** returns one to your own word.
- **Taken back:** a fault, or your own word, took these back. A fault is work for an agent session or whoever fixes the mod, not for you.
- **Waiting:** nothing has been seen of these yet. They ask nothing of you: play, and they move by themselves.
- **Seen working:** the game noted these running without an error, or a [check](term-check) read their figures from your saves, but not often enough to accept, or nobody has read yet what they ask of you.
- **Your verdicts:** what you pressed, waiting to be written into the test list (the tool kit's `test-pass apply` does it, run by you or an agent session).
- **Done:** the test list already says passed or failed.
- **To look into**, and **Notes with no row**, when the game noted something no row covers.

**The week's spot check** stands at the top of Accepted: three accepted rows, drawn at random. **Yes, it works** passes the row. **No** takes it back, with every row accepted on the same note. A row with wording left to read can be drawn too: if it works and only the wording is wrong, press **Failed** on it under **Yours to look at** instead. If three of the last twelve seen often were wrong, no more are accepted that way until you are asked.

**The number beside Tests** is what is asked of you now: the spot check, and at most ten rows to look at.

**Ask a session** on a row, where you work with AI agent sessions, [asks how to test it](task-ask-session), what a warning means, or why it failed for you.

The page opens with [its last reading](term-last-reading) while it reads again; the buttons wait for the fresh one.

Each row says **What to do** and **What passes**, and a row seen working says how often: so many times, on so many days, in so many saves. Press **Passed** or **Failed**, add a note if you like, or **Take it back**.

**The line under a row** (0.253.0) says the one thing that matters most about it: not in your game yet, and what it waits on; seen
working, so say so; its code changed since your verdict; or ready to test. Press the line, and **About this**, at the top of the panel
on the right, tells the rest: whether the last run's errors went through its code, which change and design it came from, and a button to each. **Your verdict stands** when the code has changed: the line only says so.

**Each statement says how sure it is, when it is not exact.** **By time** means the nearest thing before or after, never the cause.
**By name** means words matched. **Can't tell** says what is missing.

**Rows are joined to code:** a row names the code that notes it (with [Open in your editor](task-open-in-editor) beside it), the [Code map](page-codemap) names the rows a method watches, and each version on [Changes](page-changes) names the tests still waiting on it.

### Keys
- **4** opens Tests.
- {key:about.this} goes to **About this**, and back.
