<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { GameHome } from "../home/types";
  import { t } from "../i18n/runtime";
  import { parseDocument } from "../markdown/document";
  import MarkdownDocument from "../markdown/MarkdownDocument.svelte";
  import { noteSessionWords } from "../notes/desktopClient";
  import { go } from "../navigation/navigation.svelte";
  import ProgressBar from "../shell/ProgressBar.svelte";
  import { started as fresh } from "../shell/progress";
  import {
    chatAllowForChat,
    chatCancel,
    chatCommand,
    chatEnd,
    chatPermission,
    chatPrompt,
    chatStart,
    chatWrite,
  } from "./desktopClient";
  import {
    answered,
    answeredCommand,
    answeredWrite,
    apply,
    lineDiff,
    refusedWrite,
    stepsDone,
    stepTitle,
    talkBlocks,
    waitingPermissions,
    whyKeys,
    type Entry,
  } from "./presentation";
  import LineDiff from "./LineDiff.svelte";
  import { chat, loadChat } from "./state.svelte";
  import type { ChatOption, ChatStarted, CommandAnswer } from "./types";
  import { thisPage } from "../shell/thisPage.svelte";
  import { keepUnfinished, texts } from "../unfinished/keepUnfinished.svelte";

  const { here, setFocus, inFront, whileShown, keepWhile, readsAgain } =
    thisPage();
  // The talk is the page: nothing outside it changes it.
  readsAgain([]);

  /**
   * The Chat page (0.74.0; `docs/ai.md`, A3; the owner, 23 Nov 2026: "go ahead with A3"): a whole agent, chosen in Settings → AI,
   * working in one of the game's repositories. Before a first start the page says plainly what an agent can do by itself; through
   * the Companion it may read files in the repository, ask the person's permission, change a file on their yes, and since 0.84.0
   * run a command as Settings → AI says: each sorted, shown with why, run by itself, on a press, or refused. Leaving the page ends
   * it.
   */
  let { game }: { game: GameHome } = $props();

  type Run =
    | { state: "idle" }
    | { state: "starting" }
    | { state: "running"; started: ChatStarted; busy: boolean }
    | { state: "failed"; reason: string };

  let run = $state<Run>({ state: "idle" });
  let entries = $state<Entry[]>([]);
  let message = $state("");
  let said = $state<string | null>(null);
  /** The screen note whose words are in the message box (0.225.0), its name. */
  let note = $state<string | null>(null);
  let noteFailed = $state<string | null>(null);

  /** A screen note opened here: its words go into the message box, after anything typed there, and are never sent by themselves. */
  async function takeNote(id: string) {
    note = id;
    noteFailed = null;
    const answer = await noteSessionWords(id);
    if (note !== id) return;
    if (answer.state === "ready")
      message = [message.trim(), answer.words].filter(Boolean).join("\n\n");
    else noteFailed = answer.failure.detail;
  }
  $effect(() => {
    const id = here().focus.note;
    untrack(() => {
      if (id && id !== note) void takeNote(id);
    });
  });

  const agent = $derived(
    chat.status?.agents.find((a) => a.id === chat.status?.chosen) ?? null,
  );
  const repository = $derived(
    game.repositories.includes(here().focus.repository ?? "")
      ? (here().focus.repository as string)
      : (game.repositories[0] ?? null),
  );

  async function start() {
    if (!repository) return;
    run = { state: "starting" };
    entries = [];
    said = null;
    const answer = await chatStart(game.id, repository, (event) => {
      entries = apply(entries, event);
      if (event.kind === "ended" && run.state === "running")
        run = { ...run, busy: false };
    });
    // Left while it was starting: it ends as it would have.
    if (!inFront()) {
      void chatEnd();
      run = { state: "idle" };
      return;
    }
    run =
      answer.state === "ready"
        ? { state: "running", started: answer.started, busy: false }
        : { state: "failed", reason: answer.failure.detail };
    void loadChat();
  }

  async function send() {
    const text = message.trim();
    if (run.state !== "running" || run.busy || !text) return;
    message = "";
    entries = [...entries, { kind: "you", text }];
    run = { ...run, busy: true };
    const answer = await chatPrompt(text);
    if (run.state !== "running") return;
    run = { ...run, busy: false };
    if (answer.state !== "ready")
      said = t("chat-failed", { reason: answer.failure.detail });
    else if (answer.stop !== "end_turn")
      entries = [...entries, { kind: "stopped", reason: answer.stop }];
  }

  async function choose(request: string, option: ChatOption | null) {
    const answer = await chatPermission(request, option?.id ?? null);
    if (answer.state === "ready")
      entries = answered(entries, request, option?.name ?? "");
    else said = t("chat-failed", { reason: answer.failure.detail });
  }

  /** The person allows the command a permission question names for the rest of this chat (0.84.0). */
  async function allowForChat(request: string) {
    const answer = await chatAllowForChat(request);
    if (answer.state === "ready")
      entries = answered(entries, request, t("chat-allow-for-chat"));
    else said = t("chat-failed", { reason: answer.failure.detail });
  }

  /** The person's answer to a command the agent asked to run through the Companion (0.84.0). */
  async function decideCommand(request: string, answer: CommandAnswer) {
    const done = await chatCommand(request, answer);
    if (done.state === "ready")
      entries = answeredCommand(entries, request, answer);
    else said = t("chat-failed", { reason: done.failure.detail });
  }

  /** A command's reasons in words. */
  function whyWords(why: string[]): string {
    return whyKeys(why)
      .map((key) => t(key))
      .join("; ");
  }

  const blocks = $derived(talkBlocks(entries));

  /** A step's state in words, from the agent's own word for it. */
  function stepStatus(status: string | null): string {
    if (status === "completed") return t("chat-step-done");
    if (status === "failed") return t("chat-step-failed");
    if (status === "in_progress") return t("chat-step-going");
    if (status === null || status === "pending") return t("chat-step-waiting");
    return status;
  }

  /** A folded group's one line: how many steps, and whether one is still going or any failed. */
  function stepsWords(done: ReturnType<typeof stepsDone>): string {
    return [
      t("chat-steps", { count: done.count }),
      ...(done.going ? [t("chat-steps-going")] : []),
      ...(done.failed > 0
        ? [t("chat-steps-failed", { count: done.failed })]
        : []),
    ].join(", ");
  }

  const HOW_KEYS = {
    automatic: "chat-command-run-automatic",
    you: "chat-command-run-you",
    "for-chat": "chat-command-run-for-chat",
  } as const;
  const DECIDED_KEYS = {
    allowed: "chat-decided-allowed",
    "for-chat": "chat-decided-for-chat",
    refused: "chat-decided-refused",
  } as const;

  /** The person's answer to a change the agent asked to make through the Companion (0.75.0). */
  async function decideWrite(request: string, allow: boolean) {
    const answer = await chatWrite(request, allow);
    if (answer.state === "ready")
      entries = answeredWrite(entries, request, allow);
    else said = t("chat-failed", { reason: answer.failure.detail });
  }

  async function stop() {
    await chatCancel();
    entries = entries.map((e) =>
      e.kind === "permission" && e.answered === null
        ? { ...e, answered: "" }
        : e.kind === "write" && e.answered === null
          ? { ...e, answered: false }
          : e.kind === "command-ask" && e.answered === null
            ? { ...e, answered: "no" as const }
            : e,
    );
  }

  async function end() {
    await chatEnd();
    run = { state: "idle" };
    void loadChat();
  }

  function keys(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void send();
    }
  }

  function stopWords(reason: string): string {
    if (reason === "cancelled") return t("chat-stop-cancelled");
    if (reason === "refusal") return t("chat-stop-refusal");
    if (reason === "max_tokens" || reason === "max_turn_requests")
      return t("chat-stop-limit");
    return t("chat-stop-other", { reason });
  }

  onMount(() => void loadChat());
  // Leaving the page ends the agent with every process it started, on a page kept in memory too; the talk stays to be read.
  whileShown(() => () => {
    void chatEnd();
    if (run.state === "running") run = { state: "idle" };
  });

  // A message not sent yet.
  keepWhile(() => message.trim() !== "");
  keepUnfinished({
    key: () => `chat/${game.id}`,
    read: () => (message.trim() ? { text: message } : null),
    about: () => t("unfinished-chat", { game: game.name }),
    words: ({ text }) => text,
    bring: (held) => (message = held?.text ?? ""),
    whole: texts("text"),
  });
