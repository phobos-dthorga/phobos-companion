# What Codex would allow a coordinator to do

**Status (30 Dec 2026): research only. Nothing is built, and no Codex was run.** It was read from OpenAI's documents, the source of Codex
0.180.0 (23 Dec 2026) and users' issue reports, then checked a second time; where the check disagreed, the check's answer stands here. It
serves `coordination-centre.md` and the sketch sc-s9 in [session-coordination.md](session-coordination.md).

**The answer: yes, most of it can be done.** Claims, the line and a night's record look sound. Turning a question back looks possible,
and nobody has tried it here. One part cannot be done: **no outside program can see the live state of every Codex session.**

Marks: **[C]** read in code or official documents, **[R]** reported by users only, **[A]** the agent's own view.

## Read this first (gotchas)

1. **A hook that fails lets the tool run** [C]. A hook is a small program Codex starts at set moments. To refuse, it must answer `deny`
   **with a reason**. The source has a setting that refuses on failure, `onFailure: "block"`, but the hooks page does not mention it.
2. **The person must approve each hook by hand, and approval depends on its position in the file** [C]. A hook added above others stops
   those below it until they are approved again. **Add at the end, never in between.** VS Code gives no warning [R].
3. **The claims board lies outside the folders a Codex command may write to** [C]. Hooks and MCP servers (helper programs that give an agent
   tools) are not held to that limit.
