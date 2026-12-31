# More agent programs and editors: what each offers, and what a plugin would need

**Status (31 Dec 2026): research only. Nothing is built, and none of these programs was run.** It was read from each maker's own pages and
from our code on 31 Dec 2026, then checked a second time; where the check disagreed, its answer stands here. It serves
[meeting-the-goals.md](meeting-the-goals.md). Codex, the second program, has [its own record](codex-research.md).

**The answer: nearly every agent program now has hooks shaped like Claude Code's, so a third program is within reach. A plugin cannot bring
one today**, and should not be let to without a signature: what such a plugin adds runs inside the person's sessions and answers for them.

Marks: **[C]** read in a maker's own pages or our code, **[R]** reported by users only, **[A]** the agent's own view.

## Read this first (gotchas)

1. **In Junie, a permission hook that says nothing approves** [C]: "A hook that exits successfully (exit code 0) without a blocking decision
   automatically approves the action." Our `away judge` says nothing while the person is present. **Run there unchanged, it would say yes to
   every permission.** No program's hooks are set up from another's without reading what silence means.
2. **Two programs already read Claude Code's hook files** [C]. Copilot CLI: "Cross-tool `.claude/settings.json` and
   `.claude/settings.local.json` files in the repository are also read." Grok Build's terminal program reads `.claude/settings.json` too. **A
   hook a repository of ours carries may already run there**, with an answer in the wrong shape, for a session our table does not know.
   Copilot CLI does not read the person's own `~/.claude`, where most of ours are. **Grok Build's window does** (corrected the same day by
   the session building cc-s21, from [its page](https://docs.grok.com/build/agents-window/reference/third-party-hooks)): it lists
   `~/.claude/settings.json` as "User-level hooks, apply globally", on by default, and takes Claude Code's `hookSpecificOutput` answers. A
   permission hook whose answer is not valid JSON blocks the action there; whether an empty answer counts is not stated.
3. **Our way of telling a session apart fits few programs.** `agent-programs.json` names one environment variable. Most programs give the ID
   only to a hook, on its input, under four different names [C].
4. **Only Copilot CLI and Junie can refuse a permission request by a hook** [C]. Elsewhere the nearest is to refuse before a tool runs, so
   "a permission answered no while you are away" becomes "that tool refused".
5. **"Cursor is now Grok Build" is our inference** [A]. `cursor.com/docs` redirects to `docs.grok.com/build` [C]; no page read names a
   maker or says it was renamed. It has two programs with different hooks, so it is two rows.
6. **Gemini CLI is shrinking** [C]: "Unpaid tier and Google One users: Gemini CLI was replaced by Antigravity CLI on June 18th, 2026."
7. **Hooks run in a different shell in each program on Windows** [C]: PowerShell, `cmd.exe`, or `sh -c`.
8. **The Agent Client Protocol is a second road** [A]. Where the Companion starts the session itself, as Chat does for five programs, it
   holds the session's ID and answers its permission questions, and needs no hook at all.

## What a program must offer

| Part | What ours needs |
| --- | --- |
| **Its own ID** | A command the agent runs can say which session it is |
| **Hooks** | A small program run at the start, before a tool, at a question, at a permission and at the end; it can refuse, and the model reads what it prints |
| **Records** | Each session's name, folder, times and files, readable from disk |
| **Rules** | A file the agent reads as it starts |

## Each program [C unless marked]

| Program | Its own ID | Hooks | Records | Rules | Windows |
| --- | --- | --- | --- | --- | --- |
| **[Copilot CLI](https://docs.github.com/en/copilot/reference/hooks-configuration)** | Given to hooks as `sessionId`. A variable for commands is reported [R], in no official page | Start (adds text), before a tool (refuses), **permission request**, stop, end. A `powershell` line for Windows | `~/.copilot/session-state/`, and a small database | `AGENTS.md` | Yes |
| **Grok Build, [window](https://docs.grok.com/build/agents-window/hooks)** | Given to hooks as `conversation_id` | Eighteen events. Refuses by answer or exit code 2. "supports loading hooks from third-party tools like Claude Code" | A path to the conversation, handed to hooks | `AGENTS.md` | Yes, by PowerShell |
| **Grok Build, [terminal](https://docs.grok.com/build/features/hooks)** | `GROK_SESSION_ID`, in hooks | Refuses before a tool. A project's hooks need the person's trust first | `~/.grok/sessions` | `AGENTS.md` | Not found on a page |
| **[Gemini CLI](https://geminicli.com/docs/hooks/reference/)** | `GEMINI_SESSION_ID`, in hooks | Start (adds text), before a tool (refuses). Its notification hook "cannot block alerts or grant permissions" | Under `~/.gemini/tmp/`; layout not stated | `GEMINI.md` | Yes [A] |
| **[Antigravity](https://antigravity.google/docs/hooks)** | Given to hooks as `conversationId` | Start, before a tool (`deny`, `ask`), stop. No permission event. By `cmd.exe` | A path handed to hooks | `AGENTS.md`, `GEMINI.md` | Yes |
| **[Junie](https://junie.jetbrains.com/docs/junie-cli-hooks.html)** | Given to hooks, on some events only | **Permission request**, and gotcha 1. Its start ignores added text. A project's hooks "are ignored by default for safety" | A folder for each session [R] | `AGENTS.md` | Yes, by `cmd /c` |
| **[Goose](https://goose-docs.ai/docs/guides/environment-variables/)** | **`AGENT_SESSION_ID`, in the commands it runs**: the only one read that documents this | Since May 2026. Whether one can refuse, or add text, is not stated | A database | `AGENTS.md`, `.goosehints` | Yes [A] |
| **Amp, Cline** | Seen only by a plugin written in JavaScript or TypeScript | Plugins in their own language, not hook commands | Not found | Cline: `AGENTS.md` | Not confirmed |
| **OpenCode, Aider, Zed's own agent** | None found | Not confirmed on a page opened | A database, or a file in the repository | `AGENTS.md` for two | Not confirmed |

**Which would cost least after Codex** [A]:

1. **Copilot CLI: the owner's choice for the third program** (by card, 31 Dec 2026), after Codex. The one program with all of a permission hook, a question point, records on disk, PowerShell and a start that adds text.
   Its ID reaches hooks only, so claims taken by a command need the start-up hook to tell the session its ID.
2. **Grok Build, the window.** It loads Claude Code's hooks as they are. The cost is two programs, and no permission hook.
3. **Junie**, once gotcha 1 is met: the best permission hook of all, and a weak start.

Gemini CLI comes after these, for gotcha 6. **Each needs a short trial on a real computer first**, as Codex does (card `cc-codex-trial`).

## Where a program's knowledge lives in our code [C]

| What | Where | Data or code |
| --- | --- | --- |
| The ID's variable | kit `agent-programs.json`, rows for Claude Code and Codex | **Data**, read only from beside its module (`agent_programs.py:22`) |
| The commands that start an agent | `config/chat-agents.json` | **Data** |
| Editors, and Claude Code's link into one | `config/editors.json` | **Data** |
| Which folder shows a program worked here | `RECORDS` in `src-tauri/core/src/plugins.rs:34` | Code, one row |
| The hook lines to copy | kit `agent_setup.py`: `PARTS`, `claude_home`, `lines` | Code, Claude Code's alone |
| The answer that turns a question back | kit `away.py`, `judge` | Code, Claude Code's shape alone |
| The reader of a program's records | kit `session_records.py:232`, `READERS` | Code, one reader |

**So the ID is data already, and three places still hold Claude Code alone**: the set-up lines, the answer's shape and the records' reader.
Opening those three is what "a second agent program" means, whoever writes the row.

## What a plugin can bring today, and what is missing

**Today** [C, `docs/plugin-authors.md`]: reports that read, jobs that wait for a yes, pages in a locked frame, settings, notes for Home and the
Atlas, charts, languages, where a game keeps its files, Guide entries, themes, and requests to AI services. **No agent program, and no editor.**

**Missing for an agent program** [A]:

- **A part of the plugin that holds its rows**, and a way for the host to hand them to the kit, as it hands the games.
- **ID rows that can say "from the hook's input, field X"**, not only a variable.
- **A hook dialect as data**: the settings file and its shape, each event's name, how a refusal is written, **and what silence means**.
- **A reader's contract** for a program's records, with the rule our own keeps: "None of their words are kept or handed on".

**Missing for an editor**: a part merged into what `editors.rs` reads. An editor's row names a whole path and starts a program, and a
plugin's data may not name a full path on a PC today [C].

## Rules this would strain [C for the rule, A for the strain]

- **"A plugin's reports may only read."** A hook that turns a question back decides for the person.
- **A plugin's tools run shut in**: Python's `-I`, a cleared environment, every file compared with the signed list. **A hook is started by
  the agent program, so none of that holds.**
- **"Nobody's unsigned words ask for a yes."** What a hook prints is read by the model, so a plugin's words would reach a session.
- **The nearest rule we have is the one for a game's own tools** [C, `docs/plugins.md`]: taken "only as the very file the program was made
  with, or signed by a trusted key itself", and "An authorised author can't sign one".

**So** [A]: a new agent program is first **a row of ours**, shipped with the kit, as Codex will be. A program brought by a plugin comes
after, held as a game's tools are: signed by a trusted key, never by an author one of them vouches for. An editor's row is far lighter and
could come first.

## What nobody has tried

- **Whether our repositories' hooks already run under Copilot CLI or Grok Build**, and what they answer there (gotcha 2).
- **Any of these programs on this PC.** Every row above is a page read, not a thing seen.
- **Not opened**: Grok Build's page on other tools' hooks and its Windows install page, OpenCode's page on hooks, any official page for Aider.
