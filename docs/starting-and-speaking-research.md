# Starting a session, and speaking to one: what the makers allow

**Status (31 Dec 2026): research only. Nothing is built, nothing is designed, and no agent program was run.** It was read from Anthropic's
and OpenAI's own pages and Codex's source on 31 Dec 2026, then checked a second time; where the check disagreed, its answer stands here. It
serves [meeting-the-goals.md](meeting-the-goals.md) and the sketches cc-s5 and cc-s6, which **are not built without the owner's new go**.

**The answer: both can be done for Claude Code by documented routes. For Codex, starting can; speaking should wait.** A started session uses
the person's own installed program and their own login, which the Companion never touches. A message to a Claude Code session is marked as
coming from another session and can never approve anything. A message to Codex by `codex queue` arrives as the person's own words, and can
be lost.

Marks: **[C]** read in a maker's own pages or code, **[R]** reported by users only, **[A]** the agent's own view.

## Read this first (gotchas)

1. **A session started with `claude -p` is hidden from the person's usual list** [C]: left "out of the session picker and out of
   `claude --continue`". It can still be resumed by its ID. A page that starts sessions must show them itself.
2. **`claude -p` starts in Manual mode** (from 2.1.302) [C]: a call that needs approval "is denied unless something approves it". A session
   started so, with nobody there, stops at its first edit unless a mode, a rule or a hook was chosen beforehand.
3. **`--bare` is to become the default for `claude -p`, and bare mode "doesn't use your subscription login"** and runs no hooks [C]. A start
   that leans on the person's plan and on our hooks must say it is not bare.
4. **`claude --bg` refuses a folder nobody has trusted**, and cannot be joined with `-p` [C]. Background sessions are a research preview and
   "stop if the machine shuts down" [C].
5. **Anthropic's page never names a local program that starts a person's own `claude`** [C]. What it says is under "The makers' words" below.
   What "ordinary use" means for many sessions started by another program is left unsaid.
6. **A product may say it runs Claude Code, and may not use the name in a product or feature name** [C]. No page or button of ours is named
   after it.
7. **`codex queue` reports success when it failed** [C]: "it prints a warning and still exits successfully". Users report messages "silently
   destroyed" [R, [41060](https://github.com/openai/codex/issues/41060), open].
8. **A message queued to Codex is saved as the person's own words** [R, [45456](https://github.com/openai/codex/issues/45456), open]. Another
   agent's text could so approve something.
9. **Nobody signs a message.** In Claude Code the sender's name "is forgeable by any same-user process", and on Windows the sender's process
   number is not given at all [C].
10. **Two sessions can answer each other without end**: they "can exchange thousands of messages without a prompt from you", each counted as
    usage [C].

## Starting a session

### What is already ours

- **The Chat page starts an agent by the Agent Client Protocol** (0.74.0): one at a time, in a repository on the list, ended when the person
  leaves the page, its switch off until turned on. Rows for five programs are in `config/chat-agents.json`.
- **The queue**: Designs' **Save to the queue**, and **Run together**, which says which handoffs can run side by side.
- **Open in your editor** holds Claude Code's link, `vscode://anthropic.claude-code/open`.

### Claude Code

