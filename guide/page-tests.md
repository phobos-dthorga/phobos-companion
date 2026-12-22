---
title: Tests
kind: page
page: tests
go: tests
words: test, verdict, passed, failed, test list, row, seen in play
see: task-pass-test, term-test-row, term-seen-working, term-last-reading, task-ask-session
---
**The in-game tests waiting for you**, from each repository's test list, where it keeps one (see [make a repository ready](task-repository-ready)).

**A set of tools has a test list too**, where its repository keeps one: things to look at on screen. The tools write no notes
about themselves, so their rows go straight from **Waiting** to your verdict.

The rows are on shelves:

- **Seen often:** seen working many times, on several days, in more than one save or on more than one thing, with every part seen and nothing out of order (by default 10 notes on 3 days; the tool kit's `test-pass` sets the bar). The rows most worth your word: it is a step before your verdict, never one.
- **Seen working:** the game noted these running without an error, or a [check](term-check) read their figures from your saves and found them as the row expects. Only you can say whether they looked right.
- **Waiting:** nothing has been seen of these yet; try them when you are ready.
- **Your verdicts:** what you pressed, waiting to be written into the test list (the tool kit's `test-pass apply` does it, run by you or an agent session).
- **Done:** the test list already says passed or failed.
- **To look into**, and **Notes with no row**, when the game noted something no row covers.

**Ask a session** on a row, where you work with AI agent sessions, [asks how to test it](task-ask-session), what a warning means, or why it failed for you.

The page opens with [its last reading](term-last-reading) while it reads again; the buttons wait for the fresh one.

Each row says **What to do** and **What passes**, and a row seen working says how often: so many times, on so many days, in so many saves. Press **Passed** or **Failed**, add a note if you like, or **Take it back**.

**Rows are joined to code:** a row names the code that notes it (with [Open in your editor](task-open-in-editor) beside it), the [Code map](page-codemap) names the rows a method watches, and each version on [Changes](page-changes) names the tests still waiting on it.

### Keys
- **4** opens Tests.
