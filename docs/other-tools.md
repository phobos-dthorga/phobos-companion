# Other tools that run many coding agents

**Status (30 Dec 2026): research only. Nothing is built from it, and none of these tools was run.** It was read from the makers' own pages,
documents and release lists on 30 Dec 2026 (about 45 projects), then checked a second time, which added about 20 more. Where the check
disagreed, its answer stands here. It serves `coordination-centre.md`.

**The answer: each part of ours exists somewhere else. The whole set together, on Windows itself, was not found.** "Not found" means not in
the pages read. It is not proof that nobody has it.

Marks: **[C]** read in a maker's own pages or code, **[R]** reported by users only, **[A]** the agent's own view.

## Read this first (gotchas)

- **"Others keep each agent in a separate copy" is only half true.** The large tools mostly do. GitButler, a large one, supports many agents
  in one folder, on Windows too [C].
- **Never say publicly that nobody tells the story of separate sessions, or keeps the agent's advice with a question.** Others do both [C].
- **The nearest whole rival is Kith**: claims, a line, landing and fixed rules. It has no Windows version, and no away or night part was
  found [C].
- **Our own night's story was built the same night** (Companion 0.237.0, [night-story.md](night-story.md)), after this was read.
- **The small rivals are new**, many from September to December 2026. This field changes weekly: look again before any public claim [A].

## The comparison

"Copies" means a separate folder for each agent (a git worktree). "None found" means in the pages read. Stars are GitHub's; they do not count
users. All cells are [C].

### The large tools and the agents' own makers