4. **Allowing `claims run` by a rule would allow every command put after it** [A]. An allowed command runs with no question, outside the
   sandbox (Codex's limits on what a command may touch) [C].
5. **There is no "waiting for the person" event** [C]. `PermissionRequest` also fires when Codex's own automatic reviewer will answer.
6. **Some questions answer themselves after about two minutes, with an empty answer** [C]. Silence can look like an answer.
7. **A message sent with `codex queue` counts as the person's own words** [C]. Another agent's text could so approve something risky.
8. **Silence never means "nothing is running"** [A]. A session is first heard of at its first prompt [C], and some hooks on Windows are
   reported not to run at all [R].
9. **The session file's layout is not promised** [C]. It may change in any version.

## What each part of ours would need in Codex

| Part | Can it be done? | How | How sure |
| --- | --- | --- | --- |
| **Claims board** | Yes | A command reads `CODEX_THREAD_ID`; the kit has that row already. The board's folder must be made writable, or a narrow rule must allow `claims take`, `list` and `release` | Good on who is asking. Doubtful on the writable folder on Windows |
| **Telling a session what it holds** | Yes | A `SessionStart` hook; what it prints reaches the model | Good, but only at the first prompt |
| **The line for one heavy run** | Probably | `claims run`, outside the sandbox. The person decides whether to allow that | Fair. How long a waiting command may live was not looked at |
| **Landing** | Probably | `land start`, outside the sandbox: it needs the network to push, and a folder for clean copies | Fair |
| **Turning a question back** | Probably | A `PreToolUse` hook on `request_user_input` and `request_user_input_async`, answering `deny` with our words | Fair: the source allows it; no trial of a refusal was found |
| **Answering a permission "no"** | Yes, with a cost | A `PermissionRequest` hook. It runs before the automatic reviewer, so our "no" would also stop what the reviewer would have allowed | Good on the refusal |
| **The night: times, folder, stops** | Yes | Hooks that write short notes: `SessionStart`, `Stop`, `Interrupt`, `SessionEnd` | Good where hooks run |
| **The night: name** | Yes | `session_index.jsonl`; the newest line for an ID wins | Good in this version |
| **The night: files edited** | Mostly | A `PostToolUse` hook on `apply_patch`, keeping paths only. An edit by a shell command leaves no path | Good for patches |
| **The night: commits** | Yes | From git and from our own landing records, not from Codex | Good [A] |
| **Busy, idle or waiting, live** | In part | See "Live state" below | Doubtful |

## The facts

### Hooks

- **They are stable and on by default** since May 2026 [C, [hooks](https://learn.chatgpt.com/docs/hooks)]. Their shape is close to
  Claude Code's.
- **There are fourteen events** [C, same page]. Users have [asked for a "waiting" event](https://github.com/openai/codex/issues/62039); it is still open.
- **Each hook is given** the session's ID, the folder, the event and the tool's details [C, same page]. A helper agent's hooks carry its
  **parent's** ID; `agent_id` tells them apart.
- **Never tell a session by a variable inside a hook.** Terminal sessions share one background server, so a hook can receive the first
  terminal's variables [C, R, [issue 48500](https://github.com/openai/codex/issues/48500)]. Use `session_id` from the hook's input.
- **Not every tool is seen**: web search and typing into a running terminal are not
  [C, [tool coverage](https://learn.chatgpt.com/docs/hooks#tool-coverage)].
- **Where they live**: the person's own `hooks.json`, a trusted project, a plugin, or a folder for the whole computer. Hooks in the last
  need no approval [C, [trust](https://learn.chatgpt.com/docs/hooks#review-and-trust-hooks)]. **We should not use that to avoid asking** [A].
- **`SessionEnd` can come late**: after 30 idle minutes with no window open on it [C, hooks page]. A board needs its own time limit.
- **On Windows a hook runs in PowerShell** [R, [issue 66000](https://github.com/openai/codex/issues/66000)]. A written refusal is safer
  than an exit code, which an older version changed [R, [issue 54072](https://github.com/openai/codex/issues/54072)].
- **Reported faults on Windows, all open** [R]: `Stop` not running in the desktop app
  ([64835](https://github.com/openai/codex/issues/64835)), nor `UserPromptSubmit` ([65819](https://github.com/openai/codex/issues/65819)),
  and none on a mapped network drive ([61695](https://github.com/openai/codex/issues/61695)).
- **In VS Code** no official page says hooks run. The later report says approved ones do, and others are skipped silently
  [R, [issue 42959](https://github.com/openai/codex/issues/42959)]; [an earlier one](https://github.com/openai/codex/issues/33413) says none ran.
  **Read on 31 Dec 2026** by the session building cc-s21: the extension on the owner's PC (`openai.chatgpt` 26.1218.102019) holds a
  "Review hooks" dialog with "Allow all", and a Hooks page in its settings [C, its own files; not seen running].
- **A refusal has Claude Code's shape now** (read the same day) [C, hooks page]: for `PreToolUse` and `PermissionRequest` the page gives
  the same JSON answer as Claude Code's, and an empty answer lets the normal flow go on.

### Who is asking

- **A command gets `CODEX_THREAD_ID`** (this session) and `CODEX_SESSION_ID` (shared with its helpers)
  [C, [source](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/exec_env.rs)]. Neither is on the
  [public list](https://learn.chatgpt.com/docs/config-file/environment-variables), so OpenAI has not promised them.
- **There is no process number** [C]. So the board says "cannot tell" whether a Codex session still runs, as it does today.

### Questions and permissions

- **The question tool has two forms.** The blocking one is offered in Plan mode only. The other, which goes on at once, is the likely one in
  ordinary sessions [C, [source](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/tests/suite/hooks.rs)].
- **The second form's wait is 60 seconds, then a countdown of 60**
  [C, [source](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/tui/src/bottom_pane/request_user_input/mod.rs)].
- **Since 0.180.0 many permission requests go to an automatic reviewer**, not to the person
  [C, [release](https://github.com/openai/codex/releases/tag/rust-v0.180.0)]. `approvals_reviewer = "user"` brings the person back.

### Live state

- **Codex's own server knows it exactly**: idle, active, waiting for approval, waiting for an answer
  [C, [app-server](https://learn.chatgpt.com/docs/app-server)]. OpenAI calls that server experimental.
- **But the terminal, VS Code and the desktop app do not share one server** [R, with a reply marked as Codex's own,
  [issue 62230](https://github.com/openai/codex/issues/62230)]. Asking the wrong one gives "not loaded" for a busy session.
- **The session file shows part of it** [C, [source](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/rollout/src/policy.rs)]: a
  turn begun and not ended, or a blocking question with no answer yet. A pending permission looks the same as a running command.

### Messages between sessions

- **Codex has tools of its own for this**: a session can list, read, message and wait for others on the same server
  [C, [source](https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/tui/src/dynamic_tools.rs)]. No documents page was found.
- **`codex queue` leaves a message from outside** [C, [commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli)]. It can
  report success and still not arrive [R, [issue 41060](https://github.com/openai/codex/issues/41060)].
- **Send only a short pointer that names its sender** [A], because of [issue 54991](https://github.com/openai/codex/issues/54991).

### The sandbox

- **By default a command writes to the project and temporary folders only**, and the network needs approval
  [C, [approvals](https://learn.chatgpt.com/docs/agent-approvals-security)].
- **`writable_roots` should open one more folder** [C, [settings](https://learn.chatgpt.com/docs/config-file/config-advanced)]. Two open
  reports say it fails on Windows [R, [66578](https://github.com/openai/codex/issues/66578), [23552](https://github.com/openai/codex/issues/23552)].
- **A rule can allow one command** [C, [rules](https://learn.chatgpt.com/docs/agent-configuration/rules)]. It must be a plain line, and Codex
  must be restarted.
- **In the newest Windows sandbox, helpers stop when the command ends**
  [C, [Windows](https://learn.chatgpt.com/docs/windows/windows-sandbox#mxc-compatibility)]. A watcher must be started from outside.
- **Our rules reach it through `AGENTS.md`, up to 32 KiB in all** [C, [page](https://learn.chatgpt.com/docs/agent-configuration/agents-md)].
  A repository's file changed in mid-session is not read again.

## Files never to open

All are in Codex's home folder, `.codex`.

| File | Why |
| --- | --- |
| `auth.json` | Sign-in tokens or keys |
| `.credentials.json` | Tokens for connected services |
| `secrets/` | Saved secrets, one file in plain text |
| `.env`, and `app-server-token` if there is one | Keys |
| `history.jsonl` | The person's prompts |
| The databases (`state_5.sqlite`, `queue_1.sqlite` and others) | Titles and queued messages |

- **`config.toml` can hold secrets too.** Read only the one setting needed [A].
- **The session files under `sessions/` hold every word.** Prefer our own notes from hooks, which never hold any [A].
- **Never take the locks in `thread-writer-locks/`**: that would block Codex [C].

## What nobody has tried

- **Do hooks run in the VS Code extension and the desktop app on this PC?** Reports disagree.
- **Does refusing a question work well**, in either form?
- **Can a command write to the board's folder** under each of Windows' three sandboxes? The desktop app and the terminal may choose
  different ones.
- **How long do hooks take on Windows?** One report of 17 to 25 seconds a command is weak: its writer took back several figures
  [R, [issue 41942](https://github.com/openai/codex/issues/41942)].
- **Can `claims run` wait an hour in the background?** This was not looked at.

## What building it would be [A]

**First, one short trial on a real computer**, in a folder made for it, with the Codex program the person truly uses:

1. One hook that writes the time to a file. Does it run at a prompt, an edit, a stop and an end? How long does it take?
2. One command that takes and releases a claim. Does the write work, and is a failed one said plainly?
3. One hook that refuses a question, in both forms. Does the session go on?
4. One `claims run` that waits 20 minutes. Is it still there?

Then, smallest first:

| Step | What it would be | Needs |
| --- | --- | --- |
| 1 | **Claims from Codex**: the setting or rule, and a plain message when the board cannot be written | Trial 2 |
| 2 | **The night's notes**: hooks that keep times, folder, paths and stops, never words | Trial 1 |
| 3 | **Away**: questions turned back, permissions answered no, and a choice to leave the automatic reviewer alone | Trials 1 and 3 |
| 4 | **The line and landing**, with the person choosing what may run outside the sandbox | Trial 4 |

**Left out on purpose**: live state for every session, since it cannot be had. The page says "cannot tell".