</script>

<div class="eyebrow accent">{t("chat-kicker")}</div>
<h1>{agent ? t("chat-title", { agent: agent.name }) : t("chat-title-none")}</h1>

{#if !chat.status}
  <p class="muted">{t("chat-reading")}</p>
{:else if !chat.status.on || !agent}
  <p class="lead">{t("chat-off")}</p>
  <button
    type="button"
    class="action"
    onclick={() =>
      go({
        page: "settings",
        game: game.id,
        focus: { panel: "chat" },
        dialog: null,
      })}>{t("chat-open-settings")}</button
  >
{:else if game.repositories.length === 0}
  <p class="lead">{t("chat-no-repositories", { game: game.name })}</p>
{:else if run.state === "idle" || run.state === "failed"}
  <div class="toggles" role="group" aria-label={t("chat-repository-label")}>
    {#each game.repositories as name (name)}
      <button
        type="button"
        class="toggle"
        aria-pressed={repository === name}
        onclick={() => setFocus({ repository: name })}>{name}</button
      >
    {/each}
  </div>
  <section class="panel warning" aria-labelledby="chat-warning-title">
    <h2 id="chat-warning-title">{t("chat-warning-title")}</h2>
    <p>
      {t("chat-warning-own", {
        agent: agent.name,
        repository: repository ?? "",
      })}
    </p>
    <p>{t("chat-warning-through")}</p>
    <p>{t("chat-warning-git")}</p>
    <p>{t("chat-warning-sandbox")}</p>
  </section>
  {#if noteFailed !== null}
    <p class="told refused" role="status">
      {t("chat-note-failed", { reason: noteFailed })}
    </p>
  {:else if note !== null && message.trim() !== ""}
    <section class="panel" aria-labelledby="chat-note-title">
      <h2 id="chat-note-title">{t("chat-note-title", { id: note })}</h2>
      <p class="small">{t("chat-note-how")}</p>
      <pre class="command">{message}</pre>
    </section>
  {:else if message.trim() !== ""}
    <section class="panel" aria-labelledby="chat-kept-title">
      <h2 id="chat-kept-title">{t("chat-kept-title")}</h2>
      <p class="small">{t("chat-kept-how")}</p>
      <pre class="command">{message}</pre>
    </section>
  {/if}
  {#if !agent.found}
    <p class="refused-line">{t("chat-not-found", { agent: agent.name })}</p>
    <p class="small">{agent.get}</p>
  {/if}
  <button
    type="button"
    class="action"
    disabled={!agent.found || !repository}
    onclick={() => void start()}
    >{t("chat-start", { agent: agent.name })}</button
  >
  {#if run.state === "failed"}
    <p class="told refused" role="status">
      {t("chat-start-failed", { reason: run.reason })}
    </p>
  {/if}
{:else if run.state === "starting"}
  <ProgressBar
    progress={fresh()}
    fallback={t("chat-starting", { agent: agent.name })}
  />
{:else}
  {@const running = run}
  <p class="small muted">
    {t("chat-running", {
      agent: running.started.agent,
      repository: running.started.repository,
    })}
    {running.started.kitReports
      ? t("chat-kit-reports")
      : t("chat-no-kit-reports")}
  </p>

  <ol class="talk" aria-label={t("chat-conversation-label")}>
    {#each blocks as block (block.index)}
      {#if block.kind === "steps"}
        {@const done = stepsDone(block.steps)}
        <li class="entry steps">
          <details>
            <summary class="small">
              <span class="mark" aria-hidden="true">◆</span>
              {stepsWords(done)}
            </summary>
            <ol class="step-list small">
              {#each block.steps as step, i (i)}
                {#if step.kind === "tool"}
                  <li class:failed={step.status === "failed"}>
                    <code class="inline">{stepTitle(step.title)}</code>
                    <span class="muted">{stepStatus(step.status)}</span>
                  </li>
                {:else}
                  <li class:failed={!step.allowed}>
                    {step.allowed
                      ? t("chat-read", { path: step.path })
                      : t("chat-read-refused", {
                          path: step.path,
                          reason: step.reason ?? "",
                        })}
                  </li>
                {/if}
              {/each}
            </ol>
          </details>
        </li>
      {:else}
        {@const entry = block.entry}
        <li class="entry {entry.kind}">
          {#if entry.kind === "you"}
            {#if block.speaker}<span class="who">{t("chat-you")}</span>{/if}
            <div class="bubble text">{entry.text}</div>
          {:else if entry.kind === "agent"}
            {#if block.speaker}<span class="who">{running.started.agent}</span
              >{/if}
            <div class="reply">
              <MarkdownDocument blocks={parseDocument(entry.text)} top={3} />
            </div>
          {:else if entry.kind === "thought"}
            <details>
              <summary class="small muted">{t("chat-thinking")}</summary>
              <div class="text small">{entry.text}</div>
            </details>
          {:else if entry.kind === "plan"}
            <p class="small">{t("chat-plan")}</p>
            <ul class="small">
              {#each entry.entries as step, i (i)}
                <li>{t("chat-plan-step", step)}</li>
              {/each}
            </ul>
          {:else if entry.kind === "permission"}
            <section
              class="panel ask"
              aria-labelledby={`chat-ask-${entry.request}`}
            >
              <h3 id={`chat-ask-${entry.request}`}>
                {t("chat-asks", {
                  agent: running.started.agent,
                  title: entry.title,
                })}
              </h3>
              {#if entry.command}
                <pre class="command"><code>{entry.command}</code></pre>
                {#if entry.why.length > 0}
                  <p class="small">
                    {t("chat-command-why", { why: whyWords(entry.why) })}
                  </p>
                {/if}
                {#if entry.warn}
                  <p class="small refused-line">{t("chat-command-warn")}</p>
                {/if}
              {/if}
              {#if entry.answered === null}
                <div class="buttons">
                  {#if entry.remember}
                    <button
                      type="button"
                      class="action"
                      onclick={() => void allowForChat(entry.request)}
                      >{t("chat-allow-for-chat")}</button
                    >
                  {/if}
                  {#each entry.options as option (option.id)}
                    <button
                      type="button"
                      class="action"
                      onclick={() => void choose(entry.request, option)}
                      >{option.name}</button
                    >
                  {/each}
                  <button
                    type="button"
                    class="action"
                    onclick={() => void choose(entry.request, null)}
                    >{t("chat-answer-none")}</button
                  >
                </div>
              {:else}
                <p class="small">
                  {entry.answered
                    ? t("chat-answered", { option: entry.answered })
                    : t("chat-answered-none")}
                </p>
              {/if}
            </section>
          {:else if entry.kind === "write"}
            <section
              class="panel ask"
              aria-labelledby={`chat-write-${entry.request}`}
            >
              <h3 id={`chat-write-${entry.request}`}>
                {entry.before === null
                  ? t("chat-write-create", {
                      agent: running.started.agent,
                      path: entry.path,
                    })
                  : t("chat-write-change", {
                      agent: running.started.agent,
                      path: entry.path,
                    })}
              </h3>
              <p class="small">{t("chat-write-key")}</p>
              <LineDiff
                lines={lineDiff(entry.before, entry.after)}
                label={t("chat-write-diff-label")}
              />
              {#if entry.answered === null}
                <div class="buttons">
                  <button
                    type="button"
                    class="action"
                    onclick={() => void decideWrite(entry.request, true)}
                    >{t("chat-write-yes")}</button
                  >
                  <button
                    type="button"
                    class="action"
                    onclick={() => void decideWrite(entry.request, false)}
                    >{t("chat-write-no")}</button
                  >
                </div>
              {/if}
            </section>
          {:else if entry.kind === "decided"}
            <p
              class={entry.outcome === "refused"
                ? "small refused-line"
                : "small muted"}
            >
              {t(DECIDED_KEYS[entry.outcome])}
              <code class="inline">{entry.command}</code>
              {#if entry.why.length > 0}
                <span>({whyWords(entry.why)})</span>
              {/if}
            </p>
          {:else if entry.kind === "command-ask"}
            <section
              class="panel ask"
              aria-labelledby={`chat-command-${entry.request}`}
            >
              <h3 id={`chat-command-${entry.request}`}>
                {t("chat-command-asks", { agent: running.started.agent })}
              </h3>
              <pre class="command"><code>{entry.command}</code></pre>
              <p class="small">{t("chat-command-where", { cwd: entry.cwd })}</p>
              <p class="small">
                {t("chat-command-why", { why: whyWords(entry.why) })}
              </p>
              {#if entry.warn}
                <p class="small refused-line">{t("chat-command-warn")}</p>
              {/if}
              {#if entry.answered === null}
                <div class="buttons">
                  <button
                    type="button"
                    class="action"
                    onclick={() => void decideCommand(entry.request, "run")}
                    >{t("chat-command-run")}</button
                  >
                  <button
                    type="button"
                    class="action"
                    onclick={() => void decideCommand(entry.request, "no")}
                    >{t("chat-command-no")}</button
                  >
                  <button
                    type="button"
                    class="action"
                    onclick={() =>
                      void decideCommand(entry.request, "for-chat")}
                    >{t("chat-allow-for-chat")}</button
                  >
                </div>
              {/if}
            </section>
          {:else if entry.kind === "command-run"}
            <div class="ran">
              <p class="small">
                {t(HOW_KEYS[entry.how])}
                <code class="inline">{entry.command}</code>
              </p>
              {#if entry.ended}
                <p class="small muted">
                  {entry.ended.code !== null
                    ? t("chat-command-ended", { code: entry.ended.code })
                    : t("chat-command-ended-signal", {
                        signal: entry.ended.signal ?? "",
                      })}
                </p>
                {#if entry.ended.tail.trim() !== ""}
                  <details>
                    <summary>
                      {entry.ended.truncated
                        ? t("chat-command-output-end")
                        : t("chat-command-output")}
                    </summary>
                    <pre class="output">{entry.ended.tail}</pre>
                  </details>
                {/if}
              {:else}
                <p class="small muted">{t("chat-command-running")}</p>
              {/if}
            </div>
          {:else if entry.kind === "command-not-run"}
            <p class="small refused-line">
              {entry.refused
                ? t("chat-command-refused", { why: whyWords(entry.why) })
                : entry.reason
                  ? t("chat-command-failed", { reason: entry.reason })
                  : t("chat-command-declined")}
              <code class="inline">{entry.command}</code>
            </p>
          {:else if entry.kind === "written"}
            <p class={entry.written ? "small" : "small refused-line"}>
              {entry.written
                ? t("chat-written", { path: entry.path })
                : entry.reason
                  ? t("chat-not-written-refused", {
                      path: entry.path,
                      reason: entry.reason,
                    })
                  : t("chat-not-written", { path: entry.path })}
            </p>
          {:else if entry.kind === "refused"}
            <p class="small refused-line">
              {refusedWrite(entry.what)
                ? t("chat-refused-write")
                : t("chat-refused-command")}
            </p>
          {:else if entry.kind === "stopped"}
            <p class="small muted">{stopWords(entry.reason)}</p>
          {:else if entry.kind === "ended"}
            <p class="refused-line">{t("chat-ended")}</p>
          {/if}
        </li>
      {/if}
    {/each}
  </ol>

  {#if running.busy}
    <ProgressBar
      progress={fresh()}
      fallback={waitingPermissions(entries) > 0
        ? t("chat-waiting-on-you")
        : t("chat-working", { agent: running.started.agent })}
    />
  {/if}

  <div class="compose">
    <label for="chat-message"
      >{t("chat-message-label", { agent: running.started.agent })}</label
    >
    <textarea
      id="chat-message"
      rows="3"
      bind:value={message}
      onkeydown={keys}
      disabled={running.busy}></textarea>
    <div class="buttons">
      <button
        type="button"
        class="action"
        disabled={running.busy || message.trim() === ""}
        onclick={() => void send()}>{t("chat-send")}</button
      >
      {#if running.busy}
        <button type="button" class="action" onclick={() => void stop()}
          >{t("chat-stop")}</button
        >
      {/if}
      <button type="button" class="action" onclick={() => void end()}
        >{t("chat-end")}</button
      >
    </div>
  </div>
  <div aria-live="polite">
    {#if said}
      <p class="told refused" role="status">{said}</p>
    {/if}
  </div>
{/if}

<style>
  .warning,
  .ask {
    border-inline-start: 3px solid var(--colour-risk);
  }

  h2,
  h3 {
    margin: 0 0 6px;
    font-size: 1rem;
    font-weight: 600;
  }

  .talk {
    margin: 12px 0;
    padding: 0;
    list-style: none;
  }

  .entry {
    margin: 0 0 10px;
  }

  /* A speaker is named once, when the conversation turns to them (0.172.0). */
  .who {
    display: block;
    margin: 14px 0 4px;
    font-size: var(--type-small);
    font-weight: 600;
    color: var(--colour-text-muted);
  }

  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  /* The person's words sit to the right on their own surface; the agent's reply reads as a page, edged in the accent. */
  .entry.you {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .bubble {
    max-width: min(46rem, 85%);
    padding: 8px 14px;
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 12px 12px 4px 12px;
    background-image: linear-gradient(var(--tint-accent), var(--tint-accent));
  }

  .reply {
    max-width: 60rem;
    padding: 2px 0 2px 14px;
    border-inline-start: 3px solid var(--page-hue);
    overflow-wrap: anywhere;
  }

  .reply :global(.document > :first-child) {
    margin-top: 0;
  }

  /* Steps fold into one quiet line, each command shown short when opened. */
  .steps details {
    color: var(--colour-text-muted);
  }

  .steps summary .mark {
    margin-inline-end: 6px;
  }

  .step-list {
    margin: 4px 0 6px;
    padding: 6px 10px 6px 28px;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .step-list li {
    margin: 2px 0;
    overflow-wrap: anywhere;
  }

  .step-list li.failed {
    padding-inline-start: 6px;
    border-inline-start: 3px solid var(--colour-risk);
  }

  details summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
  }

  /* The message box stays in reach at the foot of the window while the conversation scrolls above it (0.172.0). */
  .compose {
    position: sticky;
    bottom: 0;
    margin-top: 12px;
    padding: 10px 0 12px;
    background: var(--colour-surface);
    border-top: 1px solid var(--colour-line);
  }

  .compose label {
    display: block;
    margin-bottom: 4px;
    font-size: var(--type-small);
    color: var(--colour-text-muted);
  }

  .compose textarea {
    width: 100%;
    box-sizing: border-box;
    min-height: 4.5rem;
    resize: vertical;
    background: var(--colour-surface-raised);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 6px;
  }

  /* A command shown whole, as it would run: it wraps rather than scrolls, so nothing of it is hidden. */
  .command,
  .output {
    margin: 6px 0;
    padding: 6px 8px;
    font-size: var(--type-small);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .output {
    max-height: 18rem;
    overflow-y: auto;
  }

  .inline {
    overflow-wrap: anywhere;
  }

  .ran {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-observed);
    background-image: linear-gradient(
      var(--tint-observed),
      var(--tint-observed)
    );
  }

  .refused-line {
    padding-inline-start: 8px;
    border-inline-start: 3px solid var(--colour-risk);
    overflow-wrap: anywhere;
    background-image: linear-gradient(var(--tint-risk), var(--tint-risk));
  }

  .told {
    margin-top: 8px;
    padding: 6px 10px;
    border: 1px solid var(--colour-success);
    border-radius: 4px;
    overflow-wrap: anywhere;
  }

  .told.refused {
    border-color: var(--colour-risk);
  }
</style>