| Tool and maker | Licence or price | One folder or copies | Line for heavy runs | Prevents clashes | Lands work | Tells the night |
| --- | --- | --- | --- | --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/agents.md), Anthropic | Price not checked | Copies for background sessions; agent teams share a folder | None found | Advice: split up the files | Through GitHub | A recap for each session |
| [Codex](https://learn.chatgpt.com/docs/environments/git-worktrees.md), OpenAI | Terminal program Apache-2.0; price not checked | Either | None found | Advice: use copies | None found | None found |
| [Grok Build](https://cursor.com/changelog), was Cursor | Not checked | Either, or cloud | None found | Copies | None found | None found |
| [Copilot app](https://docs.github.com/en/copilot/concepts/agents/github-copilot-app), GitHub | Not checked | Either, or cloud | None found | Copies | One pull request; no order between them | None found |
| [Antigravity](https://antigravity.google/docs/projects.md), Google | Not checked | Either | None found | An AI coordinator gives out files | None found | None found |
| [GitButler](https://docs.gitbutler.com/ai-agents/parallel-agents) | Fair Source, MIT after two years | **One folder** | None found | Sorts changes into branches; no claims | **Yes, parts of files beside others' work** | None found |
| [Orca](https://github.com/stablyai/orca) | MIT, free | Copies | Another author's plugin | Copies | Not looked at | None found |
| [Conductor](https://www.conductor.build/changelog) | Price not found | Copies | None found | Copies | Not looked at | Not looked at |
| [Paradev](https://github.com/ParadevAI/Paradev), was Superset | MIT; free and paid plans | Copies | Not looked at | Copies | Not looked at | Not looked at |
| [Gas Town](https://github.com/gastownhall/gastown) | MIT | Copies | A cap for usage limits, not the PC | Copies | **Yes, in tested batches** | Not looked at |
| [AgentVera](https://agentvera.dev/en/) | Free; night work from US$9.99 a month | Copies | None found | Copies | **Yes, one at a time**, apart from its night work | **Yes, its own queue** |

### The small tools nearest to ours

| Tool | Licence, stars, systems | One folder or copies | Line for heavy runs | Prevents clashes | Lands work | Tells the night |
| --- | --- | --- | --- | --- | --- | --- |
| **[Kith](https://github.com/connorhriley/kith)** | MIT, 5; macOS, Linux | Either | **First come, first served** | **Refuses the edit** | **Yes** | None found; keeps an event log |
| [agentlanes](https://github.com/stazlabs/agentlanes) | Apache-2.0, 3; not Windows | One folder | **First come, first served** | **Refuses the edit** | None noted | None noted; keeps an event log |
| [TCAS](https://github.com/Jaciezyt/tcas) | MIT, 3; macOS, Linux | One folder | None found | **Refuses the edit** | Commits own files | None found |
| [agent-sync](https://github.com/denfry/agent-sync) | MIT, 0; **Windows too** | One folder | A named lock, no order promised | **Refuses the edit** | None found | None noted |
| [Agent Mail](https://github.com/Dicklesworthstone/mcp_agent_mail_rust) | MIT with a rider, 364; Windows build | One folder | Build slots | Checks at the commit | None noted | None noted |
| [open-agent-harness](https://github.com/KenSuh/open-agent-harness) | MIT, 61; **Windows 11** | Not noted | None found | **Refuses overlaps** | Yes, when you confirm | None found |
| [session-coord](https://github.com/dhh1128/session-coord) | Apache-2.0, 0; macOS, Linux | One folder | A lock that refuses, no line | Claims, and a guard on git | None noted | One list of questions for you |
| [shared-git-publish](https://github.com/elfenomenokim/shared-git-publish) | Not noted; not Windows | One folder | None noted | None noted | **Yes, beside unfinished files** | None noted |
| [incoda](https://github.com/deblasis/incoda), [fgate](https://github.com/alexander-frase/fgate) | fgate MIT; Windows too | Any | **Yes, in fair order** | None noted | None noted | None noted |
| [Unreal Agent Hub](https://github.com/BRANDAY/unreal-agent-hub) | PolyForm Small Business, 1; Windows 11 | Not noted | One Unreal build at a time | Not noted | None noted | None noted |
| [morning-report](https://github.com/federbenjamin/feder-plugins/blob/main/plugins/morning-report/README.md) | Not noted; timed on macOS only | Any | None noted | None noted | None noted | **Yes, all your Claude Code sessions**, AI-written |
| [Crewcall](https://github.com/mmgh900/crewcall) | Not noted, 2; macOS, Linux | Any | None noted | None noted | None noted | **Yes, by fixed rules**, for sessions that join |

**Ended or replaced** [C]: Vibe Kanban is closing, Container Use is archived, uzi has not changed since June 2025, Crystal became Nimbalyst.

### A question while the person is away

| Tool | What it does [C] |
| --- | --- |
| [Claude Code](https://code.claude.com/docs/en/tools-reference.md) | A time limit for question cards, off at first. The agent then uses its own judgement. Not for permissions or background sessions |
| [dialog-timeout](https://github.com/federbenjamin/feder-plugins/blob/main/plugins/dialog-timeout/skills/afk/SKILL.md) | After 30 minutes, ends the turn, for questions and permissions. Saves the question, the agent's advice and what waits on it |
| [sleepytoken](https://github.com/erkamyaman/sleepytoken) | Answers itself, or writes the question down; your answer reaches the next run |
| [AgentVera](https://agentvera.dev/en/blog/run-claude-code-overnight/) | What needs approval is not approved at night; the morning report lists it |
| [Antigravity](https://antigravity.google/docs/learn/permissions-and-unattended-runs.md) | Its unattended runs block what is not approved, and go on |

## What ours does that none found does

- **The set in one program, on Windows itself**: claims, one heavy run at a time, landing beside unfinished files, and questions turned back.
- **A turned-back question with every option and the agent's lean, on a page the person answers by a press**, for any later session to act
  on. dialog-timeout is close, but keeps no set of options and has no page.
- **A line that knows why a session waits**: for a version, another session, or what a failed check named. No page read describes this,
  but nobody searched for it by name [A].
- **A night's story with claims, waits and turned-back questions in it.** Ours from Companion 0.237.0.

**A safe public sentence**, from the check: "We found no other tool that joins file claims, one heavy run at a time, landing beside
unfinished work, turned-back questions and the night's story, on native Windows." **Look again before using it** [A].

## What they do that ours does not

- **Refuse an edit before it is written.** Ours records who holds a file and who edited it last.
- **Warn of a clash before anybody commits.** [lanekeeper](https://github.com/babydanh/lanekeeper) (Windows too) and
  [agent-semaphore](https://github.com/alwh1te/agent-semaphore) compare unfinished work between copies.
- **Choose single changes inside a file to land**, as GitButler does.
- **Test several pieces together**, and split a failing batch to find the faulty one, as Gas Town does.
- **Send alerts to a phone**, as [Orchestrator.inc](https://github.com/OrchestratorInc/agent-orchestrator) does.
- **Start agents from a queue** in the evening, as AgentVera does.

## Ideas worth taking [A]

| Idea | From | For which part of ours |
| --- | --- | --- |
| Compare all unfinished work by fixed rules, and tell both sessions | lanekeeper, agent-semaphore | The coordinator, built in |
| Mark each line **verified, recorded or estimated** | [AgentRelay](https://github.com/Zeevstern/agentrelay) | The night's story |
| For each piece: what landed, what is left, whom it waits on | morning-report | The night's story |
| Write the story from files, with no AI | Crewcall | The night's story |
| A choice to let a claimed file refuse an edit | Kith, TCAS | Claims |

**A caution about claims** [C]. agent-semaphore's maker ran 40 small trials. Claims that only advise cut clashes from 40% to 20%. Strict claims
with a landing line cut them to none. In two runs a refused agent gave up its task.

## "What may be its own": is it true?

`coordination-centre.md` says that other tools "keep each agent in a separate copy of the code. This one coordinates
many in one checkout, on one PC, with the person asleep."

| Part of the sentence | Verdict |
| --- | --- |
| Others keep each agent in a separate copy | **Half true.** Usual for the large tools. GitButler and at least ten small ones share one folder |
| Coordinating many in one checkout is our own | **False.** Kith, TCAS, agentlanes and others do it |
| With the person asleep | **False alone.** Several tools handle the night |
| All of it at once, on Windows itself | **Not found elsewhere**, as far as checked |

**So the joining is what may be its own, not any one part** [A].

**The makers of the agents** build copies, a view of many agents, and scheduled runs. Claude Code also has
[messages between sessions](https://code.claude.com/docs/en/cross-session-messaging.md), and Codex has its own
([codex-research.md](codex-research.md)). None was found to document claims between separate sessions, a line for heavy runs, or an ordered
landing on one PC [C]. There is a user's request for
[coordination between separate sessions](https://claudeissues.com/issue/76727-cross-session-coordination-for-independently-launched-claude-code-sessions)
[R; only the title was read]. **If Anthropic builds it, our claims matter less** [A].

**Others already use Claude Code and Codex together on one PC**
[R, [one account](https://github.com/anthropics/claude-code/issues/42000#issuecomment-7587950696)].

## Looked at again, 31 Dec 2026

Read a second time for [meeting-the-goals.md](meeting-the-goals.md), and checked; only what differs from the tables above. All [C].

| Tool | What differs |
| --- | --- |
| **Kith** | No release since 0.5.2 (29 Dec). It now names "macOS, Linux, or WSL": **WSL is new, native Windows still absent**. It has more than the table says: a mode for one checkout with file locks, `kith mutex`, which "queues commands FIFO", and a landing that "protects overlapping dirty files on the target branch". **Three of our five parts** |
| **Agent Mail** | Also three of five: one checkout on purpose, file reservations that advise, and build slots, with a native Windows build. No landing line, night report or held questions found |
| **[agents-can-communicate](https://github.com/automatis-tools/agents-can-communicate)** (new here) | MIT, 357 stars. "On Windows, ACC runs natively, with no WSL". Messages, file claims and a trial merge. No line for heavy runs, no night report, no held questions; "The agents make every commit and merge" |
| **AgentVera** | It runs on Windows, which the table did not say, with night work, a line for merging and a morning report: by a copy for each task, never one checkout |
| **[session-queue](https://github.com/niklasrichardson/session-queue)** (new here) | Messages between Claude Code, Codex and Antigravity sessions by files, and a lock for one at a time. Tried on Windows 11. No claims on files |
| **Claude Code** | Its changes from 3 to 24 Dec 2026 hold no claims on files, no line for heavy commands and no ordered landing between separate sessions. It did gain **messages between sessions on one computer** (2.1.337): [starting-and-speaking-research.md](starting-and-speaking-research.md) |
| **Codex** | Only unnamed trial builds since; its documents were not read again |

**The safe public sentence holds, narrowly.** Worded as checked: "We found no other tool that joins file claims, one heavy run at a time,
landing beside unfinished work, turned-back questions and the night's story, on native Windows, in one checkout. Kith and Agent Mail each
cover three of the five." **Look again before 31 Jan 2027, and before using it** [A].

## What is not known

- **Whether any of these tools works as its page says.** Nobody has tried them here.
- **The large tools' full documents were not read**: Orca, Warp, Paradev, Nimbalyst and Grok Build may do more than the table shows.
- **Prices**, other than AgentVera's.
- **How many small rivals there are**, and how many people use them. GitHub's search finds them unevenly.
- **What Kith does next.** A list of "which agent needs you" is planned for its version 0.6.0 [C]. **Look again each month** [A].

**On a phone** (read 31 Dec 2026 for [companion-squared.md](companion-squared.md)) [C]: Claude Code's Remote Control and Codex through ChatGPT's app each
speak to a session, and so do Happy, Paseo, HAPI, Orca and Paradev. amux shows a board, Kilo a morning summary, Zaivern Code claims. **None was
found that shows the line, claims, landings, held questions and the night together.** Look again before saying so in public [A].