| Way | What it gives [C] | What stands in the way [C] |
| --- | --- | --- |
| **The link into VS Code** ([page](https://code.claude.com/docs/en/vs-code-settings)) | A tab the person sees, their usual login, hooks as always | "The prompt is pre-filled but not submitted automatically": the person presses Enter. One at a time |
| **`claude --bg "words"`** ([page](https://code.claude.com/docs/en/agent-view)) | A session with no window, "the same stored credentials as your interactive sessions". `claude agents`, `attach` and `logs` show it. It says "Needs input" when it waits | A research preview. Refuses an untrusted folder. Windows is implied by the page, never stated |
| **`claude -p`** ([page](https://code.claude.com/docs/en/headless)) | Runs to the end and answers in JSON. Hooks run unless bare. `--session-id`, `--name`, `--resume` | Gotchas 1 to 3. It also runs a project's hooks "even in a folder you've never trusted" |
| **The Agent Client Protocol** ([adapter](https://github.com/agentclientprotocol/claude-agent-acp)) | What Chat uses. The Companion holds the session and answers its permission questions, so no hook is needed | The adapter's page does not say how it signs in. It is built on the Agent SDK, whose page asks for an API key |
| **Scheduled tasks**, in the cloud or the desktop app ([page](https://code.claude.com/docs/en/routines)) | A run at a set time | Anthropic's own; nothing of ours starts or sees one |

**Usage** [C]: "running ten agents in parallel uses quota roughly ten times as fast as running one". No page read gives a most at once.

### Codex

| Way | What it gives [C] | What stands in the way |
| --- | --- | --- |
| **`codex exec`** ([page](https://learn.chatgpt.com/docs/non-interactive-mode)) | "reuses saved CLI authentication by default"; `codex exec resume` | "By default, `codex exec` runs in a read-only sandbox" [C]. Whether hooks run in it was not found |
| **The Agent Client Protocol** ([adapter](https://github.com/agentclientprotocol/codex-acp)) | What Chat uses; the page names ChatGPT login or a key | None found |
| **Its app-server** ([page](https://learn.chatgpt.com/docs/app-server)) | Start, resume and fork a thread; read the rate limits | OpenAI calls it experimental. See its words below |

### The makers' words on a person's own login

Facts only; what to make of them is the owner's.

| Maker | The sentence [C] |
| --- | --- |
| Anthropic, [legal page](https://code.claude.com/docs/en/legal-and-compliance) | "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens" |
| The same page | "Nor does it prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription" |
| The same page | Plan limits "assume ordinary, individual usage of Claude Code and the Agent SDK" |
| Anthropic, [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) | "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK." |
| Anthropic, [support](https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan), 30 Oct 2026 | A change announced for 15 June 2026 is paused: "Claude Agent SDK, `claude -p`, and third-party app usage … still draw from your subscription limits." Read in pieces, not whole |
| OpenAI, [app-server](https://learn.chatgpt.com/docs/app-server) | "App-server authentication has never been permitted for commercial or hosted services." Read in pieces |
| OpenAI, [auth](https://learn.chatgpt.com/docs/auth) | "API keys are still the recommended default for automation." |

**What the Companion does today fits the second sentence** [A]: it starts the program the person installed, unmodified, and never sees a
login. The Agent SDK's sentence and the support page sit uneasily together, and the adapter Chat uses for Claude is built on that SDK [C].

### How others start agents [C]

| Tool | What the person says yes to | How many at once | At a usage limit |
| --- | --- | --- | --- |
| [AgentVera](https://agentvera.dev/en/) | Each request: once, always or no. Its night work never pushes; it opens a draft | 2 free, more when paid | "moves to the next account" |
| [Gas Town](https://github.com/steveyegge/gastown) | Nothing described | A cap that defers the rest | Not stated |
| [Copilot app](https://docs.github.com/en/copilot/how-tos/github-copilot-app/agent-sessions) | A mode and tool permissions, chosen before the start | No most stated | Not stated |

## Speaking to a session

### What is already ours

- **A screen note is handed to a session filled in, never sent** (0.225.0): the person presses send.
- **An answer on Decisions reaches any later session as it starts**, by the start-up hook.
- **A clash is said at the edit**, by a hook (cc-s9).

All three already put our words in front of a session, at a moment a hook runs, with no message sent.

### Claude Code

| Way | How it reaches the model [C] | Can a program of ours use it? |
| --- | --- | --- |
| **A hook's added text** ([page](https://code.claude.com/docs/en/hooks.md)) | As a system reminder, up to 10,000 characters, at a prompt, a start, or after a tool. A `Stop` hook can hand over an instruction and keep the session working, eight times in a row at most | **Yes, today**: it is how our own notes arrive. Only at those moments, never to an idle session |
| **Cross-session messaging** ([page](https://code.claude.com/docs/en/cross-session-messaging.md)) | Told it "came from another session, not from you". "It can't approve anything", and "permission prompts still fire". The receiver may `accept`, `hold` or `refuse` | **Not by a documented route.** There is no command to send one. The page describes only "a script posting to its own session's socket", and gives the first line of that exchange and no more |
| **A channel** ([page](https://code.claude.com/docs/en/channels.md)) | From a helper program, marked with its source | A research preview; the session must be started with `--channels`; a message not taken is dropped "silently and returns no error". A channel may be let to answer permission prompts, which a message never can |
| **The person's own reply** ([agent view](https://code.claude.com/docs/en/agent-view)) | Typed in Claude Code's own list of sessions | Anthropic's own screen |

- **Native Windows needs 2.1.234 or later**, and a Windows session cannot message one in WSL 2 [C].
- **A session that skips permission prompts holds every message for the person**, and the desktop app cannot show that question [C].
- **A held message's question ends after five minutes** only where holding is the default; one held by the person's own setting waits [C].

### Codex

| Way | How it reaches the model | State |
| --- | --- | --- |
| **`codex queue`** ([page](https://learn.chatgpt.com/codex/cli/reference)) | As the person's words [R] | Gotchas 7 and 8. A request for a sender's name and a receipt is open [R, [45976](https://github.com/openai/codex/issues/45976)] |
| **Its own tool, `send_message_to_thread`** ([source](https://raw.githubusercontent.com/openai/codex/main/codex-rs/tui/src/dynamic_tools.rs)) | Wrapped and marked with the sending thread's ID, as a delegation, **not** as the person's words [C] | For Codex's own sessions; behind a feature switch; whether a plain install has it is not known |
| **Its app-server**, `thread/inject_items` | Named in its page; its parts were not read | Experimental |

### Others, and standards [C]

- **[Agent Mail](https://github.com/Dicklesworthstone/mcp_agent_mail_rust)** sends free words with a subject, asks for a receipt, and has each side
  approve the other first. It signs nothing.
- **[Kith](https://github.com/connorhriley/kith)** sends no messages: notes tied to the repository, shown as a session starts. **This is our way already.**
- **The Agent Client Protocol** lets an agent report a message between sessions; a client "MUST NOT forward the message". **No standard lets one
  program message another's session.**

## What nobody has tried

- **Whether `claude --bg` works on this PC**, and whether our hooks run in it. The page implies both.
- **What a started session does at a usage limit.** Not found on any page.
- **Whether a program of ours may post to a Claude session's socket.** The route is not documented, so the answer here is no.
- **Whether Codex's hooks run in `codex exec`.** That is cc-s7's trial.

## What building them would be [A]

**Starting**, smallest first. Each needs a design and the owner's go.

| Step | What | Why this order |
| --- | --- | --- |
| 1 | **Start in VS Code, by the link**: a queued handoff opens as a tab with its words filled in | The person sees it and presses Enter. No new login question, and nothing runs unseen |
| 2 | **Several at once, from Run together** | The rule for what may run side by side exists |
| 3 | **A start with no window**, `claude --bg` | Only after a trial here, and a yes that names the folder, the mode and the words |

**Speaking**: keep to **a pointer, read at the session's next step**. The Companion keeps the words in a record of its own, and a hook hands
the session one line that names the sender and where the words are. A message counts as arrived only when our own hook says it was shown.
For Codex, the same by its hooks, after cc-s7. `codex queue` waits until its two faults are answered.
