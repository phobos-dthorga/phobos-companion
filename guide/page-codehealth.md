---
title: Code health
kind: page
page: codehealth
go: codehealth
words: code guards, guards, repeats, repeated code, copies, drift, drifted, duplicate, shared place, one place
see: page-makeup, page-decisions, task-ask-session
---
**Is each rule your code keeps in one place still kept there, and what code is repeated across files?** For one repository at a
time (the buttons at the top choose which), from the tool kit. It only reads: nothing in the repository changes.

### Code guards (Alt + 1)
- **New copies** come first: each is a new copy of a rule the repository keeps in one shared place, with the line, the rule, and
  the shared place to **use instead**. A new copy fails the repository's gate until it is fixed, or the file is added to the
  guard's exceptions with why.
- **Each guard**: the rule, the shared place, how many new copies and how many matches excused.
- **Matches an exception excuses**: press **Show the excused matches** to see each, with its reason.
- **Exceptions that excuse nothing now**: nothing fails for them; take one out once its file is truly gone.
- **Guards are off** for a repository with no `config/code-guards.json`: the page says how to turn them on (the tool kit's
  `docs/code-guards.md` gives the file's form).

### Repeats (Alt + 2)
- **Families** of repeated blocks, ranked by about how many lines one shared version would save, **drifted** ones first: the same
  rule with a few lines changed, so two places may already answer one question differently. Each says its kind in words.
- Press a family (or **Enter** on it) to open it: every place it is found, as file and lines (open the file in your editor at that
  line), and for a drifted family **the lines that differ, side by side**, a column for each place.
- **Drifted only** (**Shift + D**), a **Folder**, and the filter box ({key:filter}) narrow the list.
- **Left on purpose**: families the repository's `config/code-repeats.json` accepts, each with why. A family's **shape key**, shown
  when it is open, is what that file names.

**Ask a session**, where you work with AI agent sessions, sends a new copy or an opened family [with your question](task-ask-session).

**Make this a question**, where you work with AI agent sessions, beside each rule's new copies and in an opened family, puts the
finding on the [Decisions page](page-decisions) as a question for you, with two choices: put it right, or leave it and say why. The
Companion keeps it in its own folder; the next agent session in that repository writes it into the repository and acts on your
answer. Nothing in the repository changes on the press.

**Open in your editor** beside each new copy, and each place a repeat is found, [opens that file at its line](task-open-in-editor).

### Keys
- **Shift + H** opens Code health.
- **J** and **K** step through the families listed.
- **Shift + D** shows drifted families only, or every family again.
- **R** or **Read again** reads both again; the last reading shows at once meanwhile.
